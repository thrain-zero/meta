import '@fontsource/lora/600.css'
import '@fontsource/public-sans/400.css'
import '@fontsource/public-sans/500.css'
import '@fontsource/public-sans/600.css'
import '@fontsource/public-sans/700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import NewTab from './app/NewTab'
import './index.css'

const newTabKey = 'GONewTabDetection'
let superseded = false
let root = createRoot(document.getElementById('root') as HTMLElement)
root.render(
  <StrictMode>
    <App />
  </StrictMode>
)

// Two tabs writing to the same storage would corrupt it. The newest tab wins
// and older ones step aside.
window.addEventListener('storage', ({ key }) => {
  if (key !== newTabKey || superseded) return
  superseded = true
  root.unmount()
  root = createRoot(document.getElementById('root') as HTMLElement)
  root.render(
    <StrictMode>
      <NewTab />
    </StrictMode>
  )
})
