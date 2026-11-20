import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import ScreenPlaceholder from '../components/ui/ScreenPlaceholder'

export default function Home() {
  return (
    <ScreenPlaceholder title="Where to?" Icon={MapPin} phase={4}>
      <Link to="/styleguide" className="text-[15px] font-semibold underline underline-offset-4">
        View design tokens
      </Link>
    </ScreenPlaceholder>
  )
}
