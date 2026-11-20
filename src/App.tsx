import { Route, Routes } from 'react-router-dom'
import AppFrame from './components/layout/AppFrame'
import Welcome from './screens/Welcome'
import Home from './screens/Home'
import PostTrip from './screens/PostTrip'
import Matches from './screens/Matches'
import MyTrips from './screens/MyTrips'
import Settings from './screens/Settings'
import Styleguide from './screens/Styleguide'
import NotFound from './screens/NotFound'

export default function App() {
  return (
    <AppFrame>
      <Routes>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/" element={<Home />} />
        <Route path="/post" element={<PostTrip />} />
        <Route path="/matches" element={<Matches />} />
        <Route path="/trips" element={<MyTrips />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/styleguide" element={<Styleguide />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppFrame>
  )
}
