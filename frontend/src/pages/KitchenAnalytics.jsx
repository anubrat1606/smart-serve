import { useState, useEffect } from 'react';
import api from '../utils/api';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { FiTrendingDown, FiDollarSign, FiPieChart } from 'react-icons/fi';

const COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#6b7280'];

export default function KitchenAnalytics() {
    const [data, setData] = useState(null);
    const [days, setDays] = useState(30);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        api.get(`/kitchen/analytics?days=${days}`)
            .then(res => setData(res.data.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [days]);

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;
    if (!data) return <div className="empty-state card"><p>No analytics data available yet. Start logging food daily!</p></div>;

    const { overview, dailyTrend, surplusStats, suggestions } = data;

    const trendData = dailyTrend.map(d => ({
        date: new Date(d.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        waste: d.wastePercent,
        costLoss: d.costLoss,
    }));

    const pieData = (surplusStats || []).map(s => ({
        name: s._id || 'Unknown',
        value: s.count,
    }));

    return (
        <div className="dashboard">
            <div className="page-header">
                <div>
                    <h1>📊 Kitchen Analytics</h1>
                    <p className="subtitle">Waste trends, cost analysis, and smart recommendations</p>
                </div>
                <div className="period-selector">
                    {[7, 14, 30, 90].map(d => (
                        <button key={d} className={`btn-chip ${days === d ? 'active' : ''}`} onClick={() => setDays(d)}>
                            {d}d
                        </button>
                    ))}
                </div>
            </div>

            {/* Overview Cards */}
            <div className="stats-grid">
                <div className="stat-card stat-card-blue">
                    <div className="stat-icon"><FiPieChart /></div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.totalLogs}</span>
                        <span className="stat-label">Food Logs</span>
                    </div>
                </div>
                <div className="stat-card stat-card-orange">
                    <div className="stat-icon"><FiTrendingDown /></div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.avgWaste}%</span>
                        <span className="stat-label">Avg Waste</span>
                    </div>
                </div>
                <div className="stat-card stat-card-red">
                    <div className="stat-icon"><FiDollarSign /></div>
                    <div className="stat-info">
                        <span className="stat-value">₹{overview.totalCostLoss}</span>
                        <span className="stat-label">Total Cost Loss</span>
                    </div>
                </div>
                <div className="stat-card stat-card-green">
                    <div className="stat-icon">📦</div>
                    <div className="stat-info">
                        <span className="stat-value">{overview.totalCooked} kg</span>
                        <span className="stat-label">Total Cooked</span>
                    </div>
                </div>
            </div>

            {/* Waste Trend Chart */}
            <div className="card">
                <h2 className="card-title">📉 Waste % Trend</h2>
                <div className="chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={trendData}>
                            <defs>
                                <linearGradient id="wasteGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#0f172a' }} />
                            <Area type="monotone" dataKey="waste" stroke="#f59e0b" fillOpacity={1} fill="url(#wasteGrad)" name="Waste %" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Cost Loss Chart */}
            <div className="card">
                <h2 className="card-title">💰 Cost Loss Trend</h2>
                <div className="chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={trendData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#0f172a' }} />
                            <Bar dataKey="costLoss" fill="#ef4444" radius={[4, 4, 0, 0]} name="Cost Loss (₹)" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Surplus Safety Distribution */}
            {pieData.length > 0 && (
                <div className="card">
                    <h2 className="card-title">🔒 Surplus Classification Distribution</h2>
                    <div className="chart-container" style={{ display: 'flex', justifyContent: 'center' }}>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} label={({ name, value }) => `${name}: ${value}`} dataKey="value">
                                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Smart Suggestions */}
            {suggestions?.suggestions?.length > 0 && (
                <div className="card">
                    <h2 className="card-title">💡 AI-Powered Suggestions</h2>
                    <p className="card-subtitle">{suggestions.summary}</p>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th>Waste %</th>
                                    <th>Avg Cooked</th>
                                    <th>Avg Leftover</th>
                                    <th>Suggested Qty</th>
                                    <th>Priority</th>
                                </tr>
                            </thead>
                            <tbody>
                                {suggestions.suggestions.map((s, i) => (
                                    <tr key={i}>
                                        <td><strong>{s.itemName}</strong></td>
                                        <td>{s.wastePercent}%</td>
                                        <td>{s.currentAvgCooked} {s.unit}</td>
                                        <td>{s.currentAvgLeftover} {s.unit}</td>
                                        <td className="highlight">{s.suggestedQuantity} {s.unit}</td>
                                        <td><span className={`badge badge-${s.priority}`}>{s.priority}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
