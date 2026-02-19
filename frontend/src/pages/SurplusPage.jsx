import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiSend, FiAlertCircle, FiCheckCircle, FiClock, FiSlash } from 'react-icons/fi';

const SAFETY_ICONS = { safe: <FiCheckCircle />, urgent: <FiClock />, unsafe: <FiAlertCircle />, spoiled: <FiSlash /> };

export default function SurplusPage() {
    const navigate = useNavigate();
    const [mode, setMode] = useState('list'); // list or create
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [items, setItems] = useState([
        { name: '', quantity: '', unit: 'kg', foodType: 'cooked_veg', timePrepared: '', storageCondition: 'room_temperature' }
    ]);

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
            const cls = res.data.classification;
            toast.success(`Listed! Safety: ${cls.label}`);
            setMode('list');
            setItems([{ name: '', quantity: '', unit: 'kg', foodType: 'cooked_veg', timePrepared: '', storageCondition: 'room_temperature' }]);
            loadListings();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to list surplus');
        } finally {
            setSubmitting(false);
        }
    };

    const confirmMatch = async (id) => {
        try {
            await api.patch(`/kitchen/surplus/${id}/confirm`);
            toast.success('Match confirmed!');
            loadListings();
        } catch (err) {
            toast.error('Failed to confirm');
        }
    };

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

    return (
        <div className="page-form">
            <div className="page-header">
                <h1>📦 Surplus Food</h1>
                <button className="btn-primary" onClick={() => setMode(mode === 'list' ? 'create' : 'list')}>
                    {mode === 'list' ? <><FiPlus /> List New Surplus</> : 'View Listings'}
                </button>
            </div>

            {mode === 'create' ? (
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
                            {submitting ? 'Classifying & Listing...' : <><FiSend /> List Surplus</>}
                        </button>
                    </div>
                </form>
            ) : (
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
                                </div>
                                <span className={`status-badge status-${s.status}`}>{s.status.replace(/_/g, ' ')}</span>
                            </div>
                            <div className="surplus-card-body">
                                <p className="food-names">{s.foodItems?.map(i => `${i.name} (${i.quantity} ${i.unit})`).join(', ')}</p>
                                <p className="meta">Total: {s.totalQuantity} kg · {s.classificationDetails?.reason}</p>
                                <p className="meta">Listed: {new Date(s.createdAt).toLocaleString()}</p>
                            </div>
                            {s.status === 'matched' && s.matchedNgoId && (
                                <div className="surplus-card-footer">
                                    <p>🤝 Matched with: <strong>{s.matchedNgoId.organization || s.matchedNgoId.name}</strong> ({s.matchedNgoDistance} km away)</p>
                                    <button className="btn-primary btn-sm" onClick={() => confirmMatch(s._id)}>✅ Confirm Pickup</button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
