import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import api from '../utils/api';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const kitchenIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

const ngoIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

export default function MapView() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [center, setCenter] = useState([20.5937, 78.9629]); // India center

    useEffect(() => {
        const fetchData = async () => {
            try {
                const { data } = await api.get('/export/map-data');
                setUsers(data.data || []);
                // Auto-center on first user with valid coords
                const first = data.data?.find(u => u.location?.coordinates?.[0] !== 0);
                if (first) setCenter([first.location.coordinates[1], first.location.coordinates[0]]);
            } catch { /* ignore */ }
            setLoading(false);
        };
        fetchData();
    }, []);

    return (
        <div className="dashboard" style={{ animation: 'fadeIn 0.4s ease' }}>
            <div className="page-header">
                <div>
                    <h1>📍 Map View</h1>
                    <p className="subtitle">All kitchens and NGOs on the map</p>
                </div>
            </div>

            {loading ? (
                <div className="loading-screen"><div className="spinner" /><p>Loading map data...</p></div>
            ) : (
                <>
                    <div className="map-container">
                        <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%' }}>
                            <TileLayer
                                attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            {users.map(u => {
                                if (!u.location?.coordinates || (u.location.coordinates[0] === 0 && u.location.coordinates[1] === 0)) return null;
                                return (
                                    <Marker
                                        key={u._id}
                                        position={[u.location.coordinates[1], u.location.coordinates[0]]}
                                        icon={u.role === 'kitchen' ? kitchenIcon : ngoIcon}
                                    >
                                        <Popup>
                                            <strong>{u.organization || u.name}</strong><br />
                                            <span style={{ textTransform: 'capitalize' }}>{u.role}</span><br />
                                            {u.address?.city && <span>{u.address.city}, {u.address.state}</span>}
                                        </Popup>
                                    </Marker>
                                );
                            })}
                        </MapContainer>
                    </div>
                    <div className="map-legend">
                        <span><span className="legend-dot" style={{ background: '#2563eb' }} /> Kitchens ({users.filter(u => u.role === 'kitchen').length})</span>
                        <span><span className="legend-dot" style={{ background: '#16a34a' }} /> NGOs ({users.filter(u => u.role === 'ngo').length})</span>
                    </div>
                </>
            )}
        </div>
    );
}
