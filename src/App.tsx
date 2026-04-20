import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import { AuthProvider } from "@/services/auth"
import { AppLayout } from "@/components/layout/AppLayout"
import { RequireAuth, RequireManager } from "@/components/layout/RequireAuth"
import { LoginPage } from "@/pages/LoginPage"
import { SignupPage } from "@/pages/SignupPage"
import { ContactsListPage } from "@/pages/ContactsListPage"
import { ContactNewPage } from "@/pages/ContactNewPage"
import { ContactDetailPage } from "@/pages/ContactDetailPage"
import { ContactEditPage } from "@/pages/ContactEditPage"
import { DealsListPage } from "@/pages/DealsListPage"
import { DealNewPage } from "@/pages/DealNewPage"
import { DealDetailPage } from "@/pages/DealDetailPage"
import { DealEditPage } from "@/pages/DealEditPage"
import { DashboardPage } from "@/pages/DashboardPage"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route index element={<Navigate to="/contacts" replace />} />
                <Route path="contacts" element={<ContactsListPage />} />
                <Route path="contacts/new" element={<ContactNewPage />} />
                <Route path="contacts/:id" element={<ContactDetailPage />} />
                <Route path="contacts/:id/edit" element={<ContactEditPage />} />
                <Route path="deals" element={<DealsListPage />} />
                <Route path="deals/new" element={<DealNewPage />} />
                <Route path="deals/:id" element={<DealDetailPage />} />
                <Route path="deals/:id/edit" element={<DealEditPage />} />
                <Route element={<RequireManager />}>
                  <Route path="dashboard" element={<DashboardPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/contacts" replace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
