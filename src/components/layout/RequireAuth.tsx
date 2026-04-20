import { Navigate, Outlet, useLocation } from "react-router-dom"

import { useAuth, useIsManager } from "@/services/auth"

export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

export function RequireManager() {
  const isManager = useIsManager()
  if (!isManager) {
    return <Navigate to="/contacts" replace />
  }
  return <Outlet />
}
