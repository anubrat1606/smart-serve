import { FiInfo } from 'react-icons/fi';

export default function CarbonImpactCard({ carbonImpact, emissionFactor, wastePercentage, flaggedForReview }) {
    return (
        <div style={{ 
            marginTop: 16, 
            padding: 16, 
            background: flaggedForReview ? '#fef2f2' : '#f0fdf4',
            border: `1px solid ${flaggedForReview ? '#fca5a5' : '#86efac'}`,
            borderRadius: 8
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                    🌱 Environmental Impact
                    {flaggedForReview && (
                        <span style={{ 
                            fontSize: '0.7rem', 
                            background: '#ef4444', 
                            color: 'white', 
                            padding: '2px 8px', 
                            borderRadius: 4,
                            fontWeight: 700
                        }}>
                            ⚠️ HIGH WASTE
                        </span>
                    )}
                </h4>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                <div>
                    <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>Waste Percentage</p>
                    <p style={{ 
                        fontSize: '1.5rem', 
                        fontWeight: 700, 
                        margin: '4px 0 0 0',
                        color: wastePercentage > 30 ? '#ef4444' : wastePercentage > 15 ? '#f59e0b' : '#16a34a'
                    }}>
                        {wastePercentage?.toFixed(1)}%
                    </p>
                </div>

                <div>
                    <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>Carbon Impact</p>
                    <p style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0 0 0', color: '#3b82f6' }}>
                        {carbonImpact?.toFixed(2)} kg CO₂e
                    </p>
                </div>

                <div>
                    <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>Emission Factor</p>
                    <p style={{ fontSize: '1.1rem', fontWeight: 600, margin: '4px 0 0 0', color: '#64748b' }}>
                        {emissionFactor?.toFixed(2)} kg/kg
                    </p>
                </div>
            </div>

            {flaggedForReview && (
                <div style={{ 
                    marginTop: 12, 
                    padding: 10, 
                    background: '#fff', 
                    borderRadius: 6,
                    fontSize: '0.8rem',
                    color: '#64748b'
                }}>
                    <FiInfo style={{ verticalAlign: 'middle', marginRight: 4, color: '#ef4444' }} />
                    This entry has been flagged for review due to high waste percentage (&gt;30%). 
                    Consider adjusting production quantities.
                </div>
            )}

            <div style={{ 
                marginTop: 12, 
                padding: 10, 
                background: '#fff', 
                borderRadius: 6,
                fontSize: '0.75rem',
                color: '#94a3b8'
            }}>
                💡 Carbon impact calculated using food-type-specific emission factors from FAO/UNEP standards
            </div>
        </div>
    );
}
