import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, MapPin, BedDouble, Bath, Maximize } from 'lucide-react'
import { useT } from '../i18n'
import { useAuth } from '../store/auth'
import { useFavorites, useMoney } from '../hooks'
import { imageUrl, onImgError } from '../lib/api'
import { catName, cityName, sortedImages } from '../lib/format'
import { VillaArt } from './art'

export const NoPhoto = ({ className = '', tone = 0 }) => <VillaArt tone={tone} className={`block ${className}`} />

export function FavButton({ id, className = '' }) {
  const t = useT()
  const user = useAuth((s) => s.user)
  const nav = useNavigate()
  const loc = useLocation()
  const { ids, toggle } = useFavorites()
  const on = ids.has(id)
  return (
    <motion.button
      whileTap={{ scale: 0.8 }}
      aria-pressed={on}
      aria-label={on ? t('d.remFav') : t('d.addFav')}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        if (!user) return nav('/login', { state: { from: loc.pathname + loc.search } })
        toggle(id)
      }}
      className={`grid h-10 w-10 place-items-center rounded-full bg-paper/95 shadow-soft backdrop-blur transition duration-200 hover:scale-110 hover:bg-wine-600 [&:hover_svg]:text-white ${className}`}
    >
      <Heart size={18} className={on ? 'fill-wine-600 text-accent' : 'text-fg'} />
    </motion.button>
  )
}
export default function PropertyCard({ p, i = 0 }) {
  const t = useT()
  const fmt = useMoney()
  const img = sortedImages(p)[0]
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ delay: (i % 4) * 0.06, duration: 0.5 }}
      className="group card overflow-hidden transition duration-300 hover:-translate-y-1.5 hover:shadow-lift"
    >
      <Link to={`/properties/${p.id}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-ink-800">
          {img ? (
            <img
              onError={onImgError}
              src={imageUrl(img.url)}
              alt={img.altText || p.title}
              loading="lazy"
              className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
            />
          ) : (
            <NoPhoto className="h-full w-full" tone={p.id} />
          )}
          <span className="absolute left-2 top-2 max-w-[70%] truncate rounded-lg bg-wine-600 px-2 py-0.5 text-[11px] font-bold text-white shadow-soft sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-xs">
            {catName(p.category, t)}
          </span>
          <span
            className={`absolute bottom-2 left-2 rounded-lg px-2 py-0.5 text-[11px] font-bold backdrop-blur sm:bottom-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-xs ${p.listingType === 'RENT' ? 'bg-ink-900/85 text-white' : 'bg-ok text-white'}`}
          >
            {t('type.' + p.listingType)}
          </span>
          <FavButton id={p.id} className="absolute right-2 top-2 !h-8 !w-8 sm:right-3 sm:top-3 sm:!h-10 sm:!w-10" />
        </div>
        <div className="p-3 sm:p-4">
          <p className="truncate font-serif text-xl font-bold leading-tight text-accent sm:text-2xl">{fmt(p)}</p>
          <h3 className="mt-0.5 truncate font-sans text-sm font-bold sm:mt-1 sm:text-base">{p.title}</h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate2-500 sm:mt-1 sm:text-sm">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">
              {cityName(p.city, t)}, {p.address}
            </span>
          </p>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-ivory-200 pt-2 text-[11px] font-semibold text-slate2-700 sm:mt-3 sm:gap-x-4 sm:pt-3 sm:text-xs">
            <span className="flex items-center gap-1">
              <Maximize size={13} />
              {p.area} {t('c.sqm')}
            </span>
            {p.rooms > 0 && (
              <span className="flex items-center gap-1">
                <BedDouble size={13} />
                {p.rooms}
              </span>
            )}
            {p.bathrooms > 0 && (
              <span className="flex items-center gap-1">
                <Bath size={13} />
                {p.bathrooms}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.article>
  )
}
export const CardSkeleton = () => (
  <div className="card overflow-hidden">
    <div className="skeleton aspect-[4/3] rounded-none" />
    <div className="space-y-3 p-3 sm:p-4">
      <div className="skeleton h-5 w-1/2" />
      <div className="skeleton h-4 w-3/4" />
      <div className="skeleton h-4 w-2/3" />
    </div>
  </div>
)
