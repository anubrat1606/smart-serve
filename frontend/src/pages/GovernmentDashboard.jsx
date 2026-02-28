import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import { FiUsers, FiPackage, FiTruck, FiActivity, FiBarChart2, FiShield, FiCheckCircle, FiZap } from 'react-icons/fi';
import LiveOrdersTable from '../components/LiveOrdersTable';

const COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#6b7280', '#3b82f6', '#8b5cf6'];
const SAFETY_LABELS = { safe: 'Safe & Fresh', urgent: 'Urgent', unsafe: 'Unsafe', spoiled: 'Spoiled' };

export default function GovernmentDashboard() {
    const [data, setData] = useState(null);
    const [biogasStats, setBiogasStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.get('/government/dashboard'),
            api.get('/biogas/stats').catch(() => ({ data: { data: null } })),
        ]).then(([dashRes, biogasRes]) => {
            setData(dashRes.data.data);
            setBiogasStats(biogasRes.data.data);
        }).catch(console.error).finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;
    if (!data) return <div className="empty-state card"><p>Unable to load dashboard data.</p></div>;

    const { overview, impact, safetyDistribution, monthlyTrend, cityBreakdown, compliance } = data;

    const safetyPieData = (safetyDistribution || []).map(s => ({
        name: SAFETY_LABELS[s._id] || s._id,
        value: s.count,
    }));

    const trendData = (monthlyTrend || []).map(m => ({
        month: m._id,
        listings: m.count,
        totalKg: Math.round(m.totalKg * 10) / 10,
    }));

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h1>🏛️ Government Dashboard</h1>
                    <p className="subtitle">Platform-wide food redistribution oversight & compliance monitoring</p>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                    <Link to="/government/esg" className="btn-primary" style={{ background: '#16a34a' }}>
                        🌍 ESG Dashboard
                    </Link>
                    <Link to="/government/reports" className="btn-primary">
                        <FiBarChart2 /> Generate Reports
                    </Link>
                </div>
            </div>

            {/* Impact Cards */}
            <div className="stats-grid">
                <div className="stat-card stat-card-blue">
                    <div className="stat-icon"><FiUsers /></div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.totalKitchens}</span>
                        <span className="stat-label">Registered Kitchens</span>
                    </div>
                </div>
                <div className="stat-card stat-card-green">
                    <div className="stat-icon"><FiUsers /></div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.totalNGOs}</span>
                        <span className="stat-label">Active NGOs</span>
                    </div>
                </div>
                <div className="stat-card stat-card-purple">
                    <div className="stat-icon"><FiPackage /></div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.totalSurplus}</span>
                        <span className="stat-label">Total Surplus Listed</span>
                    </div>
                </div>
                <div className="stat-card stat-card-orange">
                    <div className="stat-icon"><FiTruck /></div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.totalDelivered}</span>
                        <span className="stat-label">Deliveries Completed</span>
                    </div>
                </div>
            </div>

            {/* Impact Metrics */}
            <div className="stats-grid">
                <div className="stat-card" style={{ background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5)', border: '1px solid #86efac' }}>
                    <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>🌱</div>
                    <div className="stat-info">
                        <span className="stat-value">{impact.co2Saved} kg</span>
                        <span className="stat-label">CO₂ Saved</span>
                    </div>
                </div>
                <div className="stat-card" style={{ background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5)', border: '1px solid #86efac' }}>
                    <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>🍽️</div>
                    <div className="stat-info">
                        <span className="stat-value">{impact.estimatedMeals}</span>
                        <span className="stat-label">Meals Served</span>
                    </div>
                </div>
                <div className="stat-card" style={{ background: 'linear-gradient(135deg, #eff6ff, #dbeafe)', border: '1px solid #93c5fd' }}>
                    <div className="stat-icon" style={{ background: '#dbeafe', color: '#3b82f6' }}>📦</div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.deliveredKg} kg</span>
                        <span className="stat-label">Food Redistributed</span>
                    </div>
                </div>
                <div className="stat-card" style={{ background: 'linear-gradient(135deg, #eff6ff, #dbeafe)', border: '1px solid #93c5fd' }}>
                    <div className="stat-icon" style={{ background: '#dbeafe', color: '#3b82f6' }}><FiCheckCircle /></div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.conversionRate}%</span>
                        <span className="stat-label">Delivery Rate</span>
                    </div>
                </div>
            </div>

            {/* Compliance Card */}
            <div className="card">
                <h2 className="card-title"><FiShield style={{ verticalAlign: 'middle' }} /> Kitchen Compliance</h2>
                <p className="card-subtitle">Percentage of registered kitchens actively logging food in the last 30 days</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <div style={{ width: 120, height: 120, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `conic-gradient(${compliance.complianceRate >= 70 ? '#16a34a' : compliance.complianceRate >= 40 ? '#f59e0b' : '#ef4444'} ${compliance.complianceRate * 3.6}deg, #e2e8f0 0)`, position: 'relative' }}>
                        <div style={{ width: 90, height: 90, borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                            <span style={{ fontSize: '1.3rem', fontWeight: 800 }}>{compliance.complianceRate}%</span>
                        </div>
                    </div>
                    <div>
                        <p style={{ fontSize: '0.9rem', color: '#1e293b' }}><strong>{compliance.activeKitchens}</strong> of <strong>{compliance.totalKitchens}</strong> kitchens are actively logging food</p>
                        <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4 }}>
                            {compliance.complianceRate >= 70 ? '✅ Good compliance rate' : compliance.complianceRate >= 40 ? '⚠️ Moderate — some kitchens inactive' : '🔴 Low compliance — outreach needed'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Monthly Trend */}
            {trendData.length > 0 && (
                <div className="card">
                    <h2 className="card-title">📈 Monthly Surplus Trend</h2>
                    <p className="card-subtitle">Food redistribution volume over time</p>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={trendData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#0f172a' }} />
                            <Line type="monotone" dataKey="listings" stroke="#3b82f6" strokeWidth={2} name="Listings" dot={{ r: 4 }} />
                            <Line type="monotone" dataKey="totalKg" stroke="#16a34a" strokeWidth={2} name="Total kg" dot={{ r: 4 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            )}

            <div className="grid-2">
                {/* Safety Distribution */}
                {safetyPieData.length > 0 && (
                    <div className="card">
                        <h2 className="card-title">🔒 Safety Classification</h2>
                        <ResponsiveContainer width="100%" height={250}>
                            <PieChart>
                                <Pie data={safetyPieData} cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`} dataKey="value">
                                    {safetyPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                )}

                {/* City Breakdown */}
                {cityBreakdown && cityBreakdown.length > 0 && (
                    <div className="card">
                        <h2 className="card-title">🗺️ City-wise Kitchen Distribution</h2>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead><tr><th>City</th><th>Kitchens</th></tr></thead>
                                <tbody>
                                    {cityBreakdown.map((c, i) => (
                                        <tr key={i}><td><strong>{c._id}</strong></td><td>{c.count}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Biogas Integration Stats */}
            {biogasStats && (
                <div className="card" style={{ borderLeft: '4px solid #d97706' }}>
                    <h2 className="card-title"><FiZap style={{ verticalAlign: 'middle', color: '#d97706' }} /> Biogas Plant Integration</h2>
                    <p className="card-subtitle">Stale & unsafe food redirected to biogas plants for sustainable energy</p>
                    <div className="stats-grid" style={{ marginTop: 16 }}>
                        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #fffbeb, #fef3c7)', border: '1px solid #fcd34d' }}>
                            <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>⚡</div>
                            <div className="stat-info">
                                <span className="stat-value">{biogasStats.overview?.activePlants || 0}</span>
                                <span className="stat-label">Active Plants</span>
                            </div>
                        </div>
                        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #fffbeb, #fef3c7)', border: '1px solid #fcd34d' }}>
                            <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>♻️</div>
                            <div className="stat-info">
                                <span className="stat-value">{biogasStats.processing?.totalRedirectedKg || 0} kg</span>
                                <span className="stat-label">Food Waste Redirected</span>
                            </div>
                        </div>
                        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #fffbeb, #fef3c7)', border: '1px solid #fcd34d' }}>
                            <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>🔥</div>
                            <div className="stat-info">
                                <span className="stat-value">{biogasStats.processing?.totalBiogasProducedLiters || 0} L</span>
                                <span className="stat-label">Biogas Produced</span>
                            </div>
                        </div>
                        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5)', border: '1px solid #86efac' }}>
                            <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>🌱</div>
                            <div className="stat-info">
                                <span className="stat-value">{biogasStats.environmentalImpact?.co2OffsetKg || 0} kg</span>
                                <span className="stat-label">CO₂ Offset (Biogas)</span>
                            </div>
                        </div>
                    </div>
                    {biogasStats.plants && biogasStats.plants.length > 0 && (
                        <div style={{ marginTop: 16 }}>
                            <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>Registered Biogas Plants</h4>
                            <div className="table-responsive">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Plant Name</th>
                                            <th>City</th>
                                            <th>Capacity (kg/day)</th>
                                            <th>Processed (kg)</th>
                                            <th>Biogas (L)</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {biogasStats.plants.map(p => (
                                            <tr key={p._id}>
                                                <td><strong>{p.name}</strong></td>
                                                <td>{p.city || '—'}</td>
                                                <td>{p.capacityKgPerDay}</td>
                                                <td>{p.totalProcessedKg} kg</td>
                                                <td>{p.totalBiogasLiters} L</td>
                                                <td>
                                                    <span style={{ padding: '2px 8px', borderRadius: 12, fontSize: '0.7rem', fontWeight: 700, background: p.isActive ? '#f0fdf4' : '#fef2f2', color: p.isActive ? '#16a34a' : '#ef4444' }}>
                                                        {p.isActive ? 'Active' : 'Inactive'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Live Tracking Table */}
            <LiveOrdersTable role="government" />
        </div>
    );
}
