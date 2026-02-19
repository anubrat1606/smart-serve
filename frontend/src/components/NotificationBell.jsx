import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { FiBell } from 'react-icons/fi';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5001';

export default function NotificationBell() {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [unread, setUnread] = useState(0);
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const socketRef = useRef(null);

    useEffect(() => {
        if (!user) return;
        fetchNotifications();

        // Socket.io connection
        socketRef.current = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
        socketRef.current.emit('join-user', user.id || user._id);
        socketRef.current.on('notification', (notif) => {
            setNotifications(prev => [notif, ...prev]);
            setUnread(prev => prev + 1);
        });

        return () => socketRef.current?.disconnect();
    }, [user]);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const fetchNotifications = async () => {
        try {
            const { data } = await api.get('/notifications');
            setNotifications(data.data.notifications);
            setUnread(data.data.unreadCount);
        } catch { /* ignore */ }
    };

    const markAllRead = async () => {
        try {
            await api.put('/notifications/read-all');
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setUnread(0);
        } catch { /* ignore */ }
    };

    const timeAgo = (date) => {
        const s = Math.floor((Date.now() - new Date(date)) / 1000);
        if (s < 60) return 'just now';
        if (s < 3600) return `${Math.floor(s / 60)}m ago`;
        if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
        return `${Math.floor(s / 86400)}d ago`;
    };

    return (
        <div className="notification-wrapper" ref={ref}>
            <button className="notification-bell" onClick={() => setOpen(!open)} title="Notifications">
                <FiBell />
                {unread > 0 && <span className="notification-count">{unread > 9 ? '9+' : unread}</span>}
            </button>

            {open && (
                <div className="notification-dropdown">
                    <div className="notification-header">
                        <h4>Notifications</h4>
                        {unread > 0 && (
                            <button className="btn-link" onClick={markAllRead} style={{ fontSize: '0.72rem' }}>
                                Mark all read
                            </button>
                        )}
                    </div>
                    {notifications.length === 0 ? (
                        <div className="notification-empty">No notifications yet 🔔</div>
                    ) : (
                        notifications.slice(0, 20).map(n => (
                            <div key={n._id} className={`notification-item ${!n.read ? 'unread' : ''}`}>
                                <h5>{n.title}</h5>
                                <p>{n.message}</p>
                                <div className="notification-time">{timeAgo(n.createdAt)}</div>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
}
