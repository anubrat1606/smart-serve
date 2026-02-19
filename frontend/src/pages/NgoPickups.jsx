import { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FiClock, FiTruck, FiCheckCircle, FiCamera } from 'react-icons/fi';

export default function NgoPickups() {
    const [pickups, setPickups] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadPickups(); }, []);

    const loadPickups = () => {
        api.get('/ngo/dashboard')
            .then(res => {
                const all = [...(res.data.data.activePickups || []), ...(res.data.data.recentDeliveries || [])];
                setPickups(all);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const updateStatus = async (pickupId, status) => {
        try {
            await api.patch(`/ngo/pickup/${pickupId}/status`, { status });
            toast.success(`Status updated!`);
            loadPickups();
        } catch (err) { toast.error('Failed'); }
    };

    const uploadProof = async (pickupId, file) => {
        try {
            const formData = new FormData();
            formData.append('photo', file);
            await api.post(`/ngo/pickup/${pickupId}/proof`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            toast.success('Proof uploaded & delivery confirmed!');
            loadPickups();
        } catch (err) { toast.error('Upload failed'); }
    };

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

    return (
        <div className="dashboard">
            <div className="page-header">
                <h1>📋 My Pickups</h1>
                <p className="subtitle">Manage your food pickup assignments</p>
            </div>

            {pickups.length === 0 ? (
                <div className="empty-state card"><p>No pickups yet. Accept surplus from the Nearby Food page.</p></div>
            ) : (
                <div className="pickup-list">
                    {pickups.map(p => (
                        <div key={p._id} className="card pickup-card">
                            <div className="pickup-card-header">
                                <span className={`status-badge status-${p.status}`}>{p.status.replace(/_/g, ' ')}</span>
                                <span className="meta"><FiClock /> {new Date(p.createdAt).toLocaleString()}</span>
                            </div>
                            <div className="pickup-card-body">
                                <p><strong>Kitchen:</strong> {p.kitchenId?.organization || p.kitchenId?.name}</p>
                                <p>📍 {p.kitchenId?.address?.street}, {p.kitchenId?.address?.city}</p>
                                {p.surplusId && <p>📦 {p.surplusId.totalQuantity} kg — {p.surplusId.foodItems?.map(i => i.name).join(', ')}</p>}
                                {p.volunteerName && <p>👤 Volunteer: {p.volunteerName}</p>}
                                {p.photoProofUrl && <p>📸 <a href={`http://localhost:5001${p.photoProofUrl}`} target="_blank" rel="noreferrer">View Proof</a></p>}
                            </div>
                            <div className="pickup-card-actions">
                                {p.status === 'accepted' && (
                                    <button className="btn-secondary btn-sm" onClick={() => updateStatus(p._id, 'on_the_way')}>
                                        <FiTruck /> On the Way
                                    </button>
                                )}
                                {p.status === 'on_the_way' && (
                                    <button className="btn-secondary btn-sm" onClick={() => updateStatus(p._id, 'collected')}>
                                        📦 Collected
                                    </button>
                                )}
                                {p.status === 'collected' && (
                                    <div className="proof-upload">
                                        <label className="btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                                            <FiCamera /> Upload Proof & Deliver
                                            <input type="file" accept="image/*" hidden onChange={(e) => {
                                                if (e.target.files[0]) uploadProof(p._id, e.target.files[0]);
                                            }} />
                                        </label>
                                        <button className="btn-secondary btn-sm" onClick={() => updateStatus(p._id, 'delivered')}>
                                            <FiCheckCircle /> Mark Delivered
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
