import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import Navbar from './components/layout/Navbar.jsx'
import Footer from './components/layout/Footer.jsx'
import Home from './pages/Home.jsx'
import Etablissements from './pages/Etablissements.jsx'
import EtablissementDetail from './pages/EtablissementDetail.jsx'
import AuthPages from './pages/auth/AuthPages.jsx'
import Dashboard from './pages/dashboard/Dashboard.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="page-loader"><div className="spinner" /></div>
  if (!user) return <Navigate to="/connexion" replace />
  return children
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="page-loader"><div className="spinner" /></div>
  if (!user) return <Navigate to="/connexion" replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/etablissements" element={<Etablissements />} />
          <Route path="/etablissements/:id" element={<EtablissementDetail />} />
          <Route path="/connexion" element={<AuthPages mode="connexion" />} />
          <Route path="/inscription" element={<AuthPages mode="inscription" />} />
          <Route path="/dashboard/*" element={
            <ProtectedRoute><Dashboard /></ProtectedRoute>
          } />
          <Route path="/admin/*" element={
            <AdminRoute><AdminDashboard /></AdminRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
