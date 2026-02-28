import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiLogOut, FiMenu, FiX } from 'react-icons/fi';
import { useState } from 'react';
import NotificationBell from './NotificationBell';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const dashboardLink = user ? `/${user.role}` : '/login';

    return (
        <nav className="navbar">
            <div className="navbar-container">
                <Link to={dashboardLink} className="navbar-brand">
                    <span className="brand-icon">🍽️</span>
                    <span className="brand-text">SmartServe</span>
                </Link>

                <button className="mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)}>
                    {mobileOpen ? <FiX /> : <FiMenu />}
                </button>

                <div className={`navbar-links ${mobileOpen ? 'open' : ''}`}>
                    {user && (
                        <>
                            <Link to={dashboardLink} className="nav-link" onClick={() => setMobileOpen(false)}>
                                Dashboard
                            </Link>
                            {user.role === 'kitchen' && (
                                <>
                                    <Link to="/kitchen/food-log" className="nav-link" onClick={() => setMobileOpen(false)}>Daily Log</Link>
                                    <Link to="/kitchen/surplus" className="nav-link" onClick={() => setMobileOpen(false)}>Surplus History</Link>
                                    <Link to="/kitchen/analytics" className="nav-link" onClick={() => setMobileOpen(false)}>Analytics</Link>
                                </>
                            )}
                            {user.role === 'ngo' && (
                                <>
                                    <Link to="/ngo/nearby" className="nav-link" onClick={() => setMobileOpen(false)}>Nearby Food</Link>
                                    <Link to="/ngo/pickups" className="nav-link" onClick={() => setMobileOpen(false)}>My Pickups</Link>
                                </>
                            )}
                            {user.role === 'admin' && (
                                <>
                                    <Link to="/admin/users" className="nav-link" onClick={() => setMobileOpen(false)}>Users</Link>
                                    <Link to="/admin/surplus" className="nav-link" onClick={() => setMobileOpen(false)}>Surplus</Link>
                                </>
                            )}
                            {user.role === 'government' && (
                                <>
                                    <Link to="/government/esg" className="nav-link" onClick={() => setMobileOpen(false)}>ESG Dashboard</Link>
                                    <Link to="/government/reports" className="nav-link" onClick={() => setMobileOpen(false)}>Reports</Link>
                                </>
                            )}
                            <div className="nav-user">
                                <NotificationBell />
                                <span className="nav-user-name">{user.name}</span>
                                <span className="nav-user-role">{user.role}</span>
                                <button className="btn-logout" onClick={handleLogout} title="Logout">
                                    <FiLogOut />
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
