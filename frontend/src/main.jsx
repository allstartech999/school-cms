import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AdaptiveProvider } from './context/AdaptiveContext'
import { applyCachedSchoolTheme } from './utils/theme'
import { applyCachedSiteTemplate } from './utils/templates'

applyCachedSchoolTheme()
applyCachedSiteTemplate()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AdaptiveProvider>
      <App />
    </AdaptiveProvider>
  </StrictMode>,
)
