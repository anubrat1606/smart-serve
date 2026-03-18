import { useState, useEffect } from 'react';
import api from '../utils/api';
import { FiDownload, FiFilter, FiUsers, FiPackage } from 'react-icons/fi';

const SAFETY_LABELS = { safe: 'Safe & Fresh', urgent: 'Urgent', unsafe: 'Unsafe', spoiled: 'Spoiled' };

export default function GovernmentReports() {
    const [tab, setTab] = useState('surplus');
    const [surplus, setSurplus] = useState([]);
    const [kitchens, setKitchens] = useState([]);
    const [ngos, setNgos] = useState([]);
    const [reports, setReports] = useState(null);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ status: '', safety: '' });

    useEffect(() => {
        setLoading(true);
        const fetchData = async () => {
            try {
                if (tab === 'surplus') {
                    const params = new URLSearchParams();
                    if (filters.status) params.append('status', filters.status);
                    if (filters.safety) params.append('safety', filters.safety);
                    params.append('limit', '100');
                    const res = await api.get(`/government/surplus?${params}`);
                    setSurplus(res.data.data || []);
                } else if (tab === 'kitchens') {
                    const res = await api.get('/government/kitchens');
                    setKitchens(res.data.data || []);
                } else if (tab === 'ngos') {
                    const res = await api.get('/government/ngos');
                    setNgos(res.data.data || []);
                } else if (tab === 'monthly') {
                    const res = await api.get('/government/reports?months=12');
                    setReports(res.data.data || null);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [tab, filters]);

    const exportCSV = (data, filename) => {
        if (!data || data.length === 0) return;
        const headers = Object.keys(data[0]).filter(k => typeof data[0][k] !== 'object');
        const csv = [headers.join(','), ...data.map(row => headers.map(h => JSON.stringify(row[h] ?? '')).join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `${filename}.csv`; a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="dashboard">
            <div className="page-header">
                <div>
                    <h1>📋 Government Reports</h1>
                    <p className="subtitle">Detailed data tables with export capabilities</p>
                </div>
            </div>

            {/* Tab Selector */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
                {[
                    { key: 'surplus', label: 'Surplus History', icon: <FiPackage /> },
                    { key: 'kitchens', label: 'Kitchen Compliance', icon: <FiUsers /> },
                    { key: 'ngos', label: 'NGO Performance', icon: <FiUsers /> },
                    { key: 'monthly', label: 'Monthly Reports', icon: <FiFilter /> },
                ].map(t => (
                    <button key={t.key} className={`btn-chip ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
                        {t.icon} {t.label}
                    </button>
                ))}
            </div>

            {loading && <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Loading...</div>}

            {/* Surplus History */}
            {!loading && tab === 'surplus' && (
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">📦 Surplus Listings</h2>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.82rem' }}>
                                <option value="">All Statuses</option>
                                {['listed', 'matched', 'pickup_confirmed', 'on_the_way', 'collected', 'delivered', 'expired'].map(s =>
                                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                                )}
                            </select>
                            <select value={filters.safety} onChange={e => setFilters(f => ({ ...f, safety: e.target.value }))} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.82rem' }}>
                                <option value="">All Safety</option>
                                {['safe', 'urgent', 'unsafe', 'spoiled'].map(s =>
                                    <option key={s} value={s}>{SAFETY_LABELS[s]}</option>
                                )}
                            </select>
                            <button className="btn-ghost btn-sm" onClick={() => exportCSV(surplus.map(s => ({
                                Kitchen: s.kitchenName, Items: s.foodItems?.map(i => i.name).join('; '), Quantity: s.totalQuantity,
                                Safety: SAFETY_LABELS[s.safetyStatus] || s.safetyStatus, Status: s.status, NGO: s.ngoName || '', CreatedAt: new Date(s.createdAt).toLocaleDateString(),
                            })), 'surplus_report')}><FiDownload /> CSV</button>
                        </div>
                    </div>
                    {surplus.length === 0 ? <p className="empty-state">No surplus listings match the filters.</p> : (
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr><th>Kitchen</th><th>Food Items</th><th>Qty (kg)</th><th>Safety</th><th>Status</th><th>NGO</th><th>Date</th></tr>
                                </thead>
                                <tbody>
                                    {surplus.map(s => (
                                        <tr key={s._id}>
                                            <td><strong>{s.kitchenName}</strong></td>
                                            <td>{s.foodItems?.map(i => i.name).join(', ')}</td>
                                            <td>{s.totalQuantity}</td>
                                            <td><span className={`safety-badge safety-${s.safetyStatus}`} style={{ fontSize: '0.65rem' }}>{SAFETY_LABELS[s.safetyStatus] || s.safetyStatus}</span></td>
                                            <td><span className={`status-badge status-${s.status}`} style={{ fontSize: '0.65rem' }}>{s.status.replace(/_/g, ' ')}</span></td>
                                            <td>{s.ngoName || '—'}</td>
                                            <td style={{ fontSize: '0.78rem' }}>{new Date(s.createdAt).toLocaleDateString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Kitchen Compliance */}
            {!loading && tab === 'kitchens' && (
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">🍳 Kitchen Compliance (30 Days)</h2>
                        <button className="btn-ghost btn-sm" onClick={() => exportCSV(kitchens.map(k => ({
                            Name: k.organization || k.name, Email: k.email, City: k.address?.city || '', Phone: k.phone || '',
                            RecentLogs: k.recentLogs, TotalSurplus: k.totalSurplus, Active: k.isActive ? 'Yes' : 'No',
                        })), 'kitchen_compliance')}><FiDownload /> CSV</button>
                    </div>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr><th>Kitchen</th><th>City</th><th>Logs (30d)</th><th>Surplus</th><th>Status</th><th>Registered</th></tr>
                            </thead>
                            <tbody>
                                {kitchens.map(k => (
                                    <tr key={k._id}>
                                        <td><strong>{k.organization || k.name}</strong><br /><span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{k.email}</span></td>
                                        <td>{k.address?.city || '—'}</td>
                                        <td style={{ fontWeight: 700, color: k.recentLogs > 0 ? '#16a34a' : '#ef4444' }}>{k.recentLogs}</td>
                                        <td>{k.totalSurplus}</td>
                                        <td>
                                            <span style={{ padding: '3px 10px', borderRadius: 12, fontSize: '0.68rem', fontWeight: 700, background: k.isActive ? '#f0fdf4' : '#fef2f2', color: k.isActive ? '#16a34a' : '#ef4444' }}>
                                                {k.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td style={{ fontSize: '0.78rem' }}>{new Date(k.createdAt).toLocaleDateString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* NGO Performance */}
            {!loading && tab === 'ngos' && (
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">🤝 NGO Performance</h2>
                        <button className="btn-ghost btn-sm" onClick={() => exportCSV(ngos.map(n => ({
                            Name: n.organization || n.name, Email: n.email, City: n.address?.city || '', Phone: n.phone || '',
                            TotalPickups: n.totalPickups, Delivered: n.deliveredPickups, SuccessRate: n.successRate + '%',
                        })), 'ngo_performance')}><FiDownload /> CSV</button>
                    </div>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr><th>NGO</th><th>City</th><th>Total Pickups</th><th>Delivered</th><th>Success Rate</th><th>Registered</th></tr>
                            </thead>
                            <tbody>
                                {ngos.map(n => (
                                    <tr key={n._id}>
                                        <td><strong>{n.organization || n.name}</strong><br /><span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{n.email}</span></td>
                                        <td>{n.address?.city || '—'}</td>
                                        <td>{n.totalPickups}</td>
                                        <td style={{ fontWeight: 700, color: '#16a34a' }}>{n.deliveredPickups}</td>
                                        <td>
                                            <span style={{ padding: '3px 10px', borderRadius: 12, fontSize: '0.68rem', fontWeight: 700, background: n.successRate >= 70 ? '#f0fdf4' : n.successRate >= 40 ? '#fffbeb' : '#fef2f2', color: n.successRate >= 70 ? '#16a34a' : n.successRate >= 40 ? '#f59e0b' : '#ef4444' }}>
                                                {n.successRate}%
                                            </span>
                                        </td>
                                        <td style={{ fontSize: '0.78rem' }}>{new Date(n.createdAt).toLocaleDateString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Monthly Reports */}
            {!loading && tab === 'monthly' && reports && (
                <div>
                    <div className="card">
                        <div className="card-header">
                            <h2 className="card-title">📊 Monthly Surplus Report</h2>
                            <button className="btn-ghost btn-sm" onClick={() => exportCSV((reports.monthlyData || []).map(m => ({
                                Month: m._id, Listings: m.totalListings, TotalKg: Math.round(m.totalKg * 10) / 10,
                                Delivered: m.delivered, DeliveredKg: Math.round(m.deliveredKg * 10) / 10,
                                ConversionRate: m.totalListings > 0 ? Math.round((m.delivered / m.totalListings) * 100) + '%' : '0%',
                            })), 'monthly_surplus')}><FiDownload /> CSV</button>
                        </div>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr><th>Month</th><th>Listings</th><th>Total kg</th><th>Delivered</th><th>Delivered kg</th><th>Conversion</th></tr>
                                </thead>
                                <tbody>
                                    {(reports.monthlyData || []).map(m => (
                                        <tr key={m._id}>
                                            <td><strong>{m._id}</strong></td>
                                            <td>{m.totalListings}</td>
                                            <td>{Math.round(m.totalKg * 10) / 10}</td>
                                            <td style={{ color: '#16a34a', fontWeight: 700 }}>{m.delivered}</td>
                                            <td>{Math.round(m.deliveredKg * 10) / 10}</td>
                                            <td>{m.totalListings > 0 ? Math.round((m.delivered / m.totalListings) * 100) : 0}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="card">
                        <h2 className="card-title">📉 Monthly Waste Report</h2>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr><th>Month</th><th>Logs</th><th>Cooked (kg)</th><th>Leftover (kg)</th><th>Waste %</th><th>Cost Loss</th></tr>
                                </thead>
                                <tbody>
                                    {(reports.wasteData || []).map(w => (
                                        <tr key={w._id}>
                                            <td><strong>{w._id}</strong></td>
                                            <td>{w.logCount}</td>
                                            <td>{Math.round(w.totalCooked * 10) / 10}</td>
                                            <td>{Math.round(w.totalLeftover * 10) / 10}</td>
                                            <td style={{ color: w.totalCooked > 0 && (w.totalLeftover / w.totalCooked * 100) > 25 ? '#ef4444' : '#16a34a', fontWeight: 700 }}>
                                                {w.totalCooked > 0 ? Math.round((w.totalLeftover / w.totalCooked) * 100 * 10) / 10 : 0}%
                                            </td>
                                            <td>₹{Math.round(w.totalCostLoss)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
