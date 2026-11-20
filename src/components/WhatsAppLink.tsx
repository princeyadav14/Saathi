import { MessageCircle } from 'lucide-react'
import type { User } from '../data/types'

/** Only render this once a request has been accepted: it is the contact reveal. */
export default function WhatsAppLink({ user }: { user: User }) {
  const digits = user.whatsapp.replace(/\D/g, '')
  return (
    <a
      href={`https://wa.me/${digits}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-match-soft px-3 text-[15px] font-semibold text-match-ink hover:underline"
    >
      <MessageCircle size={18} aria-hidden />
      <span>
        WhatsApp {user.name.split(' ')[0]} <span className="tabular font-medium">{user.whatsapp}</span>
      </span>
    </a>
  )
}
