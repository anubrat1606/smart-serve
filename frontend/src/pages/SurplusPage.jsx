import { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiSend, FiAlertCircle, FiCheckCircle, FiClock, FiSlash, FiMapPin, FiPhone, FiUsers, FiShield } from 'react-icons/fi';

const SAFETY_ICONS = { safe: <FiCheckCircle />, urgent: <FiClock />, unsafe: <FiAlertCircle />, spoiled: <FiSlash /> };
const SAFETY_COLORS = { safe: '#16a34a', urgent: '#f59e0b', unsafe: '#ef4444', spoiled: '#6b7280' };

export default function SurplusPage() {
    const [mode, setMode] = useState('list'); // list, create, select-ngo
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [items, setItems] = useState([
        { name: '', quantity: '', unit: 'kg', foodType: 'cooked_veg', timePrepared: '', storageCondition: 'room_temperature' }
    ]);
    // After listing surplus — ML results + NGO options
    const [classificationResult, setClassificationResult] = useState(null);
    const [suggestedNGOs, setSuggestedNGOs] = useState([]);
    const [currentListingId, setCurrentListingId] = useState(null);
    const [selectingNgo, setSelectingNgo] = useState(null);

    useEffect(() => { loadListings(); }, []);

    const loadListings = () => {
        api.get('/kitchen/surplus')
            .then(res => setListings(res.data.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const addItem = () => {
        setItems([...items, { name: '', quantity: '', unit: 'kg', foodType: 'cooked_veg', timePrepared: '', storageCondition: 'room_temperature' }]);
    };
    const removeItem = (i) => { if (items.length > 1) setItems(items.filter((_, idx) => idx !== i)); };
    const updateItem = (i, field, value) => {
        const u = [...items]; u[i][field] = value; setItems(u);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const payload = {
                foodItems: items.map(i => ({
                    ...i,
                    quantity: parseFloat(i.quantity) || 0,
                    timePrepared: new Date(i.timePrepared).toISOString(),
                })),
            };
            const res = await api.post('/kitchen/surplus', payload);
            setClassificationResult(res.data.classification);
            setSuggestedNGOs(res.data.suggestedNGOs || []);
            setCurrentListingId(res.data.data._id);
            setMode('select-ngo');
            toast.success(`Listed! Safety: ${res.data.classification.label}`);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to list surplus');
        } finally {
            setSubmitting(false);
        }
    };

    const selectNGO = async (ngo) => {
        setSelectingNgo(ngo._id);
        try {
            await api.patch(`/kitchen/surplus/${currentListingId}/select-ngo`, {
                ngoId: ngo._id,
                distance: ngo.distance,
            });
            toast.success(`Matched with ${ngo.organization || ngo.name}! Notification sent.`);
            setMode('list');
            setClassificationResult(null);
            setSuggestedNGOs([]);
            setItems([{ name: '', quantity: '', unit: 'kg', foodType: 'cooked_veg', timePrepared: '', storageCondition: 'room_temperature' }]);
            loadListings();
        } catch (err) {
            toast.error('Failed to select NGO');
        } finally {
            setSelectingNgo(null);
        }
    };

    const confirmMatch = async (id) => {
        try {
            await api.patch(`/kitchen/surplus/${id}/confirm`);
            toast.success('Pickup confirmed!');
            loadListings();
        } catch { toast.error('Failed to confirm'); }
    };

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

    return (
        <div className="page-form">
            <div className="page-header">
                <h1>📦 Surplus Food</h1>
                {mode !== 'select-ngo' && (
                    <button className="btn-primary" onClick={() => setMode(mode === 'list' ? 'create' : 'list')}>
                        {mode === 'list' ? <><FiPlus /> List New Surplus</> : 'View Listings'}
                    </button>
                )}
            </div>

            {/* ─── CREATE FORM ─── */}
            {mode === 'create' && (
                <form onSubmit={handleSubmit} className="card">
                    <h3 className="section-title">Add Surplus Food Items</h3>
                    {items.map((item, idx) => (
                        <div key={idx} className="surplus-form-item">
                            <div className="form-row">
                                <div className="form-group flex-2">
                                    <label>Food Name</label>
                                    <input type="text" value={item.name} onChange={(e) => updateItem(idx, 'name', e.target.value)} placeholder="e.g. Rice, Paneer curry" required />
                                </div>
                                <div className="form-group">
                                    <label>Quantity</label>
                                    <input type="number" step="0.1" min="0" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label>Unit</label>
                                    <select value={item.unit} onChange={(e) => updateItem(idx, 'unit', e.target.value)}>
                                        <option value="kg">kg</option><option value="liters">liters</option><option value="plates">plates</option><option value="servings">servings</option><option value="pieces">pieces</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Food Type</label>
                                    <select value={item.foodType} onChange={(e) => updateItem(idx, 'foodType', e.target.value)}>
                                        <option value="cooked_veg">Cooked Veg</option><option value="cooked_nonveg">Cooked Non-Veg</option><option value="raw_veg">Raw Veg</option><option value="raw_nonveg">Raw Non-Veg</option>
                                        <option value="dairy">Dairy</option><option value="bakery">Bakery</option><option value="fruits">Fruits</option><option value="beverages">Beverages</option><option value="other">Other</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Time Prepared</label>
                                    <input type="datetime-local" value={item.timePrepared} onChange={(e) => updateItem(idx, 'timePrepared', e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label>Storage</label>
                                    <select value={item.storageCondition} onChange={(e) => updateItem(idx, 'storageCondition', e.target.value)}>
                                        <option value="room_temperature">Room Temperature</option><option value="refrigerated">Refrigerated</option><option value="frozen">Frozen</option><option value="hot_held">Hot Held</option>
                                    </select>
                                </div>
                                <button type="button" className="btn-icon btn-danger" onClick={() => removeItem(idx)}><FiTrash2 /></button>
                            </div>
                        </div>
                    ))}
                    <button type="button" className="btn-secondary" onClick={addItem}><FiPlus /> Add Item</button>
                    <div className="form-actions">
                        <button type="submit" className="btn-primary" disabled={submitting}>
                            {submitting ? 'Classifying & Listing...' : <><FiSend /> Classify & List Surplus</>}
                        </button>
                    </div>
                </form>
            )}

            {/* ─── ML CLASSIFICATION + NGO SELECTION ─── */}
            {mode === 'select-ngo' && classificationResult && (
                <div>
                    {/* ML Classification Card */}
                    <div className="card">
                        <h3 className="card-title"><FiShield /> AI Safety Classification</h3>
                        <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: 16 }}>Model: {classificationResult.modelVersion || 'v2-weighted-scoring'}</p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                            <span style={{ fontSize: '2rem' }}>{SAFETY_ICONS[classificationResult.status]}</span>
                            <div>
                                <h2 style={{ color: SAFETY_COLORS[classificationResult.status], margin: 0, fontSize: '1.2rem' }}>
                                    {classificationResult.label}
                                </h2>
                                <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0 }}>{classificationResult.reason}</p>
                            </div>
                        </div>

                        {/* Safety Score Bar */}
                        {classificationResult.safetyScore !== undefined && (
                            <div style={{ marginBottom: 16 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: 4 }}>
                                    <span>Safety Score</span>
                                    <span>{(classificationResult.safetyScore * 100).toFixed(1)}% (Confidence: {classificationResult.confidence}%)</span>
                                </div>
                                <div style={{ background: '#f1f5f9', borderRadius: 8, height: 12, overflow: 'hidden' }}>
                                    <div style={{ width: `${classificationResult.safetyScore * 100}%`, height: '100%', borderRadius: 8, background: `linear-gradient(90deg, #ef4444, #f59e0b, #22c55e)`, transition: 'width 0.5s' }} />
                                </div>
                            </div>
                        )}

                        {/* Probability Distribution */}
                        {classificationResult.probabilities && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
                                {Object.entries(classificationResult.probabilities).map(([key, value]) => (
                                    <div key={key} style={{ textAlign: 'center', padding: '10px 6px', background: '#f8fafc', borderRadius: 8, border: `2px solid ${classificationResult.status === key ? SAFETY_COLORS[key] : '#e2e8f0'}` }}>
                                        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: SAFETY_COLORS[key] }}>{value}%</div>
                                        <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', fontWeight: 700, color: '#94a3b8' }}>{key}</div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Factors */}
                        {classificationResult.factors && (
                            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                                <strong>Classification Factors:</strong>
                                <div style={{ display: 'flex', gap: 12, marginTop: 6, flexWrap: 'wrap' }}>
                                    <span>⏱ Time Decay: {classificationResult.factors.timeDecay}</span>
                                    <span>🍽 Food Risk: {classificationResult.factors.foodTypeRisk}</span>
                                    <span>❄️ Storage: {classificationResult.factors.storageQuality}</span>
                                    <span>🌡 Environment: {classificationResult.factors.environmental}</span>
                                    <span>⏳ Half-life: {classificationResult.factors.effectiveHalfLifeHours}h</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* NGO Selection */}
                    <div className="card">
                        <h3 className="card-title"><FiUsers /> Select an NGO for Pickup</h3>
                        <p className="card-subtitle">Choose from nearby NGOs sorted by distance. A notification will be sent to the selected NGO.</p>
                        {suggestedNGOs.length === 0 ? (
                            <div className="empty-state" style={{ padding: 24, textAlign: 'center', color: '#94a3b8' }}>
                                <p>No NGOs found nearby. The surplus is listed and NGOs can still discover it.</p>
                                <button className="btn-secondary" style={{ marginTop: 12 }} onClick={() => { setMode('list'); loadListings(); }}>Go to Listings</button>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {suggestedNGOs.map(ngo => (
                                    <div key={ngo._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0', transition: 'all 0.2s' }}>
                                        <div>
                                            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0, color: '#1e293b' }}>{ngo.organization || ngo.name}</h4>
                                            <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '2px 0 0', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                                                <span><FiMapPin style={{ verticalAlign: 'middle' }} /> {ngo.distance} km away{ngo.city ? ` · ${ngo.city}` : ''}</span>
                                                {ngo.capacity > 0 && <span>📦 Capacity: {ngo.capacity} meals/day</span>}
                                                {ngo.phone && <span><FiPhone style={{ verticalAlign: 'middle' }} /> {ngo.phone}</span>}
                                            </p>
                                        </div>
                                        <button
                                            className="btn-primary btn-sm"
                                            disabled={selectingNgo === ngo._id}
                                            onClick={() => selectNGO(ngo)}
                                        >
                                            {selectingNgo === ngo._id ? 'Sending...' : '✅ Select'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <button className="btn-secondary" style={{ marginTop: 12 }} onClick={() => { setMode('list'); loadListings(); }}>
                        Skip — List Without Matching
                    </button>
                </div>
            )}

            {/* ─── LISTINGS ─── */}
            {mode === 'list' && (
                <div className="surplus-listings">
                    {listings.length === 0 ? (
                        <div className="empty-state card">
                            <p>🍃 No surplus listings yet. Start by listing surplus food to help those in need!</p>
                        </div>
                    ) : listings.map(s => (
                        <div key={s._id} className="card surplus-listing-card">
                            <div className="surplus-card-header">
                                <div className="safety-info">
                                    {SAFETY_ICONS[s.safetyStatus]}
                                    <span className={`safety-badge safety-${s.safetyStatus}`}>{s.classificationDetails?.label || s.safetyStatus}</span>
                                    {s.classificationDetails?.confidence && (
                                        <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginLeft: 6 }}>
                                            {s.classificationDetails.confidence}% confidence
                                        </span>
                                    )}
                                </div>
                                <span className={`status-badge status-${s.status}`}>{s.status.replace(/_/g, ' ')}</span>
                            </div>
                            <div className="surplus-card-body">
                                <p className="food-names">{s.foodItems?.map(i => `${i.name} (${i.quantity} ${i.unit})`).join(', ')}</p>
                                <p className="meta">Total: {s.totalQuantity} kg · {s.classificationDetails?.reason}</p>
                                {s.classificationDetails?.safetyScore !== undefined && (
                                    <p className="meta">🧠 ML Score: {(s.classificationDetails.safetyScore * 100).toFixed(1)}% · Model: {s.classificationDetails.modelVersion || 'v2'}</p>
                                )}
                                <p className="meta">Listed: {new Date(s.createdAt).toLocaleString()}</p>
                            </div>
                            {s.status === 'matched' && s.matchedNgoId && (
                                <div className="surplus-card-footer">
                                    <p>🤝 Matched with: <strong>{s.matchedNgoId.organization || s.matchedNgoId.name}</strong> ({s.matchedNgoDistance} km away)</p>
                                    <button className="btn-primary btn-sm" onClick={() => confirmMatch(s._id)}>✅ Confirm Pickup</button>
                                </div>
                            )}
                            {s.status === 'pending' && (
                                <div className="surplus-card-footer">
                                    <p style={{ color: '#f59e0b' }}>⏳ Awaiting NGO selection — no NGO matched yet</p>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
