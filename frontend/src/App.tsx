import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import CompanyProfile from './pages/CompanyProfile'
import ESGDataInput from './pages/ESGDataInput'
import CarbonTracking from './pages/CarbonTracking'
import Scorecard from './pages/Scorecard'
import InvestorPortal from './pages/InvestorPortal'
import CompanyComparison from './pages/CompanyComparison'
import AdminPanel from './pages/AdminPanel'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            
            {/* Protected Routes */}
            <Route path="dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="company" element={
              <ProtectedRoute allowedRoles={['company_admin']}>
                <CompanyProfile />
              </ProtectedRoute>
            } />
            <Route path="esg-data" element={
              <ProtectedRoute allowedRoles={['company_admin']}>
                <ESGDataInput />
              </ProtectedRoute>
            } />
            <Route path="carbon" element={
              <ProtectedRoute allowedRoles={['company_admin']}>
                <CarbonTracking />
              </ProtectedRoute>
            } />
            <Route path="scorecard/:companyId?" element={
              <ProtectedRoute>
                <Scorecard />
              </ProtectedRoute>
            } />
            <Route path="investor" element={
              <ProtectedRoute allowedRoles={['investor']}>
                <InvestorPortal />
              </ProtectedRoute>
            } />
            <Route path="compare" element={
              <ProtectedRoute allowedRoles={['investor']}>
                <CompanyComparison />
              </ProtectedRoute>
            } />
            <Route path="admin" element={
              <ProtectedRoute allowedRoles={['platform_admin']}>
                <AdminPanel />
              </ProtectedRoute>
            } />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App