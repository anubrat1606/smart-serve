import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiUsers, FiPackage, FiTruck, FiBarChart2, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#6b7280'];

export default function AdminDashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [impact, setImpact] = useState(null);
    const [users, setUsers] = useState([]);
    const [tab, setTab] = useState('overview');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.get('/admin/stats'),
            api.get('/analytics/impact'),
            api.get('/admin/users?limit=50'),
        ]).then(([statsRes, impactRes, usersRes]) => {
            setStats(statsRes.data.data);
            setImpact(impactRes.data.data);
            setUsers(usersRes.data.data);
        }).catch(console.error).finally(() => setLoading(false));
    }, []);

    const toggleApproval = async (userId, isApproved) => {
        try {
            await api.patch(`/admin/users/${userId}/approve`, { isApproved: !isApproved });
            toast.success(`User ${!isApproved ? 'approved' : 'disabled'}`);
            setUsers(users.map(u => u._id === userId ? { ...u, isApproved: !isApproved } : u));
        } catch (err) {
            toast.error('Failed to update');
        }
    };

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

    const surplusByStatus = (stats?.surplusByStatus || []).map(s => ({ name: s._id || 'unknown', value: s.count }));
    const surplusBySafety = (stats?.surplusBySafety || []).map(s => ({ name: s._id || 'unknown', value: s.count }));

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h1>Admin Dashboard</h1>
                    <p className="subtitle">Platform Overview — SmartServe</p>
                </div>
                <div className="tab-selector">
                    {['overview', 'users', 'impact'].map(t => (
                        <button key={t} className={`btn-chip ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                            {t.charAt(0).toUpperCase() + t.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {tab === 'overview' && (
                <>
                    <div className="stats-grid">
                        <div className="stat-card stat-card-blue">
                            <div className="stat-icon"><FiUsers /></div>
                            <div className="stat-info">
                                <span className="stat-value">{stats?.users?.total || 0}</span>
                                <span className="stat-label">Total Users</span>
                            </div>
                        </div>
                        <div className="stat-card stat-card-green">
                            <div className="stat-icon">👨‍🍳</div>
                            <div className="stat-info">
                                <span className="stat-value">{stats?.users?.kitchens || 0}</span>
                                <span className="stat-label">Kitchens</span>
                            </div>
                        </div>
                        <div className="stat-card stat-card-orange">
                            <div className="stat-icon">🤝</div>
                            <div className="stat-info">
                                <span className="stat-value">{stats?.users?.ngos || 0}</span>
                                <span className="stat-label">NGOs</span>
                            </div>
                        </div>
                        <div className="stat-card stat-card-purple">
                            <div className="stat-icon"><FiPackage /></div>
                            <div className="stat-info">
                                <span className="stat-value">{stats?.surplus || 0}</span>
                                <span className="stat-label">Surplus Listings</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid-2">
                        {surplusByStatus.length > 0 && (
                            <div className="card">
                                <h2 className="card-title">📊 Surplus by Status</h2>
                                <ResponsiveContainer width="100%" height={250}>
                                    <PieChart>
                                        <Pie data={surplusByStatus} cx="50%" cy="50%" outerRadius={80} label dataKey="value">
                                            {surplusByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                        {surplusBySafety.length > 0 && (
                            <div className="card">
                                <h2 className="card-title">🔒 Surplus by Safety</h2>
                                <ResponsiveContainer width="100%" height={250}>
                                    <BarChart data={surplusBySafety}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="name" stroke="#94a3b8" />
                                        <YAxis stroke="#94a3b8" />
                                        <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#0f172a' }} />
                                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>
                </>
            )}

            {tab === 'users' && (
                <div className="card">
                    <h2 className="card-title"><FiUsers /> User Management</h2>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Organization</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(u => (
                                    <tr key={u._id}>
                                        <td>{u.name}</td>
                                        <td>{u.email}</td>
                                        <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                                        <td>{u.organization}</td>
                                        <td>{u.isApproved ? <span className="text-green">Active</span> : <span className="text-red">Disabled</span>}</td>
                                        <td>
                                            <button className={`btn-sm ${u.isApproved ? 'btn-danger' : 'btn-primary'}`} onClick={() => toggleApproval(u._id, u.isApproved)}>
                                                {u.isApproved ? <><FiXCircle /> Disable</> : <><FiCheckCircle /> Approve</>}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'impact' && (
                <>
                    <div className="stats-grid">
                        <div className="stat-card stat-card-green">
                            <div className="stat-icon">🍽️</div>
                            <div className="stat-info">
                                <span className="stat-value">{impact?.estimatedMeals || 0}</span>
                                <span className="stat-label">Meals Provided</span>
                            </div>
                        </div>
                        <div className="stat-card stat-card-blue">
                            <div className="stat-icon">📦</div>
                            <div className="stat-info">
                                <span className="stat-value">{impact?.totalKgSaved || 0} kg</span>
                                <span className="stat-label">Food Saved</span>
                            </div>
                        </div>
                        <div className="stat-card stat-card-orange">
                            <div className="stat-icon"><FiTruck /></div>
                            <div className="stat-info">
                                <span className="stat-value">{impact?.totalDelivered || 0}</span>
                                <span className="stat-label">Deliveries Completed</span>
                            </div>
                        </div>
                        <div className="stat-card stat-card-green">
                            <div className="stat-icon">🌱</div>
                            <div className="stat-info">
                                <span className="stat-value">{impact?.co2SavedKg || 0} kg</span>
                                <span className="stat-label">CO₂ Saved</span>
                            </div>
                        </div>
                    </div>

                    {impact?.monthlyTrend?.length > 0 && (
                        <div className="card">
                            <h2 className="card-title"><FiBarChart2 /> Monthly Delivery Trend</h2>
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={impact.monthlyTrend.map(m => ({ month: m._id, deliveries: m.count }))}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="month" stroke="#94a3b8" />
                                    <YAxis stroke="#94a3b8" />
                                    <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#0f172a' }} />
                                    <Bar dataKey="deliveries" fill="#22c55e" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
