export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

const SCRIPT_URL = 'https://accounts.google.com/gsi/client'
let loading

export function loadGoogle() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve(window.google.accounts.id)
    script.onerror = () => {
      loading = undefined
      script.remove()
      reject(new Error('Google sign-in script did not load'))
    }
    document.head.append(script)
  })
  return loading
}

export const needsPassword = (err) => err.response?.data?.code === 'PASSWORD_REQUIRED'
