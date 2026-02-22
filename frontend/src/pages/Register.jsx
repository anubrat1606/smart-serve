import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiUser, FiMail, FiLock, FiPhone, FiMapPin, FiUserPlus, FiNavigation, FiEye, FiEyeOff } from 'react-icons/fi';

const INDIAN_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
    'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim',
    'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
    'West Bengal', 'Delhi', 'Chandigarh', 'Jammu and Kashmir', 'Ladakh',
    'Puducherry', 'Andaman and Nicobar Islands', 'Dadra and Nagar Haveli',
    'Daman and Diu', 'Lakshadweep',
];

export default function Register() {
    const [form, setForm] = useState({
        name: '', email: '', password: '', confirmPassword: '', role: 'kitchen',
        organization: '', phone: '',
        street: '', city: '', state: '', pincode: '',
        latitude: '', longitude: '', capacity: '',
    });
    const [showPass, setShowPass] = useState(false);
    const [locLoading, setLocLoading] = useState(false);
    const [locStatus, setLocStatus] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

    /* ── Auto-fill location from browser geolocation ── */
    const fetchLocation = () => {
        if (!navigator.geolocation) {
            setLocStatus('Geolocation not supported by your browser');
            return;
        }
        setLocLoading(true);
        setLocStatus('Detecting your location...');
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const lat = pos.coords.latitude.toFixed(6);
                const lng = pos.coords.longitude.toFixed(6);
                setForm(prev => ({ ...prev, latitude: lat, longitude: lng }));

                /* Reverse-geocode via free Nominatim API */
                try {
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`,
                        { headers: { 'Accept-Language': 'en' } }
                    );
                    const data = await res.json();
                    const addr = data.address || {};
                    setForm(prev => ({
                        ...prev,
                        latitude: lat, longitude: lng,
                        street: [addr.road, addr.neighbourhood, addr.suburb].filter(Boolean).join(', ') || prev.street,
                        city: addr.city || addr.town || addr.village || addr.county || prev.city,
                        state: addr.state || prev.state,
                        pincode: addr.postcode || prev.pincode,
                    }));
                    setLocStatus(`📍 ${data.display_name?.split(',').slice(0, 3).join(', ')}`);
                } catch {
                    setLocStatus(`📍 Coordinates captured: ${lat}, ${lng}`);
                }
                setLocLoading(false);
            },
            (err) => {
                setLocStatus(err.message || 'Location access denied');
                setLocLoading(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.name.trim() || !form.email.trim() || !form.password) {
            toast.error('Please fill in all required fields');
            return;
        }
        if (form.password.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }
        if (form.password !== form.confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }
        if (!form.organization.trim()) {
            toast.error('Organization name is required');
            return;
        }

        setLoading(true);
        try {
            const payload = {
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
                role: form.role,
                organization: form.organization.trim(),
                phone: form.phone.trim(),
                address: {
                    street: form.street.trim(),
                    city: form.city.trim(),
                    state: form.state,
                    pincode: form.pincode.trim(),
                },
                location: {
                    type: 'Point',
                    coordinates: [parseFloat(form.longitude) || 0, parseFloat(form.latitude) || 0],
                },
                capacity: parseInt(form.capacity) || 0,
            };
            const data = await register(payload);
            toast.success(`Welcome, ${data.user.name}! Account created successfully.`);
            navigate(`/${data.user.role}`);
        } catch (err) {
            const msg = err.response?.data?.message || err.message || 'Registration failed';
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-container auth-container-wide">
                <div className="auth-header">
                    <span className="auth-icon">🍽️</span>
                    <h1>Join SmartServe</h1>
                    <p>Start reducing food waste today</p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    {/* Role selector */}
                    <div className="role-selector">
                        {[
                            { key: 'kitchen', label: '👨‍🍳 Kitchen', desc: 'Log food & donate surplus' },
                            { key: 'ngo', label: '🤝 NGO', desc: 'Collect & distribute food' },
                            { key: 'government', label: '🏛️ Government', desc: 'Monitor & oversight' },
                        ].map(r => (
                            <button
                                type="button"
                                key={r.key}
                                className={`role-btn ${form.role === r.key ? 'active' : ''}`}
                                onClick={() => setForm({ ...form, role: r.key })}
                            >
                                <div>{r.label}</div>
                                <div style={{ fontSize: '0.7rem', fontWeight: 400, marginTop: 2, opacity: 0.7 }}>{r.desc}</div>
                            </button>
                        ))}
                    </div>

                    {/* Personal Info */}
                    <div className="form-section">
                        <div className="form-section-title"><FiUser /> Personal Information</div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Full Name *</label>
                                <input type="text" value={form.name} onChange={set('name')} placeholder="John Doe" required autoFocus />
                            </div>
                            <div className="form-group">
                                <label>Email *</label>
                                <input type="email" value={form.email} onChange={set('email')} placeholder="john@example.com" required autoComplete="email" />
                            </div>
                        </div>
                        <div className="form-row" style={{ marginTop: 14 }}>
                            <div className="form-group">
                                <label>Password *</label>
                                <div style={{ position: 'relative' }}>
                                    <input
                                        type={showPass ? 'text' : 'password'}
                                        value={form.password}
                                        onChange={set('password')} placeholder="Min 6 characters"
                                        required minLength={6} autoComplete="new-password"
                                        style={{ paddingRight: '42px' }}
                                    />
                                    <button type="button" onClick={() => setShowPass(!showPass)}
                                        style={{
                                            position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                                            background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex', alignItems: 'center'
                                        }}>
                                        {showPass ? <FiEyeOff /> : <FiEye />}
                                    </button>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Confirm Password *</label>
                                <input type="password" value={form.confirmPassword} onChange={set('confirmPassword')} placeholder="Re-enter password" required autoComplete="new-password" />
                            </div>
                        </div>
                        <div className="form-row" style={{ marginTop: 14 }}>
                            <div className="form-group">
                                <label><FiPhone /> Phone</label>
                                <input type="tel" value={form.phone} onChange={set('phone')} placeholder="+91 98765 43210" />
                            </div>
                            <div className="form-group">
                                <label>🏢 Organization Name *</label>
                                <input type="text" value={form.organization} onChange={set('organization')} placeholder={form.role === 'kitchen' ? 'e.g. Grand Hyatt Kitchen' : 'e.g. Feeding India'} required />
                            </div>
                        </div>
                    </div>

                    {/* Location */}
                    <div className="form-section">
                        <div className="form-section-title">
                            <FiMapPin /> Location
                            <button type="button" className="location-btn" onClick={fetchLocation} disabled={locLoading}
                                style={{ marginLeft: 'auto' }}>
                                <FiNavigation /> {locLoading ? 'Detecting...' : 'Auto-detect Location'}
                            </button>
                        </div>
                        {locStatus && (
                            <div className={`location-status ${locStatus.includes('denied') || locStatus.includes('not supported') ? 'error' : ''}`}>
                                {locStatus}
                            </div>
                        )}
                        <div className="form-row" style={{ marginTop: 10 }}>
                            <div className="form-group flex-2">
                                <label>Street Address</label>
                                <input type="text" value={form.street} onChange={set('street')} placeholder="123, MG Road" />
                            </div>
                            <div className="form-group">
                                <label>City</label>
                                <input type="text" value={form.city} onChange={set('city')} placeholder="Mumbai" />
                            </div>
                        </div>
                        <div className="form-row" style={{ marginTop: 14 }}>
                            <div className="form-group">
                                <label>State</label>
                                <select value={form.state} onChange={set('state')}>
                                    <option value="">Select State</option>
                                    {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Pincode</label>
                                <input type="text" value={form.pincode} onChange={set('pincode')} placeholder="400001" maxLength={6} />
                            </div>
                        </div>
                        <div className="form-row" style={{ marginTop: 14 }}>
                            <div className="form-group">
                                <label>📍 Latitude</label>
                                <input type="number" step="any" value={form.latitude} onChange={set('latitude')} placeholder="19.0760" />
                            </div>
                            <div className="form-group">
                                <label>📍 Longitude</label>
                                <input type="number" step="any" value={form.longitude} onChange={set('longitude')} placeholder="72.8777" />
                            </div>
                        </div>
                    </div>

                    {/* NGO-specific */}
                    {form.role === 'ngo' && (
                        <div className="form-section">
                            <div className="form-section-title">📦 NGO Capacity</div>
                            <div className="form-group">
                                <label>Daily Distribution Capacity (meals)</label>
                                <input type="number" value={form.capacity} onChange={set('capacity')} placeholder="How many meals can your NGO distribute daily?" min={0} />
                            </div>
                        </div>
                    )}

                    <button type="submit" className="btn-primary btn-full" disabled={loading} style={{ marginTop: 4 }}>
                        {loading ? 'Creating account...' : <><FiUserPlus /> Create Account</>}
                    </button>
                </form>

                <p className="auth-footer">
                    Already have an account? <Link to="/login">Sign In</Link>
                </p>
            </div>
        </div>
    );
}
