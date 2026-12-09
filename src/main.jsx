import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import './theme/knotnexTheme.css'
import App from './App.jsx'

// Enforce global Light Theme synchronously prior to initial React render
if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('data-theme', 'light')
  document.documentElement.style.colorScheme = 'light'
  if (document.body) {
    document.body.classList.remove('dark-mode')
  }
}
try {
  localStorage.removeItem('knotnex_dark_mode')
  sessionStorage.removeItem('knotnex_dark_mode')
} catch {
  // Ignore storage access errors
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
