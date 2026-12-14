import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function ProtectedRoute() {
  const { user } = useAuth()
  const location = useLocation()
  return user ? <Outlet key={user.id} /> :
    <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />
}
