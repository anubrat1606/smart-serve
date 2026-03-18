import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import api from '../utils/api';
import { subscribeToOrders } from '../config/firebase';
import { FiRefreshCw, FiActivity, FiTruck, FiCheckCircle, FiPackage, FiClock, FiZap } from 'react-icons/fi';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5001';

const STATUS_CONFIG = {
    listed: { label: 'Listed', color: '#3b82f6', bg: '#eff6ff', icon: <FiPackage /> },
    matched: { label: 'Matched', color: '#8b5cf6', bg: '#f5f3ff', icon: <FiActivity /> },
    pickup_confirmed: { label: 'Pickup Confirmed', color: '#06b6d4', bg: '#ecfeff', icon: <FiCheckCircle /> },
    accepted: { label: 'Accepted', color: '#06b6d4', bg: '#ecfeff', icon: <FiCheckCircle /> },
    on_the_way: { label: 'In Transit', color: '#f59e0b', bg: '#fffbeb', icon: <FiTruck /> },
    collected: { label: 'Collected', color: '#3b82f6', bg: '#eff6ff', icon: <FiPackage /> },
    delivered: { label: 'Delivered', color: '#16a34a', bg: '#f0fdf4', icon: <FiCheckCircle /> },
    expired: { label: 'Expired', color: '#6b7280', bg: '#f8fafc', icon: <FiClock /> },
    biogas_redirected: { label: 'Biogas Redirected', color: '#d97706', bg: '#fffbeb', icon: <FiZap /> },
    composted: { label: 'Composted', color: '#6b7280', bg: '#f8fafc', icon: <FiClock /> },
};

