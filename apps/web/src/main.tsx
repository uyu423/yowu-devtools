import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import { ThemeProvider } from '@/components/theme/ThemeProvider'
import { I18nProvider } from '@/components/i18n/I18nProvider'
import { startAnalytics } from '@/lib/analytics'
import { detectLocale, getToolPathFromUrl } from '@/lib/i18nUtils'
import { startPwa } from '@/lib/pwa'
import { loadFirstTexts } from '@/lib/textLoader'
import { toolLoader } from '@/lib/toolLoader'
import { getToolByPath } from '@/tools'

startAnalytics()
startPwa()

// Together with the texts, not after the first render
const { pathname } = window.location
const tool = getToolByPath(getToolPathFromUrl(pathname))
if (tool) toolLoader.preload(tool.id)

void loadFirstTexts(detectLocale(pathname)).then((canStart) => {
  if (!canStart) return
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <ThemeProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <I18nProvider>
            <App />
          </I18nProvider>
        </BrowserRouter>
      </ThemeProvider>
    </React.StrictMode>,
  )
})
