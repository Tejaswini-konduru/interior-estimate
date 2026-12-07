import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { requestPersistentStorage } from './db'
import Home from './pages/Home'
import OpenExisting from './pages/OpenExisting'
import { EditDetails, NewEstimate } from './pages/Details'
import Setup from './pages/Setup'
import Rooms from './pages/Rooms'
import RoomUnits from './pages/RoomUnits'
import EstimateRouter from './pages/EstimateRouter'
import AddOns from './pages/AddOns'
import Summary from './pages/Summary'
import PdfPreview from './pages/PdfPreview'
import ScopeEditor from './pages/ScopeEditor'
import StandardScope from './pages/StandardScope'
import ContactDetails from './pages/ContactDetails'
import BusinessProfile from './pages/BusinessProfile'
import Settings from './pages/Settings'
import Guide from './pages/Guide'
import DefaultAddOns from './pages/DefaultAddOns'
import { ProfileGate } from './components/ProfileGate'
import Projects from './finance/Projects'
import ProjectDetail from './finance/ProjectDetail'
import Payables from './finance/Payables'
import Reports from './finance/Reports'

// HashRouter keeps routes working on any static host and when launched from the iPhone Home Screen.
export default function App() {
  useEffect(() => {
    requestPersistentStorage()
  }, [])

  return (
    <ProfileGate>
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/open" element={<OpenExisting />} />
        <Route path="/new" element={<NewEstimate />} />
        <Route path="/estimate/:id" element={<EstimateRouter />} />
        <Route path="/estimate/:id/details" element={<EditDetails />} />
        <Route path="/estimate/:id/setup" element={<Setup />} />
        <Route path="/estimate/:id/rooms" element={<Rooms />} />
        <Route path="/estimate/:id/room/:roomId" element={<RoomUnits />} />
        <Route path="/estimate/:id/addons" element={<AddOns />} />
        <Route path="/estimate/:id/summary" element={<Summary />} />
        <Route path="/estimate/:id/preview" element={<PdfPreview />} />
        <Route path="/estimate/:id/scope" element={<ScopeEditor />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="/settings/scope" element={<StandardScope />} />
        <Route path="/settings/contact" element={<ContactDetails />} />
        <Route path="/settings/profile" element={<BusinessProfile />} />
        <Route path="/settings/addons" element={<DefaultAddOns />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/payables" element={<Payables />} />
        <Route path="/projects/reports" element={<Reports />} />
        <Route path="/project/:id" element={<ProjectDetail />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
    </ProfileGate>
  )
}
