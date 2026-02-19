import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiSave } from 'react-icons/fi';

export default function FoodLogForm() {
    const navigate = useNavigate();
    const [mealType, setMealType] = useState('lunch');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [items, setItems] = useState([
        { name: '', quantityCooked: '', quantityLeftover: '', unit: 'kg', costPerUnit: '' }
    ]);
    const [loading, setLoading] = useState(false);

    const addItem = () => {
        setItems([...items, { name: '', quantityCooked: '', quantityLeftover: '', unit: 'kg', costPerUnit: '' }]);
    };

    const removeItem = (index) => {
        if (items.length > 1) setItems(items.filter((_, i) => i !== index));
    };

    const updateItem = (index, field, value) => {
        const updated = [...items];
        updated[index][field] = value;
        setItems(updated);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const payload = {
                date,
                mealType,
                items: items.map(i => ({
                    ...i,
                    quantityCooked: parseFloat(i.quantityCooked) || 0,
                    quantityLeftover: parseFloat(i.quantityLeftover) || 0,
                    costPerUnit: parseFloat(i.costPerUnit) || 0,
                })),
            };
            await api.post('/kitchen/food-log', payload);
            toast.success('Food log saved successfully!');
            navigate('/kitchen');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-form">
            <div className="page-header">
                <h1>📋 Log Daily Food</h1>
                <p>Track what you cooked and leftovers to analyze waste patterns</p>
            </div>

            <form onSubmit={handleSubmit} className="card">
                <div className="form-row">
                    <div className="form-group">
                        <label>Date</label>
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label>Meal Type</label>
                        <select value={mealType} onChange={(e) => setMealType(e.target.value)}>
                            <option value="breakfast">🌅 Breakfast</option>
                            <option value="lunch">☀️ Lunch</option>
                            <option value="dinner">🌙 Dinner</option>
                            <option value="snack">🍪 Snack</option>
                        </select>
                    </div>
                </div>

                <h3 className="section-title">Food Items</h3>
                {items.map((item, idx) => (
                    <div key={idx} className="item-row">
                        <div className="form-group flex-2">
                            <label>Item Name</label>
                            <input type="text" value={item.name} onChange={(e) => updateItem(idx, 'name', e.target.value)} placeholder="e.g. Rice, Dal" required />
                        </div>
                        <div className="form-group">
                            <label>Cooked</label>
                            <input type="number" step="0.1" min="0" value={item.quantityCooked} onChange={(e) => updateItem(idx, 'quantityCooked', e.target.value)} placeholder="0" required />
                        </div>
                        <div className="form-group">
                            <label>Leftover</label>
                            <input type="number" step="0.1" min="0" value={item.quantityLeftover} onChange={(e) => updateItem(idx, 'quantityLeftover', e.target.value)} placeholder="0" required />
                        </div>
                        <div className="form-group">
                            <label>Unit</label>
                            <select value={item.unit} onChange={(e) => updateItem(idx, 'unit', e.target.value)}>
                                <option value="kg">kg</option>
                                <option value="liters">liters</option>
                                <option value="plates">plates</option>
                                <option value="servings">servings</option>
                                <option value="pieces">pieces</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>₹/unit</label>
                            <input type="number" step="0.5" min="0" value={item.costPerUnit} onChange={(e) => updateItem(idx, 'costPerUnit', e.target.value)} placeholder="0" />
                        </div>
                        <button type="button" className="btn-icon btn-danger" onClick={() => removeItem(idx)} title="Remove">
                            <FiTrash2 />
                        </button>
                    </div>
                ))}

                <button type="button" className="btn-secondary" onClick={addItem}>
                    <FiPlus /> Add Item
                </button>

                <div className="form-actions">
                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Saving...' : <><FiSave /> Save Food Log</>}
                    </button>
                </div>
            </form>
        </div>
    );
}
