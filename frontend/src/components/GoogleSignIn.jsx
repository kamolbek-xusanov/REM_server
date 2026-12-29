import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { parseError } from '../lib/api'
import { GOOGLE_CLIENT_ID, loadGoogle, needsPassword } from '../lib/google-sign-in'
import { useAuth } from '../store/auth'
import { Field, Spinner, toast } from './ui'

const GoogleLogo = () => (
  <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
)

function GoogleButton({ onCredential }) {
  const t = useT()
  const box = useRef(null)
  const handler = useRef(onCredential)
  const lang = useLang((s) => s.lang)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    handler.current = onCredential
  })

  useEffect(() => {
    let active = true
    loadGoogle()
      .then((google) => {
        if (!active || !box.current) return
        google.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: ({ credential }) => handler.current(credential),
        })
        box.current.replaceChildren()
        google.renderButton(box.current, {
          size: 'large',
          text: 'continue_with',
          width: Math.min(box.current.clientWidth, 400),
          locale: lang,
        })
      })
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [lang])

  if (failed) return <p className="text-center text-sm text-slate2-500">{t('a.googleOff')}</p>

  // Google draws its button in a frame that cannot be styled. The visible button is ours, and Google's own
  // button lies over it, transparent, so the click and the keyboard focus still go to Google.
  return (
    <div className="btn-ghost btn-nav w-full focus-within:ring-4 focus-within:ring-wine-600/15">
      <span aria-hidden="true" className="flex items-center gap-3">
        <GoogleLogo />
        {t('a.google')}
      </span>
      <div ref={box} className="absolute inset-0 z-10 flex items-center justify-center opacity-0" />
    </div>
  )
}

export function GoogleSignIn({ from }) {
  const t = useT()
  const nav = useNavigate()
  const loginWithGoogle = useAuth((s) => s.loginWithGoogle)
  const [credential, setCredential] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  if (!GOOGLE_CLIENT_ID) return null

  const signIn = async (data) => {
    setErr('')
    setBusy(true)
    try {
      const user = await loginWithGoogle(data)
      toast('success', t('a.welcome'))
      nav(from || (user.role === 'ADMIN' ? '/admin' : '/dashboard'), { replace: true })
    } catch (e) {
      setBusy(false)
      if (needsPassword(e)) return setCredential(data.credential)
      setErr(data.password && parseError(e).status === 401 ? t('a.badPass') : t('a.googleErr'))
    }
  }

  const link = (e) => {
    e.preventDefault()
    if (password) signIn({ credential, password })
  }

  const cancel = () => {
    setCredential('')
    setPassword('')
    setErr('')
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="flex items-center gap-3 text-sm text-slate2-500">
        <span className="h-px flex-1 bg-current opacity-25" />
        {t('a.or')}
        <span className="h-px flex-1 bg-current opacity-25" />
      </div>
      {credential ? (
        <form onSubmit={link} className="space-y-4">
          <p className="text-sm">{t('a.linkInfo')}</p>
          <Field label={t('a.pass')}>
            <input
              type="password"
              autoComplete="current-password"
              autoFocus
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <button className="btn-wine btn-nav w-full" disabled={busy || !password}>
            {busy && <Spinner size={16} />}
            {t('a.link')}
          </button>
          <button type="button" onClick={cancel} className="link-u mx-auto block text-sm">
            {t('c.cancel')}
          </button>
        </form>
      ) : (
        <GoogleButton onCredential={(token) => signIn({ credential: token })} />
      )}
      {err && (
        <p role="alert" className="rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-badfg">
          {err}
        </p>
      )}
    </div>
  )
}
