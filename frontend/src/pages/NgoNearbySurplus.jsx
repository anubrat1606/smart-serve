import { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FiMapPin, FiClock, FiCheckCircle, FiAlertCircle, FiUser, FiPhone } from 'react-icons/fi';

export default function NgoNearbySurplus() {
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadNearby(); }, []);

    const loadNearby = () => {
        api.get('/ngo/surplus/nearby')
            .then(res => setListings(res.data.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const [volunteerModal, setVolunteerModal] = useState(null);
    const [volunteerName, setVolunteerName] = useState('');
    const [volunteerPhone, setVolunteerPhone] = useState('');

    const acceptPickup = async (surplusId) => {
        try {
            await api.post(`/ngo/pickup/${surplusId}/accept`, { volunteerName, volunteerPhone });
            toast.success('Pickup accepted!');
            setVolunteerModal(null);
            setVolunteerName('');
            setVolunteerPhone('');
            loadNearby();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to accept');
        }
    };

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

    return (
        <div className="dashboard">
            <div className="page-header">
                <h1>🍲 Nearby Surplus Food</h1>
                <p className="subtitle">Available surplus from kitchens near you</p>
            </div>

            {listings.length === 0 ? (
                <div className="empty-state card">
                    <p>🍃 No surplus food available nearby right now. Check back soon!</p>
                </div>
            ) : (
                <div className="surplus-grid">
                    {listings.map(s => (
                        <div key={s._id} className="card surplus-nearby-card">
                            <div className="surplus-card-header">
                                <span className={`safety-badge safety-${s.safetyStatus}`}>
                                    {s.safetyStatus === 'safe' ? <FiCheckCircle /> : <FiAlertCircle />}
                                    {s.safetyStatus === 'safe' ? ' Safe & Fresh' : ' Urgent'}
                                </span>
                                {s.distanceKm !== null && (
                                    <span className="distance-badge"><FiMapPin /> {s.distanceKm} km</span>
                                )}
                            </div>

                            <div className="surplus-card-body">
                                <h3>{s.foodItems?.map(i => i.name).join(', ')}</h3>
                                <div className="surplus-meta">
                                    <p>📦 {s.totalQuantity} kg total</p>
                                    <p><FiClock /> Listed {new Date(s.createdAt).toLocaleString()}</p>
                                    <p>🏢 {s.kitchenId?.organization || s.kitchenId?.name}</p>
                                    {s.kitchenId?.address && (
                                        <p><FiMapPin /> {s.kitchenId.address.street}, {s.kitchenId.address.city}</p>
                                    )}
                                    {s.kitchenId?.phone && <p><FiPhone /> {s.kitchenId.phone}</p>}
                                </div>
                                <div className="food-items-list">
                                    {s.foodItems?.map((item, i) => (
                                        <span key={i} className="food-chip">{item.name} · {item.quantity} {item.unit} · {item.foodType.replace(/_/g, ' ')}</span>
                                    ))}
                                </div>
                            </div>

                            <div className="surplus-card-footer">
                                {volunteerModal === s._id ? (
                                    <div className="volunteer-form">
                                        <div className="form-group">
                                            <input type="text" placeholder="Volunteer name" value={volunteerName} onChange={e => setVolunteerName(e.target.value)} />
                                        </div>
                                        <div className="form-group">
                                            <input type="tel" placeholder="Volunteer phone" value={volunteerPhone} onChange={e => setVolunteerPhone(e.target.value)} />
                                        </div>
                                        <div className="form-row">
                                            <button className="btn-primary btn-sm" onClick={() => acceptPickup(s._id)}>Confirm Accept</button>
                                            <button className="btn-ghost btn-sm" onClick={() => setVolunteerModal(null)}>Cancel</button>
                                        </div>
                                    </div>
                                ) : (
                                    <button className="btn-primary btn-full" onClick={() => setVolunteerModal(s._id)}>
                                        🤝 Accept Pickup
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
