import React, { Suspense, lazy } from 'react'
import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './components/ui/ToastProvider'
import ProtectedRoute from './components/auth/ProtectedRoute'
import Navbar from './components/dashboard/Navbar'
import Loading from './components/ui/Loading'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const Login = lazy(() => import('./pages/Login'))
const Datasets = lazy(() => import('./pages/Datasets'))
const DatasetDetail = lazy(() => import('./pages/DatasetDetail'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Prediction = lazy(() => import('./pages/Prediction'))
const Forecast = lazy(() => import('./pages/Forecast'))
const Simulation = lazy(() => import('./pages/Simulation'))
const Analytics = lazy(() => import('./pages/Analytics'))
const AlertsPage = lazy(() => import('./pages/AlertsPage'))
const RiskMap = lazy(() => import('./pages/RiskMap'))
const NotFound = lazy(() => import('./pages/NotFound'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 15_000,
    },
  },
})

const withSuspense = (element) => (
  <Suspense
    fallback={
      <div className="min-h-screen bg-[#141414] flex items-center justify-center">
        <Loading label="Loading sector..." />
      </div>
    }
  >
    {element}
  </Suspense>
)

function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <div className="pt-16">
        <Outlet />
      </div>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <Router>
            <Routes>
              <Route path="/" element={withSuspense(<LandingPage />)} />
              <Route path="/login" element={withSuspense(<Login />)} />
              <Route path="/datasets" element={withSuspense(<Datasets />)} />
              <Route path="/datasets/:id" element={withSuspense(<DatasetDetail />)} />

              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={withSuspense(<Dashboard />)} />
                <Route path="/prediction" element={withSuspense(<Prediction />)} />
                <Route path="/forecast" element={withSuspense(<Forecast />)} />
                <Route path="/simulation" element={withSuspense(<Simulation />)} />
                <Route path="/analytics" element={withSuspense(<Analytics />)} />
                <Route path="/alerts" element={withSuspense(<AlertsPage />)} />
                <Route path="/map" element={withSuspense(<RiskMap />)} />
                <Route path="*" element={withSuspense(<NotFound />)} />
              </Route>
            </Routes>
          </Router>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
