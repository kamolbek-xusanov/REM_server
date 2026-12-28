import { ArrowLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useT } from '../i18n'

export default function BackButton({ fallback = '/properties', className = '' }) {
  const t = useT()
  const navigate = useNavigate()
  const { key } = useLocation()

  return (
    <button
      type="button"
      onClick={() => (key === 'default' ? navigate(fallback) : navigate(-1))}
      className={`inline-flex items-center gap-2 rounded-full border border-ivory-200 bg-paper px-3.5 py-2 text-sm font-semibold transition duration-200 hover:-translate-x-0.5 hover:border-wine-600 hover:text-accent ${className}`}
    >
      <ArrowLeft size={16} />
      {t('c.back')}
    </button>
  )
}
