import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, roles }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="spinner"></div>
                <p>Loading...</p>
            </div>
        );
    }

    // Not authenticated - redirect to login
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // Role-based access control
    if (roles && roles.length > 0) {
        if (!roles.includes(user.role)) {
            // User doesn't have required role - redirect to their dashboard
            console.warn(`Access denied: User role '${user.role}' not in allowed roles [${roles.join(', ')}]`);
            return <Navigate to={`/${user.role}`} replace />;
        }
    }

    // User is authenticated and has required role
    return children;
}
