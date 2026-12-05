import { Moon, Sun } from 'lucide-react'
import { useT } from '../i18n'
import { useTheme } from '../store/theme'

export default function ThemeToggle({ className = '' }) {
  const t = useT()
  const { dark, toggle } = useTheme()
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={t(dark ? 'theme.light' : 'theme.dark')}
      title={t(dark ? 'theme.light' : 'theme.dark')}
      className={`icon-btn ${className}`}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
