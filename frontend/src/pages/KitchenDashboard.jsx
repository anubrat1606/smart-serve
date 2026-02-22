import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { FiClipboard, FiPackage, FiBarChart2, FiTrendingDown, FiDollarSign } from 'react-icons/fi';
import LiveOrdersTable from '../components/LiveOrdersTable';

export default function KitchenDashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [recentSurplus, setRecentSurplus] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.get('/kitchen/analytics?days=30'),
            api.get('/kitchen/surplus'),
        ]).then(([analyticsRes, surplusRes]) => {
            setStats(analyticsRes.data.data);
            setRecentSurplus(surplusRes.data.data.slice(0, 5));
        }).catch(console.error).finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

    const overview = stats?.overview || {};

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h1>Kitchen Dashboard</h1>
                    <p className="subtitle">Welcome, {user?.organization || user?.name}</p>
                </div>
                <div className="dashboard-actions">
                    <Link to="/kitchen/food-log" className="btn-primary"><FiClipboard /> Daily Log</Link>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card stat-card-blue">
                    <div className="stat-icon"><FiClipboard /></div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.totalLogs || 0}</span>
                        <span className="stat-label">Food Logs (30d)</span>
                    </div>
                </div>
                <div className="stat-card stat-card-orange">
                    <div className="stat-icon"><FiTrendingDown /></div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.avgWaste || 0}%</span>
                        <span className="stat-label">Avg Waste</span>
                    </div>
                </div>
                <div className="stat-card stat-card-red">
                    <div className="stat-icon"><FiDollarSign /></div>
                    <div className="stat-info">
                        <span className="stat-value">₹{overview.totalCostLoss || 0}</span>
                        <span className="stat-label">Cost Loss (30d)</span>
                    </div>
                </div>
                <div className="stat-card stat-card-green">
                    <div className="stat-icon"><FiPackage /></div>
                    <div className="stat-info">
                        <span className="stat-value">{recentSurplus.length}</span>
                        <span className="stat-label">Active Surplus</span>
                    </div>
                </div>
            </div>

            {/* Smart Suggestions */}
            {stats?.suggestions?.suggestions?.length > 0 && (
                <div className="card">
                    <h2 className="card-title">💡 Smart Suggestions</h2>
                    <p className="card-subtitle">{stats.suggestions.summary}</p>
                    <div className="suggestions-list">
                        {stats.suggestions.suggestions.slice(0, 3).map((s, i) => (
                            <div key={i} className={`suggestion-item priority-${s.priority}`}>
                                <div className="suggestion-header">
                                    <strong>{s.itemName}</strong>
                                    <span className={`badge badge-${s.priority}`}>{s.priority}</span>
                                </div>
                                <p>Waste: {s.wastePercent}% · Avg cooked: {s.currentAvgCooked} {s.unit} · Suggested: {s.suggestedQuantity} {s.unit}</p>
                                <p className="suggestion-saving">{s.potentialSavings}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Recent Surplus */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">📦 Recent Surplus Listings</h2>
                    <Link to="/kitchen/surplus" className="btn-link">View All →</Link>
                </div>
                {recentSurplus.length === 0 ? (
                    <p className="empty-state">No surplus listings yet. <Link to="/kitchen/surplus">List surplus food</Link></p>
                ) : (
                    <div className="surplus-cards">
                        {recentSurplus.map(s => (
                            <div key={s._id} className="surplus-card">
                                <div className="surplus-card-header">
                                    <span className={`safety-badge safety-${s.safetyStatus}`}>{s.classificationDetails?.label || s.safetyStatus}</span>
                                    <span className={`status-badge status-${s.status}`}>{s.status.replace(/_/g, ' ')}</span>
                                </div>
                                <div className="surplus-card-body">
                                    <p><strong>{s.foodItems?.map(i => i.name).join(', ')}</strong></p>
                                    <p>{s.totalQuantity} kg total · {new Date(s.createdAt).toLocaleDateString()}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Quick Analytics Link */}
            <div className="card card-gradient">
                <Link to="/kitchen/analytics" className="card-link">
                    <FiBarChart2 size={32} />
                    <div>
                        <h3>View Full Analytics</h3>
                        <p>See waste trends, cost analysis, and AI-powered recommendations</p>
                    </div>
                </Link>
            </div>

            {/* Live Tracking Table */}
            <LiveOrdersTable role="kitchen" />
        </div>
    );
}
