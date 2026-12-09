import {
  Alert,
  Autocomplete,
  Box,
  Grid,
  MenuItem,
  TextField,
  Typography
} from '@mui/material'
import PropTypes from 'prop-types'
import {
  spatialFields,
  unitFactors,
  spatialDraftToConfig,
  validateSpatialFilter
} from '../../utils/spatialFilter'

export default function SpatialFilterEditor({
  value,
  onChange,
  disabled = false
}) {
  const config = spatialDraftToConfig(value)
  const errors = validateSpatialFilter(config)
  const field = spatialFields.find(field => field.name === value.name)
  const change = key => event =>
    onChange({ ...value, [key]: event.target.value })
  const changeUnit = event => {
    const unit = event.target.value
    const radius = Number(value.radius)
    onChange({
      ...value,
      unit,
      radius:
        String(value.radius).trim() && Number.isFinite(radius) && radius > 0
          ? String(
              Number(
                (
                  (radius / unitFactors[value.unit]) *
                  unitFactors[unit]
                ).toPrecision(12)
              )
            )
          : value.radius
    })
  }
  return (
    <Box sx={{ mt: 3, pt: 3, borderTop: 1, borderColor: 'divider' }}>
      <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>
        Spatial filter
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Select a region of the photometric catalog. This is separate from the
        crossmatch radius.
      </Typography>
      {disabled && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Advanced YAML editing is active. Edit the spatial filter in Advanced,
          or disable advanced editing to return here.
        </Alert>
      )}
      <TextField
        select
        fullWidth
        label="Filter by"
        value={value.type}
        onChange={change('type')}
        disabled={disabled}
        sx={{ mb: 2 }}
      >
        <MenuItem value="none">No spatial filter</MenuItem>
        <MenuItem value="named_field">Named field</MenuItem>
        <MenuItem value="tract">Tract number</MenuItem>
        <MenuItem value="cone">Cone search</MenuItem>
      </TextField>
      {value.type === 'none' && (
        <Typography variant="body2" color="text.secondary">
          The full catalog footprint will be used.
        </Typography>
      )}
      {value.type === 'named_field' && (
        <>
          <Autocomplete
            options={spatialFields}
            getOptionLabel={option => option.name}
            value={field || null}
            disabled={disabled}
            disableClearable
            isOptionEqualToValue={(a, b) => a.name === b.name}
            onChange={(_, selected) =>
              onChange({ ...value, name: selected.name })
            }
            renderInput={params => <TextField {...params} label="Field" />}
          />
          {field && (
            <Box sx={{ mt: 2, maxWidth: 680 }}>
              <Alert severity="success">
                RA {field.ra}°, Dec {field.dec}°, radius {field.radius} degree
              </Alert>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {field.notes}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Predefined circular region.
              </Typography>
            </Box>
          )}
        </>
      )}
      {value.type === 'tract' && (
        <>
          <TextField
            fullWidth
            multiline
            minRows={2}
            label="Tract numbers"
            placeholder="3828, 3829, 3830"
            value={value.tracts}
            onChange={change('tracts')}
            disabled={disabled}
            error={Boolean(errors.tracts)}
            helperText={
              errors.tracts ||
              'Partition identifiers separated by commas, spaces or line breaks. Duplicates are removed.'
            }
          />
          {!errors.tracts && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              {config.values.length} unique tract(s) selected
            </Typography>
          )}
        </>
      )}
      {value.type === 'cone' && (
        <Grid container spacing={1.5} sx={{ maxWidth: 680 }}>
          {[
            ['ra', 'RA (deg)'],
            ['dec', 'Dec (deg)'],
            ['radius', 'Radius']
          ].map(([key, label]) => (
            <Grid item xs={6} sm={3} key={key}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label={label}
                value={value[key]}
                onChange={change(key)}
                disabled={disabled}
                inputProps={{ step: 'any' }}
                error={Boolean(errors[key])}
                helperText={errors[key]}
              />
            </Grid>
          ))}
          <Grid item xs={6} sm={3}>
            <TextField
              select
              fullWidth
              size="small"
              label="Radius unit"
              value={value.unit}
              onChange={changeUnit}
              disabled={disabled}
            >
              <MenuItem value="degree">degrees</MenuItem>
              <MenuItem value="arcmin">arcmin</MenuItem>
            </TextField>
          </Grid>
          {!Object.keys(errors).length && (
            <Grid item xs={12}>
              <Alert severity="success">
                RA {config.ra}°, Dec {config.dec}°, radius {config.radius}{' '}
                {config.unit}
              </Alert>
            </Grid>
          )}
        </Grid>
      )}
    </Box>
  )
}

SpatialFilterEditor.propTypes = {
  value: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool
}
