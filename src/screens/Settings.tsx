import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, LogOut, RotateCcw } from 'lucide-react'
import Avatar from '../components/ui/Avatar'
import Button from '../components/ui/Button'
import { useApp, useUser } from '../state/AppState'

const LATER = [
  'A map on Home and a route line on each match',
  'Picking any address, not just the fixed places',
  'More fixed routes (airports, Lucknow, Rave Moti)',
  'Staff accounts, fare estimates, payments, chat, live tracking',
]

export default function Settings() {
  const user = useUser()
  const { db, signIn, signOut, resetDemo, notify } = useApp()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  const reset = async () => {
    setBusy(true)
    try {
      await resetDemo()
      notify('Demo data reset.')
      setConfirming(false)
    } catch {
      notify("Couldn't reset. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-8">
      <h1 className="text-[28px] font-extrabold">Settings</h1>

      <section aria-label="Your profile" className="flex items-center gap-3 rounded-[var(--radius-card)] border border-line p-4">
        <Avatar name={user.name} size={48} />
        <div className="min-w-0">
          <p className="text-[17px] font-bold">{user.name}</p>
          <p className="truncate text-[15px] text-muted">
            {user.hall} · {user.email}
          </p>
        </div>
      </section>

      <section aria-labelledby="switch-heading">
        <h2 id="switch-heading" className="text-lg font-bold">
          Switch persona
        </h2>
        <p className="mb-2 text-[15px] text-muted">See both sides of a request: post as one student, answer as another.</p>
        <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
          {db.users.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                aria-label={`Switch to ${u.name}`}
                aria-current={u.id === user.id}
                onClick={() => {
                  signIn(u.id)
                  navigate('/')
                }}
                className="flex min-h-14 w-full items-center gap-3 px-3 text-left hover:bg-subtle"
              >
                <Avatar name={u.name} size={40} />
                <span className="flex-1">
                  <span className="block font-semibold">{u.name}</span>
                  <span className="block text-[13px] text-muted">{u.hall}</span>
                </span>
                {u.id === user.id && <Check size={20} aria-label="Current" />}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="data-heading" className="flex flex-col gap-2">
        <h2 id="data-heading" className="text-lg font-bold">
          Demo data
        </h2>
        <p className="text-[15px] text-muted">Everything lives in this browser. Reset to bring back the seeded trips, rides and requests.</p>
        {confirming ? (
          <div className="rounded-[var(--radius-card)] bg-danger-soft p-3">
            <p className="mb-2 text-[15px] font-medium text-danger">This erases your changes and trips.</p>
            <div className="flex gap-2">
              <Button size="sm" variant="danger" disabled={busy} onClick={reset}>
                Yes, reset
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setConfirming(false)}>
                Keep my data
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" onClick={() => setConfirming(true)}>
            <RotateCcw size={18} aria-hidden /> Reset demo data
          </Button>
        )}
      </section>

      <section aria-labelledby="later-heading">
        <h2 id="later-heading" className="text-lg font-bold">
          Coming later
        </h2>
        <ul className="mt-1 list-disc pl-5 text-[15px] text-muted">
          {LATER.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <Button
        variant="ghost"
        onClick={() => {
          signOut()
          navigate('/welcome')
        }}
      >
        <LogOut size={18} aria-hidden /> Sign out
      </Button>
    </div>
  )
}
