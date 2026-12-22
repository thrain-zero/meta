import { Box, LinearProgress, Typography } from '@mui/material'
import { useEffect, useState } from 'react'

// Browsers allow about 5 million characters per site.
const QUOTA = 5 * 1024 * 1024

function usedCharacters() {
  let used = 0
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!
    used += key.length + (localStorage.getItem(key)?.length ?? 0)
  }
  return used
}
const mb = (chars: number) => (chars / 1024 / 1024).toFixed(1)

export function StorageMeter() {
  const [used, setUsed] = useState(usedCharacters)
  useEffect(() => {
    const timer = setInterval(() => setUsed(usedCharacters()), 5000)
    return () => clearInterval(timer)
  }, [])
  const percent = Math.min(100, (used / QUOTA) * 100)
  return (
    <Box sx={{ width: 260, maxWidth: '100%' }}>
      <LinearProgress
        variant="determinate"
        value={percent}
        color={percent > 85 ? 'warning' : 'primary'}
        sx={{ height: 6, borderRadius: 3 }}
        aria-hidden
      />
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.75 }}>
        {mb(used)} / {mb(QUOTA)} MB
      </Typography>
    </Box>
  )
}
