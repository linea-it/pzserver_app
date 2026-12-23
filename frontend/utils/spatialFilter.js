export const spatialFields = [
  ['DDF ELAIS S1', 9.5, -44, 'Deep Drilling Field (Southern target)'],
  ['DDF XMM LSS', 35.6, -4.8, 'Deep Drilling Field (Equatorial target)'],
  ['DDF ECDFS', 53, -28.1, 'Extended Chandra Deep Field South'],
  ['DDF EDFS a', 59.2, -49.2, 'Extended DDFS sub-pointing A'],
  ['DDF EDFS b', 63.2, -47.8, 'Extended DDFS sub-pointing B'],
  ['DDF COSMOS', 150.1, 2.1, 'Deep Drilling Field (Northernmost DDF)'],
  ['M49 Field', 186.3, 6.9, 'Commissioning / Extragalactic target'],
  ['Trifid-Lagoon', 271.7, -23.9, 'Commissioning / Galactic plane target'],
  ['Abell 2744', 5.5, -49, 'Calibration / Galaxy cluster field'],
  ['New Horizons', 289.4, -20.2, 'Special Target / Ecliptic field']
].map(([name, ra, dec, notes]) => ({ name, ra, dec, notes, radius: 2.15 }))

export const unitFactors = { degree: 1, arcmin: 60 }

export const createSpatialDraft = () => ({
  type: 'none',
  name: 'DDF COSMOS',
  tracts: '',
  ra: '',
  dec: '',
  radius: '',
  unit: 'degree'
})

export function validateSpatialFilter(filter) {
  if (filter == null) return {}
  if (typeof filter !== 'object' || Array.isArray(filter)) {
    return { type: 'Spatial filter must be an object.' }
  }
  if (filter.type === 'named_field') {
    return spatialFields.some(field => field.name === filter.name)
      ? {}
      : { name: 'Select a known field.' }
  }
  if (filter.type === 'tract') {
    const values = Array.isArray(filter.values)
      ? filter.values
      : [filter.values]
    return values.length &&
      values.every(value => Number.isSafeInteger(value) && value >= 0)
      ? {}
      : {
          tracts:
            'Enter non-negative integer tract identifiers, separated by commas or spaces.'
        }
  }
  if (filter.type !== 'cone')
    return { type: 'Choose named_field, tract or cone.' }
  const errors = {}
  const numeric = value => typeof value === 'number' && Number.isFinite(value)
  if (!numeric(filter.ra) || filter.ra < 0 || filter.ra >= 360)
    errors.ra = 'RA must be at least 0 and less than 360 degrees.'
  if (!numeric(filter.dec) || filter.dec < -90 || filter.dec > 90)
    errors.dec = 'Dec must be between −90 and +90 degrees.'
  const unit = filter.unit === undefined ? 'degree' : filter.unit
  if (!Object.hasOwn(unitFactors, unit))
    errors.unit = 'Choose degree or arcmin.'
  if (
    !numeric(filter.radius) ||
    filter.radius <= 0 ||
    filter.radius / unitFactors[unit] > 180
  )
    errors.radius = 'Enter a positive radius no larger than 180 degrees.'
  return errors
}

export function spatialDraftToConfig(draft) {
  if (draft.type === 'none') return null
  if (draft.type === 'named_field')
    return { type: draft.type, name: draft.name }
  if (draft.type === 'tract') {
    const tokens = draft.tracts
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
    return {
      type: 'tract',
      column: 'tract',
      values: [
        ...new Set(
          tokens.map(token => (/^\d+$/.test(token) ? Number(token) : token))
        )
      ]
    }
  }
  const number = value => (String(value).trim() === '' ? null : Number(value))
  return {
    type: 'cone',
    ra: number(draft.ra),
    dec: number(draft.dec),
    radius: number(draft.radius),
    unit: draft.unit
  }
}

export function spatialConfigToDraft(filter) {
  const errors = validateSpatialFilter(filter)
  if (Object.keys(errors).length)
    throw new Error(Object.values(errors).join(' '))
  const draft = createSpatialDraft()
  if (filter == null) return draft
  if (filter.type === 'tract' && filter.column && filter.column !== 'tract')
    throw new Error(
      'Basic mode supports only the tract column. Keep Advanced editing enabled.'
    )
  const allowed = {
    cone: ['type', 'ra', 'dec', 'radius', 'unit'],
    tract: ['type', 'column', 'values'],
    named_field: ['type', 'name']
  }
  if (Object.keys(filter).some(key => !allowed[filter.type].includes(key)))
    throw new Error(
      'This spatial filter has extra options. Keep Advanced editing enabled.'
    )
  if (filter.type === 'tract')
    return {
      ...draft,
      type: 'tract',
      tracts: [].concat(filter.values).join(', ')
    }
  return { ...draft, ...filter }
}
