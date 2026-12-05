import { Check, ChevronDown, Coins, Globe } from 'lucide-react'
import { LANGS, useLang } from '../i18n'
import { CURRENCIES, useCurrency } from '../store/currency'
import { Menu } from './ui'

const SYMBOL = { UZS: "so'm", USD: '$', EUR: '€', RUB: '₽' }
const trigger = (icon, label, open, toggle, name) => (
  <button
    type="button"
    onClick={toggle}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label={name}
    className="inline-flex h-10 items-center gap-1 rounded-full border border-ivory-200 bg-paper px-2.5 text-sm sm:gap-1.5 sm:px-3 font-bold text-fg transition duration-200 hover:-translate-y-0.5 hover:border-wine-600 hover:bg-wine-600 hover:text-white"
  >
    <span className="hidden sm:inline">{icon}</span>
    {label}
    <ChevronDown size={14} className={`transition ${open ? 'rotate-180' : ''}`} />
  </button>
)
const item = (active, onClick, children) => (
  <button
    type="button"
    role="option"
    aria-selected={active}
    onClick={onClick}
    className={`flex w-full items-center justify-between gap-6 rounded-lg px-3 py-2 text-left text-sm font-semibold transition hover:bg-wine-600 hover:text-white ${active ? 'bg-ivory-100' : ''}`}
  >
    <span>{children}</span>
    {active && <Check size={15} />}
  </button>
)

export function LangSwitch({ align = 'right' }) {
  const { lang, setLang } = useLang()
  return (
    <Menu
      align={align}
      trigger={({ open, toggle }) => trigger(<Globe size={15} />, lang.toUpperCase(), open, toggle, 'Language')}
    >
      {({ close }) =>
        LANGS.map((l) => (
          <div key={l.code}>
            {item(
              l.code === lang,
              () => {
                setLang(l.code)
                close()
              },
              l.name,
            )}
          </div>
        ))
      }
    </Menu>
  )
}
export function CurrencySwitch({ align = 'right' }) {
  const { cur, setCur } = useCurrency()
  return (
    <Menu align={align} trigger={({ open, toggle }) => trigger(<Coins size={15} />, cur, open, toggle, 'Currency')}>
      {({ close }) =>
        CURRENCIES.map((c) => (
          <div key={c}>
            {item(
              c === cur,
              () => {
                setCur(c)
                close()
              },
              `${c} · ${SYMBOL[c]}`,
            )}
          </div>
        ))
      }
    </Menu>
  )
}
export default function Switchers({ className = '', align }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <LangSwitch align={align} />
      <CurrencySwitch align={align} />
    </div>
  )
}
