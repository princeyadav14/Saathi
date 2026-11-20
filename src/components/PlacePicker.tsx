import { useState } from 'react'
import { Building2, ChevronRight, GraduationCap, Info, Plane, Train, type LucideIcon } from 'lucide-react'
import Sheet from './ui/Sheet'
import { inputClass } from './ui/Field'
import { PLACES } from '../config/places'
import { PLACES_BY_ID } from '../config/places'
import type { PlaceType } from '../data/types'

const ICONS: Record<PlaceType, LucideIcon> = { campus: GraduationCap, station: Train, airport: Plane, city: Building2 }
const TYPE_LABEL: Record<PlaceType, string> = { campus: 'Campus', station: 'Station', airport: 'Airport', city: 'City' }

/** Bottom sheet to pick one of the fixed places. Open map search is future scope. */
export default function PlacePicker({
  title,
  exclude,
  onPick,
  onClose,
}: {
  title: string
  exclude?: string
  onPick: (placeId: string) => void
  onClose: () => void
}) {
  const [q, setQ] = useState('')
  const list = PLACES.filter((p) => p.id !== exclude && p.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Sheet title={title} onClose={onClose}>
      <label htmlFor="place-search" className="sr-only">
        Search places
      </label>
      <input
        id="place-search"
        className={`${inputClass} mb-2`}
        placeholder="Search places"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoComplete="off"
      />
      {list.length === 0 ? (
        <p className="py-6 text-center text-muted">No place matches “{q}”.</p>
      ) : (
        <ul>
          {list.map((p) => {
            const Icon = ICONS[p.type]
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onPick(p.id)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-subtle"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-subtle">
                    <Icon size={20} aria-hidden />
                  </span>
                  <span className="flex-1">
                    <span className="block font-semibold">{p.name}</span>
                    <span className="block text-[13px] text-muted">{TYPE_LABEL[p.type]}</span>
                  </span>
                  <ChevronRight size={18} className="text-muted" aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-subtle p-3 text-[13px] text-muted">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
        These are the common places for now. Picking any address on a map is coming next.
      </p>
    </Sheet>
  )
}

export const placeName = (id: string | undefined) => (id ? (PLACES_BY_ID[id]?.name ?? id) : '')
