import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import KitchenDashboard from './pages/KitchenDashboard';
import FoodLogForm from './pages/FoodLogForm';
import SurplusPage from './pages/SurplusPage';
import KitchenAnalytics from './pages/KitchenAnalytics';
import NgoDashboard from './pages/NgoDashboard';
import NgoNearbySurplus from './pages/NgoNearbySurplus';
import NgoPickups from './pages/NgoPickups';
import AdminDashboard from './pages/AdminDashboard';
import LandingPage from './pages/LandingPage';
import MapView from './pages/MapView';
import GovernmentDashboard from './pages/GovernmentDashboard';
import GovernmentReports from './pages/GovernmentReports';
import ESGDashboard from './pages/ESGDashboard';
import ESGReportGenerator from './pages/ESGReportGenerator';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="loading-screen"><div className="spinner"></div><p>Loading SmartServe...</p></div>;
  }

  // Helper function to get default route for user role
  const getDefaultRoute = (role) => {
    const roleRoutes = {
      kitchen: '/kitchen',
      ngo: '/ngo',
      government: '/government',
      admin: '/admin'
    };
    return roleRoutes[role] || '/';
  };

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={user ? <Navigate to={getDefaultRoute(user.role)} replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to={getDefaultRoute(user.role)} replace /> : <Register />} />

      {/* Protected routes with layout */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        {/* Kitchen routes */}
        <Route path="/kitchen" element={<ProtectedRoute roles={['kitchen']}><KitchenDashboard /></ProtectedRoute>} />
        <Route path="/kitchen/food-log" element={<ProtectedRoute roles={['kitchen']}><FoodLogForm /></ProtectedRoute>} />
        <Route path="/kitchen/surplus" element={<ProtectedRoute roles={['kitchen']}><SurplusPage /></ProtectedRoute>} />
        <Route path="/kitchen/analytics" element={<ProtectedRoute roles={['kitchen']}><KitchenAnalytics /></ProtectedRoute>} />

        {/* NGO routes */}
        <Route path="/ngo" element={<ProtectedRoute roles={['ngo']}><NgoDashboard /></ProtectedRoute>} />
        <Route path="/ngo/nearby" element={<ProtectedRoute roles={['ngo']}><NgoNearbySurplus /></ProtectedRoute>} />
        <Route path="/ngo/pickups" element={<ProtectedRoute roles={['ngo']}><NgoPickups /></ProtectedRoute>} />

        {/* Admin routes */}
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/surplus" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />

        {/* Government routes */}
        <Route path="/government" element={<ProtectedRoute roles={['government', 'admin']}><GovernmentDashboard /></ProtectedRoute>} />
        <Route path="/government/esg" element={<ProtectedRoute roles={['government', 'admin']}><ESGDashboard /></ProtectedRoute>} />
        <Route path="/government/reports" element={<ProtectedRoute roles={['government', 'admin']}><ESGReportGenerator /></ProtectedRoute>} />
        <Route path="/government/reports-old" element={<ProtectedRoute roles={['government', 'admin']}><GovernmentReports /></ProtectedRoute>} />

        {/* Shared routes */}
        <Route path="/map" element={<MapView />} />
      </Route>

      {/* Default redirect */}
      <Route path="/" element={user ? <Navigate to={getDefaultRoute(user.role)} replace /> : <LandingPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              fontSize: '0.9rem',
            },
            success: { iconTheme: { primary: '#16a34a', secondary: '#fff' } },
            error: { iconTheme: { primary: '#dc2626', secondary: '#fff' } },
          }}
        />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
