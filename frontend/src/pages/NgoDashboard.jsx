import { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { FiPackage, FiTruck, FiCheckCircle, FiMapPin, FiClock } from 'react-icons/fi';
import LiveOrdersTable from '../components/LiveOrdersTable';

export default function NgoDashboard() {
    const { user } = useAuth();
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadDashboard(); }, []);

    const loadDashboard = () => {
        api.get('/ngo/dashboard')
            .then(res => setDashboard(res.data.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const updateStatus = async (pickupId, status) => {
        try {
            await api.patch(`/ngo/pickup/${pickupId}/status`, { status });
            toast.success(`Status updated to ${status.replace(/_/g, ' ')}`);
            loadDashboard();
        } catch (err) {
            toast.error('Failed to update status');
        }
    };

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

    const { activePickups, recentDeliveries, impact } = dashboard || {};

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h1>NGO Dashboard</h1>
                    <p className="subtitle">Welcome, {user?.organization || user?.name}</p>
                </div>
            </div>

            {/* Impact Stats */}
            <div className="stats-grid">
                <div className="stat-card stat-card-green">
                    <div className="stat-icon"><FiCheckCircle /></div>
                    <div className="stat-info">
                        <span className="stat-value">{impact?.totalDelivered || 0}</span>
                        <span className="stat-label">Total Deliveries</span>
                    </div>
                </div>
                <div className="stat-card stat-card-blue">
                    <div className="stat-icon"><FiPackage /></div>
                    <div className="stat-info">
                        <span className="stat-value">{impact?.totalQuantityKg || 0} kg</span>
                        <span className="stat-label">Food Saved</span>
                    </div>
                </div>
                <div className="stat-card stat-card-orange">
                    <div className="stat-icon">🍽️</div>
                    <div className="stat-info">
                        <span className="stat-value">{impact?.estimatedMeals || 0}</span>
                        <span className="stat-label">Meals Provided</span>
                    </div>
                </div>
                <div className="stat-card stat-card-purple">
                    <div className="stat-icon"><FiTruck /></div>
                    <div className="stat-info">
                        <span className="stat-value">{activePickups?.length || 0}</span>
                        <span className="stat-label">Active Pickups</span>
                    </div>
                </div>
            </div>

            {/* Active Pickups */}
            <div className="card">
                <h2 className="card-title">🚚 Active Pickups</h2>
                {!activePickups?.length ? (
                    <p className="empty-state">No active pickups. Browse <a href="/ngo/nearby">nearby surplus</a> to get started!</p>
                ) : (
                    <div className="pickup-list">
                        {activePickups.map(p => (
                            <div key={p._id} className="pickup-card">
                                <div className="pickup-card-header">
                                    <span className={`status-badge status-${p.status}`}>{p.status.replace(/_/g, ' ')}</span>
                                    <span className="meta"><FiClock /> {new Date(p.createdAt).toLocaleString()}</span>
                                </div>
                                <div className="pickup-card-body">
                                    <p><strong>From:</strong> {p.kitchenId?.organization || p.kitchenId?.name}</p>
                                    <p><FiMapPin /> {p.kitchenId?.address?.street}, {p.kitchenId?.address?.city}</p>
                                    {p.surplusId && <p>Items: {p.surplusId.foodItems?.map(i => i.name).join(', ')} ({p.surplusId.totalQuantity} kg)</p>}
                                    {p.volunteerName && <p>Volunteer: {p.volunteerName} ({p.volunteerPhone})</p>}
                                </div>
                                <div className="pickup-card-actions">
                                    {p.status === 'accepted' && (
                                        <button className="btn-secondary btn-sm" onClick={() => updateStatus(p._id, 'on_the_way')}>🚗 On the Way</button>
                                    )}
                                    {p.status === 'on_the_way' && (
                                        <button className="btn-secondary btn-sm" onClick={() => updateStatus(p._id, 'collected')}>📦 Collected</button>
                                    )}
                                    {p.status === 'collected' && (
                                        <button className="btn-primary btn-sm" onClick={() => updateStatus(p._id, 'delivered')}>✅ Delivered</button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Recent Deliveries */}
            <div className="card">
                <h2 className="card-title">📋 Recent Deliveries</h2>
                {!recentDeliveries?.length ? (
                    <p className="empty-state">No deliveries completed yet.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Kitchen</th>
                                    <th>Items</th>
                                    <th>Quantity</th>
                                    <th>Delivered</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentDeliveries.map(d => (
                                    <tr key={d._id}>
                                        <td>{d.kitchenId?.organization || d.kitchenId?.name}</td>
                                        <td>{d.surplusId?.foodItems?.map(i => i.name).join(', ') || '-'}</td>
                                        <td>{d.surplusId?.totalQuantity || 0} kg</td>
                                        <td>{d.deliveredAt ? new Date(d.deliveredAt).toLocaleString() : '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Live Tracking Table */}
            <LiveOrdersTable role="ngo" />
        </div>
    );
}
