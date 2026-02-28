import { useState } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FiDownload, FiFileText, FiCalendar, FiGlobe } from 'react-icons/fi';

export default function ESGReportGenerator() {
    const [period, setPeriod] = useState('monthly');
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [language, setLanguage] = useState('en');
    const [filters, setFilters] = useState({
        region: '',
        institutionType: '',
        kitchenIds: []
    });
    const [generating, setGenerating] = useState(false);
    const [generatedReport, setGeneratedReport] = useState(null);

    const generateReport = async () => {
        setGenerating(true);
        try {
            const payload = {
                period,
                endDate,
                language,
                filters: {
                    ...(filters.region && { region: filters.region }),
                    ...(filters.institutionType && { institutionType: filters.institutionType }),
                    ...(filters.kitchenIds.length > 0 && { kitchenIds: filters.kitchenIds })
                }
            };

            // Add timeout for report generation
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 90000); // 90 second timeout

            const response = await api.post('/esg/reports/generate', payload, {
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            
            setGeneratedReport(response.data.data);
            toast.success('Report generated successfully!');
        } catch (error) {
            console.error('Error generating report:', error);
            if (error.name === 'AbortError') {
                toast.error('Request timed out. The server may be waking up. Please try again.');
            } else {
                toast.error(error.response?.data?.message || 'Failed to generate report');
            }
        } finally {
            setGenerating(false);
        }
    };

    const downloadReport = async (format = 'json') => {
        if (!generatedReport) return;

        try {
            const response = await api.get(`/esg/reports/${generatedReport.reportId}/export`, {
                params: { format, language },
                responseType: format === 'csv' ? 'blob' : 'json'
            });

            if (format === 'csv') {
                // Handle CSV download
                const blob = new Blob([response.data], { type: 'text/csv' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `esg-report-${generatedReport.reportId}.csv`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                toast.success('CSV downloaded successfully!');
            } else if (format === 'json') {
                // Handle JSON download
                const dataStr = JSON.stringify(response.data.data, null, 2);
                const blob = new Blob([dataStr], { type: 'application/json' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `esg-report-${generatedReport.reportId}.json`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                toast.success('JSON downloaded successfully!');
            } else if (format === 'pdf') {
                // PDF not yet implemented
                toast.error('PDF generation is not yet implemented. Please use JSON or CSV format.');
            }
        } catch (error) {
            console.error('Error downloading report:', error);
            toast.error('Failed to download report');
        }
    };

    return (
        <div className="dashboard">
            <div className="page-header">
                <div>
                    <h1>📄 ESG Report Generator</h1>
                    <p className="subtitle">Generate compliance reports for environmental, social, and governance metrics</p>
                </div>
            </div>

            <div className="card">
                <h2 className="card-title"><FiFileText style={{ verticalAlign: 'middle' }} /> Report Configuration</h2>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 20, marginTop: 20 }}>
                    {/* Period Selection */}
                    <div>
                        <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: '0.9rem' }}>
                            <FiCalendar style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            Report Period
                        </label>
                        <select 
                            value={period} 
                            onChange={e => setPeriod(e.target.value)}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.9rem' }}
                        >
                            <option value="monthly">Monthly</option>
                            <option value="quarterly">Quarterly</option>
                            <option value="annual">Annual</option>
                        </select>
                    </div>

                    {/* End Date */}
                    <div>
                        <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: '0.9rem' }}>
                            End Date
                        </label>
                        <input 
                            type="date" 
                            value={endDate}
                            onChange={e => setEndDate(e.target.value)}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.9rem' }}
                        />
                    </div>

                    {/* Language */}
                    <div>
                        <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: '0.9rem' }}>
                            <FiGlobe style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            Language
                        </label>
                        <select 
                            value={language} 
                            onChange={e => setLanguage(e.target.value)}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.9rem' }}
                        >
                            <option value="en">English</option>
                            <option value="es">Spanish</option>
                            <option value="fr">French</option>
                        </select>
                    </div>
                </div>

                {/* Filters */}
                <div style={{ marginTop: 24, padding: 20, background: '#f8fafc', borderRadius: 8 }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 16 }}>Optional Filters</h3>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: '0.85rem', fontWeight: 500 }}>
                                Region
                            </label>
                            <select 
                                value={filters.region} 
                                onChange={e => setFilters({...filters, region: e.target.value})}
                                style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.85rem' }}
                            >
                                <option value="">All Regions</option>
                                <option value="California">California</option>
                                <option value="Texas">Texas</option>
                                <option value="New York">New York</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: '0.85rem', fontWeight: 500 }}>
                                Institution Type
                            </label>
                            <select 
                                value={filters.institutionType} 
                                onChange={e => setFilters({...filters, institutionType: e.target.value})}
                                style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.85rem' }}
                            >
                                <option value="">All Types</option>
                                <option value="university">University</option>
                                <option value="hospital">Hospital</option>
                                <option value="corporate">Corporate</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Generate Button */}
                <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}>
                    <button 
                        className="btn-primary" 
                        onClick={generateReport}
                        disabled={generating}
                        style={{ padding: '12px 32px', fontSize: '1rem' }}
                    >
                        {generating ? (
                            <>
                                <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2, marginRight: 8 }}></div>
                                Generating...
                            </>
                        ) : (
                            <>
                                <FiFileText /> Generate Report
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Generated Report Display */}
            {generatedReport && (
                <div className="card" style={{ marginTop: 24 }}>
                    <h2 className="card-title">✅ Report Generated Successfully</h2>
                    
                    <div style={{ padding: 20, background: '#f0fdf4', borderRadius: 8, border: '1px solid #86efac', marginTop: 16 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                            <div>
                                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>Report ID</p>
                                <p style={{ fontSize: '0.9rem', fontWeight: 600, margin: '4px 0 0 0', fontFamily: 'monospace' }}>
                                    {generatedReport.reportId}
                                </p>
                            </div>
                            <div>
                                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>Period</p>
                                <p style={{ fontSize: '0.9rem', fontWeight: 600, margin: '4px 0 0 0' }}>
                                    {generatedReport.period}
                                </p>
                            </div>
                            <div>
                                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>Status</p>
                                <p style={{ fontSize: '0.9rem', fontWeight: 600, margin: '4px 0 0 0', color: '#16a34a' }}>
                                    {generatedReport.status}
                                </p>
                            </div>
                            <div>
                                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>Generated At</p>
                                <p style={{ fontSize: '0.9rem', fontWeight: 600, margin: '4px 0 0 0' }}>
                                    {new Date(generatedReport.generatedAt).toLocaleString()}
                                </p>
                            </div>
                        </div>

                        {generatedReport.checksum && (
                            <div style={{ marginTop: 16, padding: 12, background: '#fff', borderRadius: 6 }}>
                                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>Verification Checksum (SHA-256)</p>
                                <p style={{ fontSize: '0.75rem', fontFamily: 'monospace', margin: '4px 0 0 0', wordBreak: 'break-all' }}>
                                    {generatedReport.checksum}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Download Options */}
                    <div style={{ marginTop: 20 }}>
                        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 12 }}>Download Report</h3>
                        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                            <button className="btn-primary" onClick={() => downloadReport('json')}>
                                <FiDownload /> Download JSON
                            </button>
                            <button className="btn-primary" onClick={() => downloadReport('csv')}>
                                <FiDownload /> Download CSV
                            </button>
                            <button 
                                className="btn-ghost" 
                                onClick={() => downloadReport('pdf')}
                                title="PDF generation not yet implemented"
                            >
                                <FiDownload /> Download PDF (Coming Soon)
                            </button>
                        </div>
                    </div>

                    {/* Metrics Preview */}
                    {generatedReport.metrics && (
                        <div style={{ marginTop: 24 }}>
                            <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 12 }}>Metrics Summary</h3>
                            <div className="stats-grid">
                                <div className="stat-card stat-card-green">
                                    <div className="stat-info">
                                        <span className="stat-value">{generatedReport.metrics.environmental?.totalWasteReduced} kg</span>
                                        <span className="stat-label">Waste Reduced</span>
                                    </div>
                                </div>
                                <div className="stat-card stat-card-blue">
                                    <div className="stat-info">
                                        <span className="stat-value">{generatedReport.metrics.environmental?.carbonEmissionsAvoided} kg</span>
                                        <span className="stat-label">CO₂e Avoided</span>
                                    </div>
                                </div>
                                <div className="stat-card stat-card-orange">
                                    <div className="stat-info">
                                        <span className="stat-value">{generatedReport.metrics.social?.mealsRedistributed}</span>
                                        <span className="stat-label">Meals Redistributed</span>
                                    </div>
                                </div>
                                <div className="stat-card">
                                    <div className="stat-info">
                                        <span className="stat-value">{generatedReport.metrics.governance?.dataQualityScore}%</span>
                                        <span className="stat-label">Data Quality</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
