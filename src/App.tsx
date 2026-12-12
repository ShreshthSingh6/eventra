import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { ToastProvider } from './components/ui'
import { useOrganiser } from './lib/store'
import Certificate from './pages/Certificate'
import EventDetail from './pages/EventDetail'
import Explore from './pages/Explore'
import MyTickets from './pages/MyTickets'
import TicketView from './pages/TicketView'
import Dashboard from './pages/org/Dashboard'
import EventForm from './pages/org/EventForm'
import OrgLogin from './pages/org/Login'
import ManageEvent from './pages/org/ManageEvent'

const CheckIn = lazy(() => import('./pages/org/CheckIn'))

function OrganiserGuard() {
  const org = useOrganiser()
  return org ? <Outlet /> : <OrgLogin />
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <ScrollTop />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Explore />} />
            <Route path="event/:id" element={<EventDetail />} />
            <Route path="tickets" element={<MyTickets />} />
            <Route path="ticket/:code" element={<TicketView />} />
            <Route path="certificate/:code" element={<Certificate />} />
            <Route path="organiser" element={<OrganiserGuard />}>
              <Route index element={<Dashboard />} />
              <Route path="new" element={<EventForm />} />
              <Route path="edit/:id" element={<EventForm key="edit" />} />
              <Route path="event/:id" element={<ManageEvent />} />
              <Route path="checkin" element={<Suspense fallback={<div className="p-10 text-center text-slate-400">Loading scanner…</div>}><CheckIn /></Suspense>} />
            </Route>
            <Route path="*" element={<Explore />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  )
}
