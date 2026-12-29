import { Link } from 'react-router-dom'
import { useT } from '../i18n'
import { useAuth } from '../store/auth'
import { Logo } from './art'

export default function Footer() {
  const t = useT()
  const user = useAuth((s) => s.user)
  const links = [
    ['/', 'nav.discover'],
    ['/properties', 'nav.properties'],
    ['/map', 'nav.map'],
    [user ? '/dashboard/properties/new' : '/login', 'nav.add'],
    ['/privacy', 'f.privacy'],
  ]
  return (
    <footer className="mt-16 border-t border-ivory-200">
      <div className="container-x flex flex-col items-start justify-between gap-6 py-8 sm:flex-row sm:items-center">
        <div>
          <Logo chip width={150} />
          <p className="mt-3 max-w-xs text-sm text-slate2-500">{t('f.tag')}</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label="footer">
          {links.map(([to, k]) => (
            <Link key={k} to={to} className="link-u">
              {t(k)}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-ivory-200 py-4 text-center text-xs font-medium text-slate2-500">
        © {new Date().getFullYear()} UyTop. {t('f.rights')}
      </div>
    </footer>
  )
}
