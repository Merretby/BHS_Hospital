import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/caladea/latin-400.css'
import '@fontsource/caladea/latin-ext-400.css'
import '@fontsource/caladea/latin-700.css'
import '@fontsource-variable/open-sans/index.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/noto-naskh-arabic/arabic-600.css'
import './styles/index.css'
import { startContent } from './cms/store'
import App from './App'

startContent()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