export default function LiveOrdersTable({ role = 'kitchen', userId = null }) {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatedId, setUpdatedId] = useState(null);
    const [firebaseConnected, setFirebaseConnected] = useState(false);
    const socketRef = useRef(null);

    const fetchOrders = async () => {
        try {
            let res;
            if (role === 'kitchen') {
                res = await api.get('/kitchen/surplus');
                setOrders(res.data.data || []);
            } else if (role === 'ngo') {
                res = await api.get('/ngo/dashboard');
                const active = (res.data.data.activePickups || []).map(p => ({
                    _id: p.surplusId?._id || p._id,
                    foodItems: p.surplusId?.foodItems || [],
                    totalQuantity: p.surplusId?.totalQuantity || 0,
                    status: p.status,
                    safetyStatus: p.surplusId?.safetyStatus || 'safe',
                    classificationDetails: p.surplusId?.classificationDetails,
                    kitchenName: p.kitchenId?.organization || p.kitchenId?.name || 'Kitchen',
                    volunteerName: p.volunteerName,
                    createdAt: p.createdAt,
                    updatedAt: p.updatedAt,
                }));
                const recent = (res.data.data.recentDeliveries || []).slice(0, 5).map(p => ({
                    _id: p.surplusId?._id || p._id,
                    foodItems: p.surplusId?.foodItems || [],
                    totalQuantity: p.surplusId?.totalQuantity || 0,
                    status: 'delivered',
                    safetyStatus: p.surplusId?.safetyStatus || 'safe',
                    kitchenName: p.kitchenId?.organization || p.kitchenId?.name || 'Kitchen',
                    createdAt: p.createdAt,
                    updatedAt: p.deliveredAt || p.updatedAt,
                }));
                setOrders([...active, ...recent]);
            } else if (role === 'government') {
                res = await api.get('/government/surplus?limit=50');
                setOrders(res.data.data || []);
            }
        } catch (err) {
            console.error('Failed to fetch orders:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();

        // 1. Subscribe to Firebase RTDB for real-time sync across ALL dashboards
        const unsubFirebase = subscribeToOrders((firebaseOrders) => {
            if (firebaseOrders && firebaseOrders.length > 0) {
                setFirebaseConnected(true);
                // Merge Firebase real-time data with existing orders
                setOrders(prev => {
                    const orderMap = new Map();
                    prev.forEach(o => orderMap.set(o._id?.toString(), o));

                    firebaseOrders.forEach(fo => {
                        const existing = orderMap.get(fo._id);
                        if (existing) {
                            if (fo.updatedAt && (!existing.updatedAt || new Date(fo.updatedAt) > new Date(existing.updatedAt))) {
                                orderMap.set(fo._id, { ...existing, status: fo.status, updatedAt: fo.updatedAt, biogasPlantName: fo.biogasPlantName || '' });
                                setUpdatedId(fo._id);
                                setTimeout(() => setUpdatedId(null), 2000);
                            }
                        } else {
                            orderMap.set(fo._id, fo);
                            setUpdatedId(fo._id);
                            setTimeout(() => setUpdatedId(null), 2000);
                        }
                    });

                    return Array.from(orderMap.values()).sort((a, b) =>
                        new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
                    );
                });
            }
        });

        // 2. Socket.io as fallback for immediate updates
        socketRef.current = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
        socketRef.current.emit('join-tracking');

        socketRef.current.on('surplus-status-update', (data) => {
            setOrders(prev => {
                const idx = prev.findIndex(o => (o._id?.toString() || o._id) === (data.surplusId?.toString() || data.surplusId));
                if (idx >= 0) {
                    const updated = [...prev];
                    updated[idx] = { ...updated[idx], status: data.status, updatedAt: data.timestamp, biogasPlantName: data.biogasPlantName || updated[idx].biogasPlantName || '' };
                    return updated;
                }
                return [{
                    _id: data.surplusId,
                    status: data.status,
                    safetyStatus: data.safetyStatus || 'safe',
                    kitchenName: data.kitchenName || '',
                    ngoName: data.ngoName || '',
                    totalQuantity: data.totalQuantity || 0,
                    biogasPlantName: data.biogasPlantName || '',
                    foodItems: [],
                    updatedAt: data.timestamp,
                    createdAt: data.timestamp,
                }, ...prev];
            });
            setUpdatedId(data.surplusId);
            setTimeout(() => setUpdatedId(null), 2000);
        });

        return () => {
            unsubFirebase();
            socketRef.current?.disconnect();
        };
    }, [role]);

    if (loading) return <div style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Loading real-time data...</div>;

    return (
        <div className="card">
            <div className="card-header">
                <div>
                    <h2 className="card-title">
                        <FiActivity style={{ verticalAlign: 'middle', color: '#16a34a' }} /> Live Order Tracking
                    </h2>
                    <p className="card-subtitle" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        Real-time sync across all dashboards
                        {firebaseConnected && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.65rem', color: '#f59e0b', fontWeight: 700, background: '#fffbeb', padding: '2px 8px', borderRadius: 12 }}>
                                🔥 Firebase Connected
                            </span>
                        )}
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.65rem', color: '#16a34a', fontWeight: 700, background: '#f0fdf4', padding: '2px 8px', borderRadius: 12 }}>
                            ⚡ WebSocket Active
                        </span>
                    </p>
                </div>
                <button className="btn-ghost btn-sm" onClick={() => { setLoading(true); fetchOrders(); }}>
                    <FiRefreshCw /> Refresh
                </button>
            </div>

            {orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}>
                    <p>No active orders to track</p>
                </div>
            ) : (
                <div className="table-responsive">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Food Items</th>
                                <th>Qty</th>
                                <th>Safety</th>
                                <th>Status</th>
                                {(role === 'ngo' || role === 'government') && <th>Kitchen</th>}
                                {(role === 'kitchen' || role === 'government') && <th>NGO / Biogas</th>}
                                <th>Last Updated</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map(order => {
                                const statusConf = STATUS_CONFIG[order.status] || STATUS_CONFIG.listed;
                                const isUpdated = updatedId === (order._id?.toString() || order._id);
                                const isBiogas = order.status === 'biogas_redirected';
                                return (
                                    <tr key={order._id} style={{
                                        transition: 'background 0.5s ease',
                                        background: isUpdated ? '#f0fdf4' : isBiogas ? '#fffbeb' : 'transparent',
                                        animation: isUpdated ? 'pulse 0.5s ease' : 'none',
                                    }}>
                                        <td>
                                            <strong>{order.foodItems?.map(i => i.name).join(', ') || '—'}</strong>
                                        </td>
                                        <td>{order.totalQuantity || 0} kg</td>
                                        <td>
                                            <span className={`safety-badge safety-${order.safetyStatus}`} style={{ fontSize: '0.65rem' }}>
                                                {order.classificationDetails?.label || order.safetyStatus}
                                            </span>
                                        </td>
                                        <td>
                                            <span style={{
                                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                                padding: '4px 10px', borderRadius: 20,
                                                fontSize: '0.68rem', fontWeight: 700,
                                                textTransform: 'uppercase', letterSpacing: '0.3px',
                                                background: statusConf.bg, color: statusConf.color,
                                            }}>
                                                {statusConf.icon} {statusConf.label}
                                            </span>
                                        </td>
                                        {(role === 'ngo' || role === 'government') && (
                                            <td style={{ fontSize: '0.82rem' }}>{order.kitchenName || order.kitchenId?.organization || '—'}</td>
                                        )}
                                        {(role === 'kitchen' || role === 'government') && (
                                            <td style={{ fontSize: '0.82rem' }}>
                                                {isBiogas ? (
                                                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#d97706' }}>
                                                        <FiZap /> {order.biogasPlantName || 'Biogas Plant'}
                                                    </span>
                                                ) : (
                                                    order.matchedNgoId?.organization || order.matchedNgoId?.name || order.ngoName || '—'
                                                )}
                                            </td>
                                        )}
                                        <td style={{ fontSize: '0.78rem', color: '#64748b' }}>
                                            {order.updatedAt ? new Date(order.updatedAt).toLocaleString() : '—'}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <style>{`
                @keyframes pulse {
                    0% { box-shadow: inset 0 0 0 2px #22c55e; }
                    50% { box-shadow: inset 0 0 0 2px transparent; }
                    100% { box-shadow: inset 0 0 0 2px #22c55e; }
                }
            `}</style>
        </div>
    );
}
