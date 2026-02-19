import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { io } from 'socket.io-client';
import 'leaflet/dist/leaflet.css';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5001';

// Animated volunteer marker
const volunteerIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

function MapUpdater({ position }) {
    const map = useMap();
    useEffect(() => {
        if (position) map.setView(position, map.getZoom());
    }, [position, map]);
    return null;
}

export default function LiveTracking({ pickupId, kitchenLocation, ngoLocation }) {
    const [volunteerPos, setVolunteerPos] = useState(null);
    const [volunteerName, setVolunteerName] = useState('');
    const [lastUpdate, setLastUpdate] = useState(null);
    const socketRef = useRef(null);

    const center = kitchenLocation || [20.5937, 78.9629];

    useEffect(() => {
        if (!pickupId) return;
        socketRef.current = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
        socketRef.current.emit('join-pickup', pickupId);
        socketRef.current.on('location-update', (data) => {
            setVolunteerPos([data.latitude, data.longitude]);
            setVolunteerName(data.volunteerName || 'Volunteer');
            setLastUpdate(data.timestamp);
        });

        return () => {
            socketRef.current?.emit('leave-pickup', pickupId);
            socketRef.current?.disconnect();
        };
    }, [pickupId]);

    return (
        <div>
            <div className="tracking-status" style={{ marginBottom: 12 }}>
                <div className="tracking-dot" />
                {volunteerPos ? `${volunteerName} is on the way` : 'Waiting for volunteer location...'}
                {lastUpdate && <span style={{ marginLeft: 'auto', fontSize: '0.72rem', opacity: 0.7 }}>
                    Updated {new Date(lastUpdate).toLocaleTimeString()}
                </span>}
            </div>

            <div className="map-container">
                <MapContainer center={center} zoom={14} style={{ height: '100%', width: '100%' }}>
                    <TileLayer
                        attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {volunteerPos && (
                        <>
                            <MapUpdater position={volunteerPos} />
                            <Marker position={volunteerPos} icon={volunteerIcon}>
                                <Popup>{volunteerName} — Live Location</Popup>
                            </Marker>
                        </>
                    )}
                </MapContainer>
            </div>
        </div>
    );
}
