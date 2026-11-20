import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import Avatar from '../components/ui/Avatar'
import Button from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import Field, { inputClass } from '../components/ui/Field'
import { useApp } from '../state/AppState'
import { HALLS } from '../config/halls'
import type { Gender } from '../data/types'

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
]

/** Mocked sign-in: only the @iitk.ac.in domain is checked. */
export default function Welcome() {
  const { db, user, signIn, register } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [hall, setHall] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [gender, setGender] = useState<Gender | undefined>()
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (user) navigate('/', { replace: true })
  }, [user, navigate])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = email.trim().toLowerCase()
    if (!/^[^\s@]+@iitk\.ac\.in$/.test(clean)) {
      return setErrors({ email: 'Use your @iitk.ac.in email address' })
    }
    const existing = db.users.find((u) => u.email === clean)
    if (existing) return signIn(existing.id)

    const next: Record<string, string> = {}
    if (name.trim().length < 2) next.name = 'Enter your name'
    if (!hall) next.hall = 'Pick your hall'
    if (whatsapp.replace(/\D/g, '').length < 10) next.whatsapp = 'Enter a 10-digit WhatsApp number'
    setErrors(next)
    if (Object.keys(next).length) return
    register({
      email: clean,
      name: name.trim(),
      hall,
      whatsapp: whatsapp.trim(),
      ...(gender ? { gender } : {}),
    })
  }

  return (
    <div className="flex flex-1 animate-fade-in flex-col gap-8 px-4 pt-10 pb-10">
      <header>
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-ink" aria-hidden>
          <span className="h-3.5 w-3.5 rounded-full bg-white" />
          <span className="-ml-1 h-3.5 w-3.5 rounded-full border-2 border-white" />
        </div>
        <h1 className="text-[32px] font-extrabold">Saathi</h1>
        <p className="mt-1 text-[17px] text-muted">Find someone at IIT Kanpur going your way, and share the cab.</p>
      </header>

      <form onSubmit={submit} noValidate className="flex flex-col gap-4" aria-label="Sign in">
        <Field label="IITK email" htmlFor="email" error={errors.email} hint="Already have an account? Just enter your email.">
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className={inputClass}
            placeholder="you@iitk.ac.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Name" htmlFor="name" error={errors.name}>
          <input id="name" className={inputClass} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Hall" htmlFor="hall" error={errors.hall}>
          <select id="hall" className={inputClass} value={hall} onChange={(e) => setHall(e.target.value)}>
            <option value="">Choose your hall</option>
            {HALLS.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </Field>
        <Field
          label="WhatsApp number"
          htmlFor="whatsapp"
          error={errors.whatsapp}
          hint="Shared only with people whose request you accept, or who accept yours."
        >
          <input
            id="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={inputClass}
            placeholder="+91"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
          />
        </Field>
        <div role="group" aria-label="Gender (optional)" className="flex flex-col gap-1.5">
          <span className="text-[15px] font-semibold">Gender (optional)</span>
          <div className="flex flex-wrap gap-2">
            {GENDERS.map((g) => (
              <Chip key={g.value} selected={gender === g.value} onClick={() => setGender(gender === g.value ? undefined : g.value)}>
                {g.label}
              </Chip>
            ))}
          </div>
          <p className="text-[13px] text-muted">Only used if you choose "same gender only" on a trip.</p>
        </div>
        <Button type="submit">Continue</Button>
        <p className="text-center text-[13px] text-muted">Prototype sign-in: only the @iitk.ac.in domain is checked, no password.</p>
      </form>

      <section aria-labelledby="demo-heading">
        <h2 id="demo-heading" className="text-lg font-bold">
          Try demo as…
        </h2>
        <p className="mb-2 text-[15px] text-muted">Pick a seeded student to see the app from their side. You can switch any time in Settings.</p>
        <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
          {db.users.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => signIn(u.id)}
                aria-label={`Try demo as ${u.name}`}
                className="flex min-h-14 w-full items-center gap-3 px-3 text-left hover:bg-subtle"
              >
                <Avatar name={u.name} size={40} />
                <span className="flex-1">
                  <span className="block font-semibold">{u.name}</span>
                  <span className="block text-[13px] text-muted">{u.hall}</span>
                </span>
                <ChevronRight size={18} className="text-muted" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
