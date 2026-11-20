import type { ReactElement } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppFrame from './components/layout/AppFrame'
import { useApp } from './state/AppState'
import Welcome from './screens/Welcome'
import Home from './screens/Home'
import PostTrip from './screens/PostTrip'
import Matches from './screens/Matches'
import MyTrips from './screens/MyTrips'
import Settings from './screens/Settings'
import Styleguide from './screens/Styleguide'
import NotFound from './screens/NotFound'

/** Everything except Welcome needs someone signed in (a real user or a demo persona). */
function RequireUser({ children }: { children: ReactElement }) {
  const { status, user } = useApp()
  if (status !== 'ready') return null
  return user ? children : <Navigate to="/welcome" replace />
}

export default function App() {
  return (
    <AppFrame>
      <Routes>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/" element={<RequireUser><Home /></RequireUser>} />
        <Route path="/post" element={<RequireUser><PostTrip /></RequireUser>} />
        <Route path="/matches" element={<RequireUser><Matches /></RequireUser>} />
        <Route path="/trips" element={<RequireUser><MyTrips /></RequireUser>} />
        <Route path="/settings" element={<RequireUser><Settings /></RequireUser>} />
        <Route path="/styleguide" element={<Styleguide />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppFrame>
  )
}
