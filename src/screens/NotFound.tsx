import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-subtle">
        <Compass size={26} aria-hidden />
      </div>
      <h1 className="text-xl font-bold">This page doesn't exist</h1>
      <Link to="/" className="font-semibold underline underline-offset-4">
        Back to search
      </Link>
    </div>
  )
}
