import { useState, useEffect } from 'react';
import api from '../utils/api';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { FiTrendingDown, FiTrendingUp, FiDollarSign, FiPieChart, FiCpu, FiCalendar, FiDownload, FiCheckCircle, FiPackage } from 'react-icons/fi';

const COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#6b7280', '#3b82f6', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6'];
const PRIORITY_COLORS = { high: '#ef4444', medium: '#f59e0b', low: '#3b82f6' };
const MEAL_COLORS = { breakfast: '#f59e0b', lunch: '#3b82f6', dinner: '#8b5cf6', snack: '#06b6d4' };
const FOOD_TYPE_LABELS = {
    cooked_veg: 'Cooked Veg', cooked_nonveg: 'Cooked Non-Veg', raw_veg: 'Raw Veg', raw_nonveg: 'Raw Non-Veg',
    dairy: 'Dairy', bakery: 'Bakery', fruits: 'Fruits', beverages: 'Beverages', other: 'Other',
};

export default function KitchenAnalytics() {
    const [data, setData] = useState(null);
    const [days, setDays] = useState(30);
    const [loading, setLoading] = useState(true);
    const [carbon, setCarbon] = useState(null);

    useEffect(() => {
        setLoading(true);
        Promise.all([
            api.get(`/kitchen/analytics?days=${days}`),
            api.get('/analytics/carbon').catch(() => null),
        ]).then(([analyticsRes, carbonRes]) => {
            setData(analyticsRes.data.data);
            if (carbonRes?.data?.data) setCarbon(carbonRes.data.data);
        }).catch(console.error)
            .finally(() => setLoading(false));
    }, [days]);

    const exportCSV = () => {
        window.open(`${api.defaults.baseURL}/export/foodlogs/csv`, '_blank');
    };

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;
    if (!data) return <div className="empty-state card"><p>No analytics data available yet. Start logging food daily!</p></div>;

    const { overview, dailyTrend, surplusStats, mealTypeBreakdown, topWastedItems, surplusConversion, foodTypeDistribution, suggestions } = data;

    const trendData = dailyTrend.map(d => ({
        date: new Date(d.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        waste: d.wastePercent,
        costLoss: d.costLoss,
    }));

    const pieData = (surplusStats || []).map(s => ({
        name: s._id || 'Unknown',
        value: s.count,
    }));

    const mealChartData = (mealTypeBreakdown || []).map(m => ({
        name: m.mealType.charAt(0).toUpperCase() + m.mealType.slice(1),
        waste: m.wastePercent,
        costLoss: m.costLoss,
        logs: m.count,
    }));

    const foodTypePieData = (foodTypeDistribution || []).map(f => ({
        name: FOOD_TYPE_LABELS[f._id] || f._id || 'Other',
        value: Math.round(f.totalKg * 10) / 10,
        count: f.count,
    }));

    const conversionPieData = surplusConversion ? Object.entries(surplusConversion.byStatus || {}).map(([status, data]) => ({
        name: status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        value: data.count,
    })) : [];

    return (
        <div className="dashboard">
            <div className="page-header">
                <div>
                    <h1>📊 Kitchen Analytics</h1>
                    <p className="subtitle">AI-powered waste analysis, smart suggestions, and carbon impact</p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div className="period-selector">
                        {[7, 14, 30, 90].map(d => (
                            <button key={d} className={`btn-chip ${days === d ? 'active' : ''}`} onClick={() => setDays(d)}>
                                {d}d
                            </button>
                        ))}
                    </div>
                    <button className="btn-ghost" onClick={exportCSV}><FiDownload /> CSV</button>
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

            {/* Surplus Conversion Rate */}
            {surplusConversion && surplusConversion.total > 0 && (
                <div className="card">
                    <h2 className="card-title"><FiCheckCircle style={{ verticalAlign: 'middle' }} /> Surplus → Donation Conversion</h2>
                    <p className="card-subtitle">What percentage of surplus food was successfully delivered to beneficiaries</p>
                    <div className="stats-grid" style={{ marginBottom: 16 }}>
                        <div className="stat-card stat-card-blue">
                            <div className="stat-icon"><FiPackage /></div>
                            <div className="stat-info">
                                <span className="stat-value">{surplusConversion.total}</span>
                                <span className="stat-label">Total Surplus</span>
                            </div>
                        </div>
                        <div className="stat-card stat-card-green">
                            <div className="stat-icon">✅</div>
                            <div className="stat-info">
                                <span className="stat-value">{surplusConversion.delivered}</span>
                                <span className="stat-label">Delivered</span>
                            </div>
                        </div>
                        <div className="stat-card" style={{ background: surplusConversion.conversionRate >= 50 ? 'var(--accent-green-light)' : 'var(--accent-orange-light)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius)', padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
                            <div className="stat-icon" style={{ background: 'rgba(255,255,255,0.7)' }}>📈</div>
                            <div className="stat-info">
                                <span className="stat-value">{surplusConversion.conversionRate}%</span>
                                <span className="stat-label">Conversion Rate</span>
                            </div>
                        </div>
                    </div>
                    {conversionPieData.length > 0 && (
                        <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                                <Pie data={conversionPieData} cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`} dataKey="value">
                                    {conversionPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>
            )}

            {/* Carbon Impact Widget */}
            {carbon && (
                <div className="card">
                    <h2 className="card-title">🌱 Carbon Footprint Impact</h2>
                    <p className="card-subtitle">Environmental savings from food redistribution</p>
                    <div className="carbon-grid">
                        <div className="carbon-stat">
                            <span className="stat-value">{carbon.totalCO2SavedKg}</span>
                            <span className="stat-label">kg CO₂ Saved</span>
                        </div>
                        <div className="carbon-stat">
                            <span className="stat-value">{carbon.totalWaterSavedLiters?.toLocaleString()}</span>
                            <span className="stat-label">Liters Water Saved</span>
                        </div>
                        <div className="carbon-stat">
                            <span className="stat-value">{carbon.treesEquivalent}</span>
                            <span className="stat-label">Trees Equivalent</span>
                        </div>
                        <div className="carbon-stat">
                            <span className="stat-value">{carbon.totalMealsProvided}</span>
                            <span className="stat-label">Meals Provided</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Meal-Type Breakdown Chart */}
            {mealChartData.length > 0 && (
                <div className="card">
                    <h2 className="card-title">🍽️ Waste by Meal Type</h2>
                    <p className="card-subtitle">Compare waste % across different meals</p>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={mealChartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                                <YAxis stroke="#94a3b8" fontSize={12} />
                                <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#0f172a' }} />
                                <Bar dataKey="waste" name="Waste %" radius={[4, 4, 0, 0]}>
                                    {mealChartData.map((entry, i) => (
                                        <Cell key={i} fill={MEAL_COLORS[entry.name.toLowerCase()] || COLORS[i]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="table-responsive" style={{ marginTop: 16 }}>
                        <table className="data-table">
                            <thead>
                                <tr><th>Meal</th><th>Logs</th><th>Cooked (kg)</th><th>Leftover (kg)</th><th>Waste %</th><th>Cost Loss</th></tr>
                            </thead>
                            <tbody>
                                {mealChartData.map((m, i) => {
                                    const raw = mealTypeBreakdown[i];
                                    return (
                                        <tr key={m.name}>
                                            <td><strong>{m.name}</strong></td>
                                            <td>{m.logs}</td>
                                            <td>{raw?.totalCooked}</td>
                                            <td>{raw?.totalLeftover}</td>
                                            <td style={{ color: m.waste > 25 ? '#ef4444' : m.waste > 15 ? '#f59e0b' : '#16a34a', fontWeight: 700 }}>{m.waste}%</td>
                                            <td>₹{m.costLoss}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Top Wasted Items */}
            {topWastedItems && topWastedItems.length > 0 && (
                <div className="card">
                    <h2 className="card-title">🏆 Top Wasted Items</h2>
                    <p className="card-subtitle">Items producing the most waste — focus your reduction efforts here</p>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr><th>#</th><th>Item</th><th>Cooked</th><th>Wasted</th><th>Waste %</th><th>Cost Loss</th><th>Times Logged</th></tr>
                            </thead>
                            <tbody>
                                {topWastedItems.map((item, i) => (
                                    <tr key={i}>
                                        <td style={{ fontWeight: 800, color: i < 3 ? '#ef4444' : '#64748b' }}>{i + 1}</td>
                                        <td><strong>{item.name}</strong></td>
                                        <td>{item.totalCooked} kg</td>
                                        <td style={{ color: '#ef4444', fontWeight: 600 }}>{item.totalLeftover} kg</td>
                                        <td style={{ color: item.wastePercent > 25 ? '#ef4444' : item.wastePercent > 15 ? '#f59e0b' : '#16a34a', fontWeight: 700 }}>{item.wastePercent}%</td>
                                        <td>₹{item.totalCostLoss}</td>
                                        <td>{item.occurrences}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Waste Trend Chart */}
            {trendData.length > 0 && (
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
            )}

            {/* Cost Loss Chart */}
            {trendData.length > 0 && (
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
            )}

            {/* Food Type Distribution */}
            {foodTypePieData.length > 0 && (
                <div className="card">
                    <h2 className="card-title">🥗 Surplus by Food Type</h2>
                    <p className="card-subtitle">Distribution of surplus food across categories</p>
                    <div className="chart-container" style={{ display: 'flex', justifyContent: 'center' }}>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie data={foodTypePieData} cx="50%" cy="50%" outerRadius={100} label={({ name, value }) => `${name}: ${value}kg`} dataKey="value">
                                    {foodTypePieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Safety Distribution Pie */}
            {pieData.length > 0 && (
                <div className="card">
                    <h2 className="card-title">🔒 ML Safety Classification Distribution</h2>
                    <p className="card-subtitle">Powered by multi-factor weighted scoring model (v2)</p>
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

            {/* AI Smart Suggestions */}
            <div className="card">
                <h2 className="card-title"><FiCpu style={{ verticalAlign: 'middle' }} /> AI-Powered Smart Suggestions</h2>
                <p className="card-subtitle">
                    {suggestions?.summary || 'Log food daily to enable AI-powered cooking quantity recommendations.'}
                </p>
                {suggestions?.modelVersion && (
                    <p style={{ fontSize: '0.72rem', color: '#94a3b8', marginBottom: 12 }}>Engine: {suggestions.modelVersion}</p>
                )}

                {/* Day-of-Week Patterns */}
                {suggestions?.patterns?.dayOfWeek && (
                    <div style={{ marginBottom: 20 }}>
                        <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e293b', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <FiCalendar /> Day-of-Week Patterns
                        </h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
                            {Object.entries(suggestions.patterns.dayOfWeek).map(([day, stats]) => (
                                <div key={day} style={{
                                    padding: '10px 12px', borderRadius: 8, textAlign: 'center',
                                    background: suggestions.patterns.worstDay?.day === day ? '#fef2f2' : suggestions.patterns.bestDay?.day === day ? '#f0fdf4' : '#f8fafc',
                                    border: `1px solid ${suggestions.patterns.worstDay?.day === day ? '#fca5a5' : suggestions.patterns.bestDay?.day === day ? '#86efac' : '#e2e8f0'}`
                                }}>
                                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>{day.slice(0, 3)}</div>
                                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: stats.wastePercent > 25 ? '#ef4444' : stats.wastePercent > 15 ? '#f59e0b' : '#16a34a' }}>
                                        {stats.wastePercent}%
                                    </div>
                                    <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>{stats.samples} logs</div>
                                </div>
                            ))}
                        </div>
                        {suggestions.patterns.worstDay && (
                            <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 8 }}>
                                📌 <strong>Worst day:</strong> {suggestions.patterns.worstDay.day} ({suggestions.patterns.worstDay.waste}%) · <strong>Best:</strong> {suggestions.patterns.bestDay.day} ({suggestions.patterns.bestDay.waste}%)
                                {suggestions.patterns.overallTrend === 'improving' && <span style={{ color: '#16a34a' }}> · 📈 Trend: Improving!</span>}
                                {suggestions.patterns.overallTrend === 'worsening' && <span style={{ color: '#ef4444' }}> · ⚠️ Trend: Worsening</span>}
                                {suggestions.patterns.overallTrend === 'stable' && <span style={{ color: '#64748b' }}> · Trend: Stable</span>}
                            </p>
                        )}
                    </div>
                )}

                {/* Suggestions Table */}
                {suggestions?.suggestions?.length > 0 && (
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th>Waste %</th>
                                    <th>Avg Cooked</th>
                                    <th>Suggested Qty</th>
                                    <th>Confidence Range</th>
                                    <th>Trend</th>
                                    <th>Priority</th>
                                </tr>
                            </thead>
                            <tbody>
                                {suggestions.suggestions.map((s, i) => (
                                    <tr key={i}>
                                        <td><strong>{s.itemName}</strong></td>
                                        <td>{s.wastePercent}% <span style={{ fontSize: '0.65rem', color: '#94a3b8' }}>±{s.wasteStdDev}%</span></td>
                                        <td>{s.currentAvgCooked} {s.unit}</td>
                                        <td className="highlight">{s.suggestedQuantity} {s.unit}</td>
                                        <td style={{ fontSize: '0.78rem' }}>{s.confidenceRange} {s.unit}</td>
                                        <td>
                                            {s.trend === 'improving' && <span style={{ color: '#16a34a' }}><FiTrendingDown /> Improving</span>}
                                            {s.trend === 'worsening' && <span style={{ color: '#ef4444' }}><FiTrendingUp /> Worsening</span>}
                                            {s.trend === 'stable' && <span style={{ color: '#64748b' }}>Stable</span>}
                                        </td>
                                        <td><span className={`badge badge-${s.priority}`} style={{ background: PRIORITY_COLORS[s.priority], color: 'white', padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700 }}>{s.priority}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {!suggestions?.suggestions?.length && (
                    <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: 8 }}>
                        {overview.totalLogs < 3
                            ? '📝 Need at least 3 food logs to generate AI recommendations. Keep logging!'
                            : '✅ All items are below the waste threshold — great job!'}
                    </p>
                )}
            </div>
        </div>
    );
}
