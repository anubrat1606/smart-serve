import { useState, useEffect } from 'react';
import api from '../utils/api';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { FiTrendingUp, FiTrendingDown, FiFilter, FiDownload, FiRefreshCw } from 'react-icons/fi';

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

export default function ESGDashboard() {
    const [metrics, setMetrics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        region: 'all',
        institutionType: 'all',
        startDate: '',
        endDate: ''
    });

    useEffect(() => {
        fetchMetrics();
    }, [filters]);

    const fetchMetrics = async () => {
        setLoading(true);
        try {
            const params = {};
            if (filters.region !== 'all') params.region = filters.region;
            if (filters.institutionType !== 'all') params.institutionType = filters.institutionType;
            if (filters.startDate) params.startDate = filters.startDate;
            if (filters.endDate) params.endDate = filters.endDate;

            // Add timeout to prevent infinite loading
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

            const response = await api.get('/esg/dashboard', { 
                params,
                signal: controller.signal 
            });
            clearTimeout(timeoutId);
            
            setMetrics(response.data.data);
            
            // Show message if no data available
            if (response.data.hasData === false && response.data.message) {
                console.info('ESG Dashboard:', response.data.message);
            }
        } catch (error) {
            console.error('Error fetching ESG metrics:', error);
            if (error.name === 'AbortError') {
                alert('Request timed out. The server may be waking up (Render free tier). Please try again in a moment.');
            } else if (error.response?.status === 500) {
                alert('Server error loading ESG metrics. Please check if demo data has been seeded or try again later.');
            } else if (error.response?.status === 401) {
                alert('Authentication required. Please log in again.');
            } else {
                alert('Failed to load ESG metrics. Please try again later.');
            }
            setMetrics(null);
        } finally {
            setLoading(false);
        }
    };

    const resetFilters = () => {
        setFilters({
            region: 'all',
            institutionType: 'all',
            startDate: '',
            endDate: ''
        });
    };

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="spinner"></div>
                <p style={{ marginTop: 16, color: '#666' }}>
                    Loading ESG metrics...
                    <br />
                    <small>First load may take 30-60 seconds (server waking up)</small>
                </p>
            </div>
        );
    }

    if (!metrics) {
        return (
            <div className="dashboard">
                <div className="page-header">
                    <div>
                        <h1>🌍 ESG Dashboard</h1>
                        <p className="subtitle">Environmental, Social, and Governance Impact Metrics</p>
                    </div>
                </div>
                <div className="empty-state card">
                    <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                        <div style={{ fontSize: '4rem', marginBottom: '16px' }}>📊</div>
                        <h2 style={{ marginBottom: '12px' }}>No ESG Data Available</h2>
                        <p style={{ color: '#64748b', marginBottom: '24px' }}>
                            There is no data to display yet. This could be because:
                        </p>
                        <ul style={{ textAlign: 'left', maxWidth: '500px', margin: '0 auto 24px', color: '#64748b' }}>
                            <li>No kitchens have logged food data yet</li>
                            <li>No food has been redistributed to NGOs</li>
                            <li>The selected filters don't match any data</li>
                        </ul>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                            <button 
                                className="btn-primary" 
                                onClick={() => window.location.href = '/government'}
                            >
                                Go to Dashboard
                            </button>
                            <button 
                                className="btn-ghost" 
                                onClick={fetchMetrics}
                            >
                                <FiRefreshCw /> Retry
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const { environmental, social, governance, trends } = metrics;

    // Check if we have any meaningful data
    const hasAnyData = environmental.totalWasteReduced > 0 || 
                      social.mealsRedistributed > 0 ||
                      (environmental.breakdown && environmental.breakdown.length > 0);

    // Prepare chart data
    const environmentalBreakdown = environmental.breakdown?.slice(0, 8) || [];
    const socialBreakdown = social.breakdown?.slice(0, 5) || [];

    return (
        <div className="dashboard">
            <div className="page-header">
                <div>
                    <h1>🌍 ESG Dashboard</h1>
                    <p className="subtitle">Environmental, Social, and Governance Impact Metrics</p>
                </div>
                <button className="btn-primary" onClick={() => window.location.href = '/government/reports'}>
                    <FiDownload /> Generate Report
                </button>
            </div>

            {/* Filters */}
            <div className="card" style={{ marginBottom: 24 }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FiFilter />
                        <span style={{ fontWeight: 600 }}>Filters:</span>
                    </div>
                    
                    <select 
                        value={filters.region} 
                        onChange={e => setFilters({...filters, region: e.target.value})}
                        style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}
                    >
                        <option value="all">All Regions</option>
                        <option value="California">California</option>
                        <option value="Texas">Texas</option>
                        <option value="New York">New York</option>
                    </select>

                    <select 
                        value={filters.institutionType} 
                        onChange={e => setFilters({...filters, institutionType: e.target.value})}
                        style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}
                    >
                        <option value="all">All Institution Types</option>
                        <option value="university">University</option>
                        <option value="hospital">Hospital</option>
                        <option value="corporate">Corporate</option>
                    </select>

                    <input 
                        type="date" 
                        value={filters.startDate}
                        onChange={e => setFilters({...filters, startDate: e.target.value})}
                        style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}
                        placeholder="Start Date"
                    />

                    <input 
                        type="date" 
                        value={filters.endDate}
                        onChange={e => setFilters({...filters, endDate: e.target.value})}
                        style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}
                        placeholder="End Date"
                    />

                    <button className="btn-ghost" onClick={resetFilters}>
                        <FiRefreshCw /> Reset
                    </button>
                </div>
            </div>

            {/* No data notice */}
            {!hasAnyData && (
                <div className="card" style={{ marginBottom: 24, background: '#fef3c7', border: '1px solid #fde68a' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: '1.5rem' }}>ℹ️</span>
                        <div>
                            <strong style={{ color: '#92400e' }}>No Data for Selected Filters</strong>
                            <p style={{ margin: '4px 0 0', color: '#78350f', fontSize: '0.9rem' }}>
                                No food logs or pickups match your current filters. Try adjusting the date range or removing filters to see data.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Environmental Metrics */}
            <div className="card" style={{ marginBottom: 24 }}>
                <h2 className="card-title">🌱 Environmental Impact</h2>
                <p className="card-subtitle">Waste reduction and carbon footprint metrics</p>
                
                <div className="stats-grid">
                    <div className="stat-card stat-card-green">
                        <div className="stat-icon">♻️</div>
                        <div className="stat-info">
                            <span className="stat-value">{environmental.totalWasteReduced} kg</span>
                            <span className="stat-label">Waste Reduced</span>
                            {trends.wasteReduction !== 0 && (
                                <span style={{ fontSize: '0.75rem', color: trends.wasteReduction > 0 ? '#16a34a' : '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    {trends.wasteReduction > 0 ? <FiTrendingUp /> : <FiTrendingDown />}
                                    {Math.abs(trends.wasteReduction)}% vs last period
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="stat-card stat-card-blue">
                        <div className="stat-icon">☁️</div>
                        <div className="stat-info">
                            <span className="stat-value">{environmental.carbonEmissionsAvoided} kg</span>
                            <span className="stat-label">CO₂e Avoided</span>
                            {trends.carbonReduction !== 0 && (
                                <span style={{ fontSize: '0.75rem', color: trends.carbonReduction > 0 ? '#16a34a' : '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    {trends.carbonReduction > 0 ? <FiTrendingUp /> : <FiTrendingDown />}
                                    {Math.abs(trends.carbonReduction)}% vs last period
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="stat-card stat-card-orange">
                        <div className="stat-icon">⚡</div>
                        <div className="stat-info">
                            <span className="stat-value">{environmental.biogasEnergyGenerated} kWh</span>
                            <span className="stat-label">Biogas Energy</span>
                        </div>
                    </div>

                    <div className="stat-card" style={{ background: '#e0f2fe', border: '1px solid #bae6fd' }}>
                        <div className="stat-icon" style={{ background: '#0ea5e9' }}>💧</div>
                        <div className="stat-info">
                            <span className="stat-value">{environmental.waterSaved?.toLocaleString()} L</span>
                            <span className="stat-label">Water Saved</span>
                        </div>
                    </div>
                </div>

                {environmentalBreakdown.length > 0 && (
                    <div style={{ marginTop: 24 }}>
                        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 16 }}>Waste Breakdown by Category</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={environmentalBreakdown}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                                <YAxis stroke="#94a3b8" fontSize={12} />
                                <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }} />
                                <Legend />
                                <Bar dataKey="value" name="Waste (kg)" fill="#22c55e" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="co2e" name="CO₂e (kg)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {/* Social Impact Metrics */}
            <div className="card" style={{ marginBottom: 24 }}>
                <h2 className="card-title">🤝 Social Impact</h2>
                <p className="card-subtitle">Community engagement and food redistribution</p>
                
                <div className="stats-grid">
                    <div className="stat-card stat-card-green">
                        <div className="stat-icon">🍽️</div>
                        <div className="stat-info">
                            <span className="stat-value">{social.mealsRedistributed?.toLocaleString()}</span>
                            <span className="stat-label">Meals Redistributed</span>
                            {trends.mealsIncrease !== 0 && (
                                <span style={{ fontSize: '0.75rem', color: trends.mealsIncrease > 0 ? '#16a34a' : '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    {trends.mealsIncrease > 0 ? <FiTrendingUp /> : <FiTrendingDown />}
                                    {Math.abs(trends.mealsIncrease)}% vs last period
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="stat-card stat-card-blue">
                        <div className="stat-icon">👥</div>
                        <div className="stat-info">
                            <span className="stat-value">{social.peopleServed?.toLocaleString()}</span>
                            <span className="stat-label">People Served</span>
                        </div>
                    </div>

                    <div className="stat-card stat-card-orange">
                        <div className="stat-icon">🏢</div>
                        <div className="stat-info">
                            <span className="stat-value">{social.ngoPartnerships}</span>
                            <span className="stat-label">NGO Partnerships</span>
                        </div>
                    </div>

                    <div className="stat-card" style={{ background: '#fef3c7', border: '1px solid #fde68a' }}>
                        <div className="stat-icon" style={{ background: '#f59e0b' }}>🌆</div>
                        <div className="stat-info">
                            <span className="stat-value">{social.communitiesReached}</span>
                            <span className="stat-label">Communities Reached</span>
                        </div>
                    </div>
                </div>

                {socialBreakdown.length > 0 && (
                    <div style={{ marginTop: 24 }}>
                        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 16 }}>NGO Partnership Distribution</h3>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>NGO Name</th>
                                        <th>Meals Provided</th>
                                        <th>Region</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {socialBreakdown.map((ngo, i) => (
                                        <tr key={i}>
                                            <td><strong>{ngo.ngoName}</strong></td>
                                            <td>{ngo.mealsProvided?.toLocaleString()}</td>
                                            <td>{ngo.region}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Governance Metrics */}
            <div className="card">
                <h2 className="card-title">📊 Governance & Compliance</h2>
                <p className="card-subtitle">Data quality and operational compliance</p>
                
                <div className="stats-grid">
                    <div className="stat-card" style={{ 
                        background: governance.complianceRate >= 90 ? '#f0fdf4' : governance.complianceRate >= 75 ? '#fef3c7' : '#fef2f2',
                        border: `1px solid ${governance.complianceRate >= 90 ? '#86efac' : governance.complianceRate >= 75 ? '#fde68a' : '#fca5a5'}`
                    }}>
                        <div className="stat-icon" style={{ 
                            background: governance.complianceRate >= 90 ? '#16a34a' : governance.complianceRate >= 75 ? '#f59e0b' : '#ef4444'
                        }}>✓</div>
                        <div className="stat-info">
                            <span className="stat-value">{governance.complianceRate}%</span>
                            <span className="stat-label">Compliance Rate</span>
                        </div>
                    </div>

                    <div className="stat-card" style={{ 
                        background: governance.dataQualityScore >= 85 ? '#f0fdf4' : governance.dataQualityScore >= 70 ? '#fef3c7' : '#fef2f2',
                        border: `1px solid ${governance.dataQualityScore >= 85 ? '#86efac' : governance.dataQualityScore >= 70 ? '#fde68a' : '#fca5a5'}`
                    }}>
                        <div className="stat-icon" style={{ 
                            background: governance.dataQualityScore >= 85 ? '#16a34a' : governance.dataQualityScore >= 70 ? '#f59e0b' : '#ef4444'
                        }}>📈</div>
                        <div className="stat-info">
                            <span className="stat-value">{governance.dataQualityScore}%</span>
                            <span className="stat-label">Data Quality Score</span>
                            {governance.dataQualityScore < 85 && (
                                <span style={{ fontSize: '0.7rem', color: '#ef4444' }}>⚠️ Below threshold</span>
                            )}
                        </div>
                    </div>

                    <div className="stat-card stat-card-blue">
                        <div className="stat-icon">📋</div>
                        <div className="stat-info">
                            <span className="stat-value">{governance.auditCompletion}%</span>
                            <span className="stat-label">Audit Completion</span>
                        </div>
                    </div>

                    <div className="stat-card stat-card-green">
                        <div className="stat-icon">⏱️</div>
                        <div className="stat-info">
                            <span className="stat-value">{governance.averageResponseTime}h</span>
                            <span className="stat-label">Avg Response Time</span>
                        </div>
                    </div>
                </div>

                <div style={{ marginTop: 24, padding: 16, background: '#f8fafc', borderRadius: 8 }}>
                    <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0 }}>
                        <strong>Issues Resolved:</strong> {governance.issuesResolved} anomalies flagged and addressed
                    </p>
                </div>
            </div>

            {/* Generated timestamp */}
            <div style={{ marginTop: 16, textAlign: 'center', color: '#94a3b8', fontSize: '0.8rem' }}>
                Last updated: {new Date(metrics.generatedAt).toLocaleString()}
            </div>
        </div>
    );
}
