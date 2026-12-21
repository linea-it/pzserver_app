import Backdrop from '@mui/material/Backdrop'
import Box from '@mui/material/Box'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Checkbox from '@mui/material/Checkbox'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid'
import Link from '@mui/material/Link'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import Snackbar from '@mui/material/Snackbar'
import SnackbarContent from '@mui/material/SnackbarContent'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/system'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import SearchField from '../components/SearchField'
import SpeczData from '../components/SpeczData'
import { getPipelineByName } from '../services/pipeline'
import { submitProcess } from '../services/process'

function getPipelineDefaults(config) {
  const combineType =
    config?.param?.run?.combine_type ?? config?.param?.combine_type
  const flag =
    config?.param?.filters?.z_flag_homogenized_value_to_cut ??
    config?.param?.z_flag_homogenized_value_to_cut

  return {
    combineType: combineType ?? 'concatenate',
    flagToCut: flag == null ? '3.0' : Number(flag).toFixed(1),
    outputFormat: config?.output_format ?? 'parquet'
  }
}

function SpeczCatalogs() {
  const theme = useTheme()

  const [combinedCatalogName, setCombinedCatalogName] = useState('')
  const [resolveDuplicates, setResolveDuplicates] = useState('concatenate')
  const [flagToCut, setFlagToCut] = useState('3.0')
  const router = useRouter()
  const [snackbarOpen, setSnackbarOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [openDialog, setOpenDialog] = useState(false)
  const [snackbarMessage, setSnackbarMessage] = useState('')
  const [snackbarColor, setSnackbarColor] = useState('')
  const [pipeline, setPipeline] = useState(null)
  const [description, setDescription] = useState('')
  const [fieldErrors] = useState({})
  const [selectedProducts, setSelectedProducts] = useState([])
  const [outputFormat, setOutputFormat] = useState('parquet')
  const [search, setSearch] = useState('')
  const [officialOnly, setOfficialOnly] = useState(false)

  useEffect(() => {
    const fetchPipelineData = async () => {
      try {
        const response = await getPipelineByName({
          name: 'combine_redshift_dedup'
        })
        const pipelineData = response.data.results[0]

        const defaults = getPipelineDefaults(pipelineData.system_config)
        setPipeline(pipelineData)
        setResolveDuplicates(defaults.combineType)
        setFlagToCut(defaults.flagToCut)
        setOutputFormat(defaults.outputFormat)
      } catch (error) {
        console.error('Error fetching pipeline data from API', error)
      }
    }
    fetchPipelineData()
  }, [])

  const handleClearForm = () => {
    const defaults = getPipelineDefaults(pipeline?.system_config)
    setCombinedCatalogName('')
    setDescription('')
    setFlagToCut(defaults.flagToCut)
    setSelectedProducts([])
    setOutputFormat(defaults.outputFormat)
    setResolveDuplicates(defaults.combineType)
  }

  const handleResolveDuplicates = event => {
    setResolveDuplicates(event.target.value)
  }

  const handleSnackbarClose = () => {
    setSnackbarOpen(false)
    setIsSubmitting(false)
  }

  const handleDialogClose = () => {
    setOpenDialog(false)
    router.push('/user_products')
  }

  const handleRun = async () => {
    setIsSubmitting(true)

    if (combinedCatalogName.trim() === '') {
      setSnackbarMessage(
        'Your process has not been submitted. Please fill in the combine redshift name.'
      )
      setSnackbarColor(theme.palette.warning.main)
      setSnackbarOpen(true)
      setIsSubmitting(false)
      return
    }

    if (selectedProducts.length < 2) {
      setSnackbarMessage('Please select at least 2 products.')
      setSnackbarColor(theme.palette.warning.main)
      setSnackbarOpen(true)
      setIsSubmitting(false)
      return
    }

    const sanitizedCatalogName = combinedCatalogName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .replace(/[\s*,\-*/]+/g, '_')

    try {
      // Create the JSON object
      const processData = {
        display_name: sanitizedCatalogName,
        pipeline: pipeline.id,
        used_config: {
          param: {
            run: { combine_type: resolveDuplicates },
            filters: { z_flag_homogenized_value_to_cut: Number(flagToCut) }
          }
        },
        description,
        inputs: selectedProducts.map(product => product.id),
        output_format: outputFormat
      }

      // tentativa de envio do json via POST
      setIsLoading(true)
      await submitProcess(processData)
      setSnackbarMessage('')
      handleClearForm()
      setOpenDialog(true)
    } catch (error) {
      console.error('Error submitting the process:', error)
      setSnackbarMessage('There was an error submitting your process.')
      setSnackbarColor(theme.palette.error.main)
      setSnackbarOpen(true)
    } finally {
      setIsSubmitting(false)
      setIsLoading(false)
    }
  }

  const handleProductSelection = selectedProducts => {
    setSelectedProducts(selectedProducts)
  }

  const handleOutputFormatChange = event => {
    setOutputFormat(event.target.value)
  }

  const handleFlagToCutChange = event => {
    setFlagToCut(event.target.value)
  }

  const styles = {
    root: {
      transition: 'box-shadow 300ms cubic-bezier(0.4, 0, 0.2, 1) 0ms',
      borderRadius: '4px',
      padding: theme.spacing(3),
      flex: '1 1 0%'
    }
  }

  return (
    <Paper style={styles.root}>
      <CardContent>
        <Grid container spacing={3}>
          <Breadcrumbs aria-label="breadcrumb">
            <Link color="inherit" href="/">
              Home
            </Link>
            <Link color="inherit" href="pz_pipelines">
              Pipelines
            </Link>
            <Typography color="textPrimary">
              Combine Redshift Catalogs
            </Typography>
          </Breadcrumbs>
          <Grid item xs={12}>
            <Typography variant="h4" mb={3} textAlign={'center'}>
              Combine Redshift Catalogs
            </Typography>
            <Typography variant="body1" component="p" mb={3} textAlign={'left'}>
              The Combine Redshift Catalogs pipeline creates a single redshift
              sample by concatenating multiple pre-registered individual
              Redshift Catalogs. It uses LSDB to perform spatial cross-matching
              (all-to-all) in order to identify multiple measurements of the
              same galaxies and optionally select a sample containing only
              unique objects.
            </Typography>
          </Grid>
          <Grid item xs={12}>
            <Box display="flex" alignItems="center">
              <Typography variant="body1" mr={'16px'}>
                1. Combined catalog name:
              </Typography>
              <TextField
                id="combinedCatalogName"
                variant="outlined"
                value={combinedCatalogName}
                onChange={event => setCombinedCatalogName(event.target.value)}
                error={isSubmitting && combinedCatalogName.trim() === ''}
                helperText={
                  isSubmitting && combinedCatalogName.trim() === ''
                    ? 'This field is required.'
                    : ''
                }
              />
            </Box>
          </Grid>
          <Grid item xs={12}>
            <Typography variant="body1" mr={'16px'} mb={1}>
              2. Description (optional):
            </Typography>
            <FormControl sx={{ width: '60%' }}>
              <TextField
                name="description"
                label="Description"
                multiline
                minRows={3}
                value={description}
                onChange={event => setDescription(event.target.value)}
                error={!!fieldErrors.description}
                helperText={fieldErrors.description}
                sx={{
                  '& .MuiInputBase-root': {
                    height: 'auto'
                  }
                }}
              />
            </FormControl>
          </Grid>
          <Grid item xs={12}>
            <Box display="flex" alignItems="center">
              <Typography variant="body1" mb={1}>
                3. Select the Redshift Catalogs to include in your sample:
              </Typography>
              <SearchField onChange={query => setSearch(query)} />
              <FormControlLabel
                sx={{ ml: 1 }}
                control={
                  <Checkbox
                    checked={officialOnly}
                    onChange={e => setOfficialOnly(e.target.checked)}
                  />
                }
                label="Official products"
              />
            </Box>
            <Card>
              <CardContent>
                <SpeczData
                  query={search}
                  filters={officialOnly ? { official_product: true } : {}}
                  onSelectionChange={handleProductSelection}
                  clearSelection={selectedProducts.length === 0}
                />
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12}>
            <Typography variant="body1" component="div">
              4. Filter by homogenized flag (greater than or equal to):
              <Select value={flagToCut} onChange={handleFlagToCutChange}>
                <MenuItem value="0.0">0</MenuItem>
                <MenuItem value="1.0">1</MenuItem>
                <MenuItem value="2.0">2</MenuItem>
                <MenuItem value="3.0">3</MenuItem>
                <MenuItem value="4.0">4</MenuItem>
              </Select>
              <Typography
                component="div"
                sx={{ margin: '12px' }}
                variant="body2"
              >
                ** see the definition of the standardized flag system in the{' '}
                <Link
                  underline="always"
                  href="https://docs.linea.org.br/en/sci-platforms/pz_server_crc.html"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  pipeline documentation
                </Link>
              </Typography>
            </Typography>
          </Grid>

          <Grid item xs={12}>
            <Typography variant="body1" component="div">
              5. Resolve duplicates **:
              <Select
                value={resolveDuplicates}
                onChange={handleResolveDuplicates}
              >
                <MenuItem value="concatenate">
                  No. (Concatenate catalogs stacking columns with the same
                  name.)
                </MenuItem>
                <MenuItem value="concatenate_and_mark_duplicates">
                  Yes, but keep all. (Use LSDB to find duplicates and provide
                  information as an extra column.)
                </MenuItem>
                <MenuItem value="concatenate_and_remove_duplicates">
                  Yes, and remove duplicates. (Use LSDB to find and remove
                  duplicates. Provides a single redshift measurement for unique
                  galaxies.)
                </MenuItem>
              </Select>
              <Typography
                component="div"
                sx={{ margin: '12px' }}
                variant="body2"
              >
                ** see methodology details and learn how to customize duplicates
                resolution criteria in the{' '}
                <Link
                  underline="always"
                  href="https://docs.linea.org.br/en/sci-platforms/pz_server_crc.html"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  pipeline documentation
                </Link>
              </Typography>
            </Typography>
          </Grid>

          <Grid item xs={12}>
            <Typography variant="body1" component="div">
              6. Output format:
              <Select value={outputFormat} onChange={handleOutputFormatChange}>
                <MenuItem value="parquet">parquet</MenuItem>
                <MenuItem value="csv">csv</MenuItem>
                <MenuItem value="fits">fits</MenuItem>
                <MenuItem value="hdf5">hdf5</MenuItem>
                <MenuItem value="hats">hats</MenuItem>
                <MenuItem value="votable" disabled>
                  VOTable
                </MenuItem>
              </Select>
            </Typography>
          </Grid>

          <Grid item xs={12}>
            <Box display="flex" justifyContent="center" mt={2}>
              <Button
                variant="outlined"
                onClick={handleClearForm}
                sx={{ marginRight: '12px' }}
              >
                Clear form
              </Button>
              <Button
                variant="contained"
                onClick={handleRun}
                disabled={!pipeline}
              >
                Run
              </Button>
            </Box>
          </Grid>
        </Grid>
        <Backdrop
          sx={theme => ({ color: '#fff', zIndex: theme.zIndex.drawer + 1 })}
          open={isLoading}
        >
          <CircularProgress color="inherit" />
        </Backdrop>

        <Dialog open={openDialog} onClose={handleDialogClose}>
          <DialogContent>
            <DialogContentText sx={{ textAlign: 'center' }}>
              Your process has been submitted successfully. <br />
              The results will appear as a new product on the list soon.
            </DialogContentText>
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'center' }}>
            <Button onClick={handleDialogClose} autoFocus>
              OK
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          open={snackbarOpen}
          onClose={handleSnackbarClose}
        >
          <SnackbarContent
            message={snackbarMessage}
            style={{ backgroundColor: snackbarColor }}
          />
        </Snackbar>
      </CardContent>
    </Paper>
  )
}

export default SpeczCatalogs
