/** Initials avatar. Monochrome on purpose: colour is reserved for match states. */
export default function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.max(13, size * 0.36) }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-subtle font-bold tracking-tight text-ink"
    >
      {initials}
    </span>
  )
}
