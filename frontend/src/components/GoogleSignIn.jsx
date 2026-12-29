import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { parseError } from '../lib/api'
import { GOOGLE_CLIENT_ID, loadGoogle, needsPassword } from '../lib/google-sign-in'
import { useAuth } from '../store/auth'
import { Field, Spinner, toast } from './ui'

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
          theme: 'outline',
          shape: 'pill',
          logo_alignment: 'center',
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

  // Keep the button visible as Google draws it: laid transparent over our own button, it did not sign people in.
  // Its frame is a light page, and in dark mode the browser would paint a white box behind it.
  return <div ref={box} className="flex min-h-11 justify-center" style={{ colorScheme: 'light' }} />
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
