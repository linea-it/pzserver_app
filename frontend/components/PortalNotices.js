import ExpandLessIcon from '@mui/icons-material/ExpandLess'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { Alert, AlertTitle, Box, Button, Collapse, Stack } from '@mui/material'
import PropTypes from 'prop-types'
import { useEffect, useState } from 'react'
import AlertEnvironment from './AlertEnvironment'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'

const STORAGE_KEY = 'pzserver.collapsedNotices'

export default function PortalNotices({ isDev }) {
  const { isAuthenticated } = useAuth()
  const [notices, setNotices] = useState([])
  const [expanded, setExpanded] = useState(true)

  useEffect(() => {
    if (!isAuthenticated) {
      setNotices([])
      return
    }

    let active = true
    const loadNotices = () => {
      api
        .get('/api/portal-notices/')
        .then(({ data }) => {
          if (active) setNotices(data)
        })
        .catch(() => {
          // The portal remains usable if notices cannot be loaded.
        })
    }

    loadNotices()
    const interval = setInterval(loadNotices, 60000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [isAuthenticated])

  const version = [
    ...(isDev ? ['development'] : []),
    ...notices.map(notice => `${notice.id}:${notice.updated_at}`)
  ].join('|')

  useEffect(() => {
    if (version) setExpanded(localStorage.getItem(STORAGE_KEY) !== version)
  }, [version])

  if (!notices.length && !isDev) return null

  const toggle = () => {
    if (expanded) {
      localStorage.setItem(STORAGE_KEY, version)
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
    setExpanded(!expanded)
  }

  return (
    <Box
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: theme => theme.zIndex.appBar,
        width: '100%'
      }}
    >
      <Box
        sx={{
          bgcolor: 'background.paper',
          px: 2,
          borderBottom: 1,
          borderColor: 'divider'
        }}
      >
        <Button
          onClick={toggle}
          aria-expanded={expanded}
          aria-controls="portal-notices-content"
          endIcon={
            expanded ? (
              <ExpandLessIcon sx={{ fontSize: 16 }} />
            ) : (
              <ExpandMoreIcon sx={{ fontSize: 16 }} />
            )
          }
          size="small"
          sx={{
            color: 'text.secondary',
            fontSize: 12,
            textTransform: 'none',
            minHeight: 28,
            px: 0
          }}
        >
          Notices ({notices.length + (isDev ? 1 : 0)})
        </Button>
      </Box>
      <Collapse in={expanded} id="portal-notices-content">
        <Stack
          spacing={0.5}
          sx={{
            bgcolor: 'background.paper',
            px: 2,
            pb: 0.5,
            maxHeight: '30vh',
            overflowY: 'auto',
            '& .MuiAlert-root': { py: 0.25 }
          }}
        >
          {isDev && <AlertEnvironment />}
          {notices.map(notice => (
            <Alert
              key={notice.id}
              severity={notice.severity}
              variant="outlined"
            >
              <AlertTitle>{notice.title}</AlertTitle>
              <Box sx={{ whiteSpace: 'pre-line' }}>{notice.message}</Box>
            </Alert>
          ))}
        </Stack>
      </Collapse>
    </Box>
  )
}

PortalNotices.propTypes = {
  isDev: PropTypes.bool.isRequired
}
