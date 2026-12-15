import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import { useAuth } from './store/auth'
import { useLang } from './i18n'
import { setUnauthorizedHandler } from './lib/api'
import './index.css'

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30000 } } })
setUnauthorizedHandler(() => {
  useAuth.getState().logout()
  qc.clear()
})
document.documentElement.lang = useLang.getState().lang

let scrollTimer
window.addEventListener(
  'scroll',
  () => {
    document.documentElement.classList.add('is-scrolling')
    clearTimeout(scrollTimer)
    scrollTimer = setTimeout(() => document.documentElement.classList.remove('is-scrolling'), 120)
  },
  { passive: true },
)

useAuth.getState().bootstrap()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
)
