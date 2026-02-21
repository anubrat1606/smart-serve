import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiSave, FiEdit3, FiCheckCircle, FiClock, FiAlertCircle, FiSlash, FiMapPin, FiPhone, FiUsers, FiShield, FiStar, FiList, FiClipboard } from 'react-icons/fi';

const SAFETY_ICONS = { safe: <FiCheckCircle />, urgent: <FiClock />, unsafe: <FiAlertCircle />, spoiled: <FiSlash /> };
const SAFETY_COLORS = { safe: '#16a34a', urgent: '#f59e0b', unsafe: '#ef4444', spoiled: '#6b7280' };

export default function FoodLogForm() {
    const navigate = useNavigate();
    const [tab, setTab] = useState('log'); // 'menu', 'log', 'surplus'

    // Menu template state
    const [templates, setTemplates] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [templateName, setTemplateName] = useState('');
    const [templateItems, setTemplateItems] = useState([
        { name: '', unit: 'kg', foodType: 'cooked_veg', costPerUnit: '', defaultQuantity: '', storageCondition: 'room_temperature' },
    ]);
    const [editingTemplate, setEditingTemplate] = useState(null);
    const [savingTemplate, setSavingTemplate] = useState(false);

    // Daily log state
    const [mealType, setMealType] = useState('lunch');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [logItems, setLogItems] = useState([]);
    const [logging, setLogging] = useState(false);

    // Surplus result state (after saving log)
    const [surplusResult, setSurplusResult] = useState(null);
    const [selectingNgo, setSelectingNgo] = useState(null);

    const [loadingTemplates, setLoadingTemplates] = useState(true);

    useEffect(() => { loadTemplates(); }, []);

    const loadTemplates = async () => {
        try {
            const res = await api.get('/kitchen/menu-templates');
            setTemplates(res.data.data);
            // Auto-select default template
            const defaultTpl = res.data.data.find(t => t.isDefault);
            if (defaultTpl) loadTemplateItems(defaultTpl);
        } catch (e) { console.error(e); }
        finally { setLoadingTemplates(false); }
    };

    const loadTemplateItems = (template) => {
        setSelectedTemplate(template);
        setLogItems(template.items.map(item => ({
            name: item.name,
            quantityCooked: item.defaultQuantity || '',
            quantityLeftover: '0',
            unit: item.unit,
            costPerUnit: item.costPerUnit || '',
            foodType: item.foodType || 'cooked_veg',
            storageCondition: item.storageCondition || 'room_temperature',
        })));
    };

    // ─── TEMPLATE MANAGEMENT ─────────────────────
    const addTemplateItem = () => {
        setTemplateItems([...templateItems, { name: '', unit: 'kg', foodType: 'cooked_veg', costPerUnit: '', defaultQuantity: '', storageCondition: 'room_temperature' }]);
    };
    const removeTemplateItem = (i) => { if (templateItems.length > 1) setTemplateItems(templateItems.filter((_, idx) => idx !== i)); };
    const updateTemplateItem = (i, field, val) => {
        const u = [...templateItems]; u[i][field] = val; setTemplateItems(u);
    };

    const saveTemplate = async (e) => {
        e.preventDefault();
        setSavingTemplate(true);
        try {
            const payload = {
                name: templateName,
                items: templateItems.map(i => ({
                    ...i,
                    costPerUnit: parseFloat(i.costPerUnit) || 0,
                    defaultQuantity: parseFloat(i.defaultQuantity) || 0,
                })),
                isDefault: templates.length === 0, // first template is default
            };
            if (editingTemplate) {
                await api.put(`/kitchen/menu-template/${editingTemplate._id}`, payload);
                toast.success('Template updated!');
            } else {
                await api.post('/kitchen/menu-template', payload);
                toast.success('Menu template saved!');
            }
            setEditingTemplate(null);
            setTemplateName('');
            setTemplateItems([{ name: '', unit: 'kg', foodType: 'cooked_veg', costPerUnit: '', defaultQuantity: '', storageCondition: 'room_temperature' }]);
            loadTemplates();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save template');
        } finally { setSavingTemplate(false); }
    };

    const editTemplate = (tpl) => {
        setEditingTemplate(tpl);
        setTemplateName(tpl.name);
        setTemplateItems(tpl.items.map(i => ({
            name: i.name, unit: i.unit, foodType: i.foodType,
            costPerUnit: i.costPerUnit || '', defaultQuantity: i.defaultQuantity || '',
            storageCondition: i.storageCondition || 'room_temperature',
        })));
        setTab('menu');
    };

    const deleteTemplate = async (id) => {
        if (!window.confirm('Delete this template?')) return;
        try {
            await api.delete(`/kitchen/menu-template/${id}`);
            toast.success('Template deleted');
            loadTemplates();
        } catch { toast.error('Failed to delete'); }
    };

    const setAsDefault = async (tpl) => {
        try {
            await api.put(`/kitchen/menu-template/${tpl._id}`, { isDefault: true });
            toast.success(`"${tpl.name}" set as default`);
            loadTemplates();
        } catch { toast.error('Failed to set default'); }
    };

    // ─── DAILY LOG ─────────────────────────────────
    const updateLogItem = (i, field, val) => {
        const u = [...logItems]; u[i][field] = val; setLogItems(u);
    };

    const addLogItem = () => {
        setLogItems([...logItems, { name: '', quantityCooked: '', quantityLeftover: '0', unit: 'kg', costPerUnit: '', foodType: 'cooked_veg', storageCondition: 'room_temperature' }]);
    };
    const removeLogItem = (i) => { if (logItems.length > 1) setLogItems(logItems.filter((_, idx) => idx !== i)); };

    const submitLog = async (e) => {
        e.preventDefault();
        setLogging(true);
        try {
            const payload = {
                date,
                mealType,
                items: logItems.map(i => ({
                    name: i.name,
                    quantityCooked: parseFloat(i.quantityCooked) || 0,
                    quantityLeftover: parseFloat(i.quantityLeftover) || 0,
                    unit: i.unit,
                    costPerUnit: parseFloat(i.costPerUnit) || 0,
                    foodType: i.foodType,
                    storageCondition: i.storageCondition,
                })),
            };
            const res = await api.post('/kitchen/food-log', payload);
            toast.success('Food log saved!');

            if (res.data.surplus) {
                setSurplusResult(res.data.surplus);
                setTab('surplus');
            } else {
                toast('No leftovers — great job! 🎉');
                navigate('/kitchen');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save log');
        } finally { setLogging(false); }
    };

    // ─── NGO SELECTION ─────────────────────────────
    const selectNGO = async (ngo) => {
        if (!surplusResult?.listing?._id) return;
        setSelectingNgo(ngo._id);
        try {
            await api.patch(`/kitchen/surplus/${surplusResult.listing._id}/select-ngo`, {
                ngoId: ngo._id,
                distance: ngo.distance,
            });
            toast.success(`Matched with ${ngo.organization || ngo.name}!`);
            navigate('/kitchen');
        } catch { toast.error('Failed to select NGO'); }
        finally { setSelectingNgo(null); }
    };

    if (loadingTemplates) return <div className="loading-screen"><div className="spinner"></div></div>;

    return (
        <div className="page-form">
            <div className="page-header">
                <h1>📋 Daily Food Log</h1>
                <p className="subtitle">Manage your menu, log daily production, and auto-detect surplus</p>
            </div>

            {/* Tab Navigation */}
            <div className="tab-nav">
                <button className={`tab-btn ${tab === 'menu' ? 'active' : ''}`} onClick={() => setTab('menu')}>
                    <FiList /> My Menu
                </button>
                <button className={`tab-btn ${tab === 'log' ? 'active' : ''}`} onClick={() => setTab('log')}>
                    <FiClipboard /> Daily Log
                </button>
                {surplusResult && (
                    <button className={`tab-btn ${tab === 'surplus' ? 'active' : ''}`} onClick={() => setTab('surplus')}>
                        <FiShield /> Today's Surplus
                    </button>
                )}
            </div>

            {/* ═══ TAB 1: MY MENU ═══ */}
            {tab === 'menu' && (
                <div>
                    {/* Saved Templates */}
                    {templates.length > 0 && !editingTemplate && (
                        <div className="card" style={{ marginBottom: 20 }}>
                            <h3 className="card-title">📑 Saved Menu Templates</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {templates.map(tpl => (
                                    <div key={tpl._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', background: tpl.isDefault ? '#f0fdf4' : '#f8fafc', borderRadius: 12, border: `1px solid ${tpl.isDefault ? '#86efac' : '#e2e8f0'}` }}>
                                        <div>
                                            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>
                                                {tpl.isDefault && <FiStar style={{ color: '#f59e0b', verticalAlign: 'middle', marginRight: 4 }} />}
                                                {tpl.name}
                                            </h4>
                                            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                                                {tpl.items.length} items · {tpl.isDefault ? '⭐ Default' : 'Tap ⭐ to set default'}
                                            </p>
                                        </div>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            {!tpl.isDefault && (
                                                <button className="btn-icon" onClick={() => setAsDefault(tpl)} title="Set as default">
                                                    <FiStar />
                                                </button>
                                            )}
                                            <button className="btn-icon" onClick={() => { loadTemplateItems(tpl); setTab('log'); }} title="Use for today's log">
                                                <FiClipboard />
                                            </button>
                                            <button className="btn-icon" onClick={() => editTemplate(tpl)} title="Edit">
                                                <FiEdit3 />
                                            </button>
                                            <button className="btn-icon btn-danger" onClick={() => deleteTemplate(tpl._id)} title="Delete">
                                                <FiTrash2 />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Add/Edit Template Form */}
                    <form onSubmit={saveTemplate} className="card">
                        <h3 className="section-title">{editingTemplate ? `✏️ Edit: ${editingTemplate.name}` : '➕ Create New Menu Template'}</h3>
                        <div className="form-group" style={{ marginBottom: 16 }}>
                            <label>Template Name</label>
                            <input type="text" value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="e.g. Monday Menu, Standard Menu" required />
                        </div>

                        <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b', marginBottom: 8 }}>Menu Items</h4>
                        {templateItems.map((item, idx) => (
                            <div key={idx} className="item-row">
                                <div className="form-group flex-2">
                                    <label>Name</label>
                                    <input type="text" value={item.name} onChange={(e) => updateTemplateItem(idx, 'name', e.target.value)} placeholder="e.g. Rice" required />
                                </div>
                                <div className="form-group">
                                    <label>Default Qty</label>
                                    <input type="number" step="0.1" min="0" value={item.defaultQuantity} onChange={(e) => updateTemplateItem(idx, 'defaultQuantity', e.target.value)} placeholder="0" />
                                </div>
                                <div className="form-group">
                                    <label>Unit</label>
                                    <select value={item.unit} onChange={(e) => updateTemplateItem(idx, 'unit', e.target.value)}>
                                        <option value="kg">kg</option><option value="liters">liters</option><option value="plates">plates</option><option value="servings">servings</option><option value="pieces">pieces</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Type</label>
                                    <select value={item.foodType} onChange={(e) => updateTemplateItem(idx, 'foodType', e.target.value)}>
                                        <option value="cooked_veg">Cooked Veg</option><option value="cooked_nonveg">Cooked Non-Veg</option><option value="raw_veg">Raw Veg</option>
                                        <option value="dairy">Dairy</option><option value="bakery">Bakery</option><option value="fruits">Fruits</option><option value="other">Other</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>₹/unit</label>
                                    <input type="number" step="0.5" min="0" value={item.costPerUnit} onChange={(e) => updateTemplateItem(idx, 'costPerUnit', e.target.value)} placeholder="0" />
                                </div>
                                <div className="form-group">
                                    <label>Storage</label>
                                    <select value={item.storageCondition} onChange={(e) => updateTemplateItem(idx, 'storageCondition', e.target.value)}>
                                        <option value="room_temperature">Room Temp</option><option value="refrigerated">Fridge</option><option value="frozen">Frozen</option><option value="hot_held">Hot Held</option>
                                    </select>
                                </div>
                                <button type="button" className="btn-icon btn-danger" onClick={() => removeTemplateItem(idx)}><FiTrash2 /></button>
                            </div>
                        ))}
                        <button type="button" className="btn-secondary" onClick={addTemplateItem}><FiPlus /> Add Item</button>
                        <div className="form-actions">
                            {editingTemplate && <button type="button" className="btn-secondary" onClick={() => { setEditingTemplate(null); setTemplateName(''); setTemplateItems([{ name: '', unit: 'kg', foodType: 'cooked_veg', costPerUnit: '', defaultQuantity: '', storageCondition: 'room_temperature' }]); }}>Cancel</button>}
                            <button type="submit" className="btn-primary" disabled={savingTemplate}>
                                {savingTemplate ? 'Saving...' : <><FiSave /> {editingTemplate ? 'Update Template' : 'Save Template'}</>}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* ═══ TAB 2: DAILY LOG ═══ */}
            {tab === 'log' && (
                <div>
                    {/* Template selector */}
                    {templates.length > 0 && (
                        <div className="card" style={{ marginBottom: 16, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>Template:</span>
                                {templates.map(tpl => (
                                    <button key={tpl._id}
                                        className={`btn-chip ${selectedTemplate?._id === tpl._id ? 'active' : ''}`}
                                        onClick={() => loadTemplateItems(tpl)}
                                    >
                                        {tpl.isDefault && '⭐ '}{tpl.name}
                                    </button>
                                ))}
                            </div>
                            {!selectedTemplate && (
                                <span style={{ fontSize: '0.78rem', color: '#f59e0b' }}>👆 Select a template or create one in "My Menu"</span>
                            )}
                        </div>
                    )}

                    {templates.length === 0 && (
                        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
                            <p style={{ fontWeight: 600, marginBottom: 12 }}>📝 No menu templates yet!</p>
                            <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: 16 }}>Create a menu template first — you'll only do this once. After that, just edit quantities daily.</p>
                            <button className="btn-primary" onClick={() => setTab('menu')}><FiPlus /> Create Menu Template</button>
                        </div>
                    )}

                    {logItems.length > 0 && (
                        <form onSubmit={submitLog} className="card">
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Date</label>
                                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label>Meal</label>
                                    <select value={mealType} onChange={(e) => setMealType(e.target.value)}>
                                        <option value="breakfast">🌅 Breakfast</option><option value="lunch">☀️ Lunch</option>
                                        <option value="dinner">🌙 Dinner</option><option value="snack">🍪 Snack</option>
                                    </select>
                                </div>
                            </div>

                            <h3 className="section-title">Food Items — Edit Quantities</h3>
                            <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: 12 }}>
                                Pre-filled from "{selectedTemplate?.name || 'template'}". Edit cooked & leftover amounts.
                            </p>

                            {logItems.map((item, idx) => (
                                <div key={idx} className="item-row">
                                    <div className="form-group flex-2">
                                        <label>Item</label>
                                        <input type="text" value={item.name} onChange={(e) => updateLogItem(idx, 'name', e.target.value)} placeholder="Item name" required />
                                    </div>
                                    <div className="form-group">
                                        <label>Cooked</label>
                                        <input type="number" step="0.1" min="0" value={item.quantityCooked} onChange={(e) => updateLogItem(idx, 'quantityCooked', e.target.value)} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Leftover</label>
                                        <input type="number" step="0.1" min="0" value={item.quantityLeftover} onChange={(e) => updateLogItem(idx, 'quantityLeftover', e.target.value)} required style={{
                                            borderColor: parseFloat(item.quantityLeftover) > 0 ? '#f59e0b' : undefined,
                                        }} />
                                    </div>
                                    <div className="form-group">
                                        <label>Unit</label>
                                        <select value={item.unit} onChange={(e) => updateLogItem(idx, 'unit', e.target.value)}>
                                            <option value="kg">kg</option><option value="liters">liters</option><option value="plates">plates</option><option value="servings">servings</option><option value="pieces">pieces</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>₹/unit</label>
                                        <input type="number" step="0.5" min="0" value={item.costPerUnit} onChange={(e) => updateLogItem(idx, 'costPerUnit', e.target.value)} />
                                    </div>
                                    <button type="button" className="btn-icon btn-danger" onClick={() => removeLogItem(idx)}><FiTrash2 /></button>
                                </div>
                            ))}

                            <button type="button" className="btn-secondary" onClick={addLogItem}><FiPlus /> Add Item</button>

                            {/* Summary */}
                            <div style={{ marginTop: 16, padding: '12px 16px', background: '#f8fafc', borderRadius: 10, fontSize: '0.82rem', color: '#64748b' }}>
                                <strong>Summary:</strong> {logItems.length} items · {logItems.reduce((s, i) => s + (parseFloat(i.quantityCooked) || 0), 0).toFixed(1)} kg cooked · {logItems.reduce((s, i) => s + (parseFloat(i.quantityLeftover) || 0), 0).toFixed(1)} kg leftover
                                {logItems.some(i => parseFloat(i.quantityLeftover) > 0) && (
                                    <span style={{ color: '#f59e0b', marginLeft: 8 }}>⚠️ Items with leftover will auto-create surplus listing</span>
                                )}
                            </div>

                            <div className="form-actions">
                                <button type="submit" className="btn-primary" disabled={logging}>
                                    {logging ? 'Saving & classifying...' : <><FiSave /> Save Log & Auto-Detect Surplus</>}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            )}

            {/* ═══ TAB 3: TODAY'S SURPLUS ═══ */}
            {tab === 'surplus' && surplusResult && (
                <div>
                    {/* ML Classification */}
                    <div className="card">
                        <h3 className="card-title"><FiShield /> AI Safety Classification</h3>
                        <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: 16 }}>
                            Model: {surplusResult.classification?.modelVersion || 'v2-weighted-scoring'}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                            <span style={{ fontSize: '2rem' }}>{SAFETY_ICONS[surplusResult.classification.status]}</span>
                            <div>
                                <h2 style={{ color: SAFETY_COLORS[surplusResult.classification.status], margin: 0, fontSize: '1.2rem' }}>
                                    {surplusResult.classification.label}
                                </h2>
                                <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0 }}>
                                    {surplusResult.classification.reason}
                                </p>
                            </div>
                        </div>

                        {surplusResult.classification.safetyScore !== undefined && (
                            <div style={{ marginBottom: 16 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: 4 }}>
                                    <span>Safety Score</span>
                                    <span>{(surplusResult.classification.safetyScore * 100).toFixed(1)}%
                                        {surplusResult.classification.confidence && ` (Confidence: ${surplusResult.classification.confidence}%)`}
                                    </span>
                                </div>
                                <div style={{ background: '#f1f5f9', borderRadius: 8, height: 12, overflow: 'hidden' }}>
                                    <div style={{ width: `${surplusResult.classification.safetyScore * 100}%`, height: '100%', borderRadius: 8, background: `linear-gradient(90deg, #ef4444, #f59e0b, #22c55e)`, transition: 'width 0.5s' }} />
                                </div>
                            </div>
                        )}

                        {surplusResult.classification.probabilities && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
                                {Object.entries(surplusResult.classification.probabilities).map(([key, value]) => (
                                    <div key={key} style={{ textAlign: 'center', padding: '10px 6px', background: '#f8fafc', borderRadius: 8, border: `2px solid ${surplusResult.classification.status === key ? SAFETY_COLORS[key] : '#e2e8f0'}` }}>
                                        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: SAFETY_COLORS[key] }}>{value}%</div>
                                        <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', fontWeight: 700, color: '#94a3b8' }}>{key}</div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <p style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            📦 Surplus items: {surplusResult.listing.foodItems?.map(i => `${i.name} (${i.quantity} ${i.unit})`).join(', ')}
                        </p>
                    </div>

                    {/* NGO Selection */}
                    <div className="card">
                        <h3 className="card-title"><FiUsers /> Select an NGO for Pickup</h3>
                        <p className="card-subtitle">Choose from nearby NGOs. A notification will be sent to the selected NGO.</p>

                        {(!surplusResult.suggestedNGOs || surplusResult.suggestedNGOs.length === 0) ? (
                            <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8' }}>
                                <p>No NGOs found nearby. The surplus is listed and NGOs can discover it.</p>
                                <button className="btn-secondary" style={{ marginTop: 12 }} onClick={() => navigate('/kitchen')}>Go to Dashboard</button>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {surplusResult.suggestedNGOs.map(ngo => (
                                    <div key={ngo._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                                        <div>
                                            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0 }}>{ngo.organization || ngo.name}</h4>
                                            <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '2px 0 0', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                                                <span><FiMapPin style={{ verticalAlign: 'middle' }} /> {ngo.distance} km{ngo.city ? ` · ${ngo.city}` : ''}</span>
                                                {ngo.capacity > 0 && <span>📦 {ngo.capacity} meals/day</span>}
                                                {ngo.phone && <span><FiPhone style={{ verticalAlign: 'middle' }} /> {ngo.phone}</span>}
                                            </p>
                                        </div>
                                        <button className="btn-primary btn-sm" disabled={selectingNgo === ngo._id} onClick={() => selectNGO(ngo)}>
                                            {selectingNgo === ngo._id ? 'Sending...' : '✅ Select'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <button className="btn-secondary" style={{ marginTop: 12 }} onClick={() => navigate('/kitchen')}>
                        Skip — Go to Dashboard
                    </button>
                </div>
            )}
        </div>
    );
}
