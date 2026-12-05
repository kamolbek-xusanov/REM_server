import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Search, X } from 'lucide-react'
import { useLang, useT } from '../i18n'
import { CITY_COORDS } from '../lib/format'
import { Spinner, toast } from './ui'

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTR = '&copy; OpenStreetMap'
const DEFAULT_CENTER = CITY_COORDS.Toshkent

const pin = (active) =>
  L.divIcon({
    className: '',
    iconSize: [34, 44],
    iconAnchor: [17, 42],
    html: `<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg"><path d="M17 43C17 43 32 27 32 16A15 15 0 0 0 2 16C2 27 17 43 17 43Z" fill="${active ? '#D9A566' : '#7A2727'}" stroke="#FFF9F2" stroke-width="2.5"/><circle cx="17" cy="16" r="6" fill="#FFF9F2"/></svg>`,
  })

function Fit({ points }) {
  const map = useMap()
  const key = JSON.stringify(points)
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [36, 36], maxZoom: 14 })
    else if (points.length === 1) map.setView(points[0], 13)
  }, [key])
  return null
}

function FlySelected({ item }) {
  const map = useMap()
  useEffect(() => {
    if (item) map.flyTo([Number(item.latitude), Number(item.longitude)], Math.max(map.getZoom(), 13), { duration: 0.5 })
  }, [item?.id])
  return null
}

export function PropertyMap({
  items = [],
  selectedId,
  onSelect,
  className = '',
  interactive = true,
  focusSelected = false,
  fallbackCenter = DEFAULT_CENTER,
}) {
  const points = useMemo(() => items.map((p) => [Number(p.latitude), Number(p.longitude)]), [items])
  return (
    <MapContainer
      center={points[0] || fallbackCenter}
      zoom={6}
      scrollWheelZoom={interactive}
      dragging={interactive}
      doubleClickZoom={interactive}
      zoomControl={interactive}
      className={`map-tiles z-0 ${className}`}
    >
      <TileLayer url={TILES} attribution={ATTR} />
      <Fit points={points} />
      {focusSelected && <FlySelected item={items.find((p) => p.id === selectedId)} />}
      {items.map((p, i) => (
        <Marker
          key={p.id}
          position={points[i]}
          icon={pin(p.id === selectedId)}
          eventHandlers={{ click: () => onSelect?.(p) }}
          zIndexOffset={p.id === selectedId ? 1000 : 0}
        />
      ))}
    </MapContainer>
  )
}

function Clicks({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) })
  return null
}
function Fly({ value }) {
  const map = useMap()
  useEffect(() => {
    if (value) map.flyTo([value.lat, value.lng], Math.max(map.getZoom(), 14), { duration: 0.6 })
  }, [value?.lat, value?.lng])
  return null
}

export function LocationPicker({ value, onChange, city }) {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const center = value ? [value.lat, value.lng] : CITY_COORDS[city] || DEFAULT_CENTER
  const set = (lat, lng) => onChange({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) })

  const locate = () => {
    if (!navigator.geolocation) return toast('error', t('map.noGeo'))
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set(pos.coords.latitude, pos.coords.longitude)
        setBusy(false)
      },
      () => {
        toast('error', t('map.geoDenied'))
        setBusy(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }
  const search = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!q.trim()) return
    setBusy(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=uz&q=${encodeURIComponent(q.trim())}`,
        { headers: { 'Accept-Language': lang } },
      )
      const [hit] = await res.json()
      hit ? set(Number(hit.lat), Number(hit.lon)) : toast('warn', t('map.notFound'))
    } catch {
      toast('error', t('c.netErr'))
    }
    setBusy(false)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="flex w-full min-w-0 gap-2 sm:w-auto sm:flex-1">
          <input
            className="input min-w-0"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search(e)}
            placeholder={t('map.searchPh')}
            aria-label={t('map.searchPh')}
          />
          <button
            type="button"
            className="btn-dark shrink-0 !px-4"
            onClick={search}
            disabled={busy}
            aria-label={t('c.search')}
          >
            {busy ? <Spinner size={16} /> : <Search size={16} />}
          </button>
        </div>
        <button type="button" className="btn-ghost" onClick={locate} disabled={busy}>
          <Crosshair size={16} />
          {t('map.mine')}
        </button>
        {value && (
          <button type="button" className="btn-ghost" onClick={() => onChange(null)}>
            <X size={16} />
            {t('map.clear')}
          </button>
        )}
      </div>
      <div className="relative h-72 overflow-hidden rounded-xl2 border border-ivory-200 sm:h-80">
        <MapContainer center={center} zoom={value ? 14 : 11} className="map-tiles h-full w-full">
          <TileLayer url={TILES} attribution={ATTR} />
          <Clicks onPick={set} />
          <Fly value={value} />
          {value && (
            <Marker
              position={[value.lat, value.lng]}
              icon={pin(false)}
              draggable
              eventHandlers={{
                dragend: (e) => {
                  const p = e.target.getLatLng()
                  set(p.lat, p.lng)
                },
              }}
            />
          )}
        </MapContainer>
      </div>
      <p className="text-xs font-medium text-slate2-500">{value ? `${value.lat}, ${value.lng}` : t('map.hint')}</p>
    </div>
  )
}
