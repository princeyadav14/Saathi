import Chip from './ui/Chip'
import { FLEX_PRESETS_MIN } from '../config/rules'

const LABEL: Record<number, string> = { 0: 'None', 15: '15m', 30: '30m', 60: '1h', 180: '3h', 1440: '1 day' }

/** One flexibility control: "Can leave earlier by" / "Can leave later by". */
export default function FlexPicker({
  label,
  value,
  onChange,
  error,
}: {
  label: string
  value: number
  onChange: (min: number) => void
  error?: string
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-[15px] font-semibold">{label}</span>
      <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1" data-testid="flex-chips">
        {FLEX_PRESETS_MIN.map((m) => (
          <Chip key={m} compact selected={value === m} onClick={() => onChange(m)} aria-label={`${label} ${LABEL[m]}`}>
            {LABEL[m]}
          </Chip>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
