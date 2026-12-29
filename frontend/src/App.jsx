import { Suspense, lazy } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { useAuth } from './store/auth'
import { useT } from './i18n'
import Shell from './components/Shell'
import { Empty, FullSpinner, Page, Toaster } from './components/ui'
import Home from './pages/Home'
import Properties from './pages/Properties'
const PropertyDetails = lazy(() => import('./pages/PropertyDetails'))
const MapPage = lazy(() => import('./pages/MapPage'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Login = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Login })))
const Register = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Register })))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const PropertyForm = lazy(() => import('./pages/PropertyForm'))
const Admin = lazy(() => import('./pages/Admin'))

function RequireAuth({ children }) {
  const { user, ready } = useAuth()
  const loc = useLocation()
  if (!ready) return <FullSpinner />
  return user ? children : <Navigate to="/login" replace state={{ from: loc.pathname }} />
}
function RequireAdmin({ children }) {
  const { user, ready } = useAuth()
  const loc = useLocation()
  if (!ready) return <FullSpinner />
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return user.role === 'ADMIN' ? children : <Navigate to="/" replace />
}
function NotFound() {
  const t = useT()
  return (
    <Page className="container-x py-24">
      <Empty title={t('nf.t')} sub={t('nf.d')}>
        <Link to="/" className="btn-dark btn-nav">
          {t('nav.home')}
        </Link>
      </Empty>
    </Page>
  )
}
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<FullSpinner />}>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route element={<Shell />}>
            <Route index element={<Home />} />
            <Route path="properties" element={<Properties />} />
            <Route path="properties/:id" element={<PropertyDetails />} />
            <Route path="map" element={<MapPage />} />
            <Route path="privacy" element={<Privacy />} />
            <Route
              path="dashboard/properties/new"
              element={
                <RequireAuth>
                  <PropertyForm />
                </RequireAuth>
              }
            />
            <Route
              path="dashboard/properties/:id/edit"
              element={
                <RequireAuth>
                  <PropertyForm />
                </RequireAuth>
              }
            />
            <Route
              path="dashboard/*"
              element={
                <RequireAuth>
                  <Dashboard />
                </RequireAuth>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route
            path="admin/*"
            element={
              <RequireAdmin>
                <Admin />
              </RequireAdmin>
            }
          />
        </Routes>
      </Suspense>
      <Toaster />
    </MotionConfig>
  )
}
