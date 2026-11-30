'use client';
import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import { useRouter } from 'next/navigation';
import { incidentsService } from '@/services/incidents';
import { roadsService } from '@/services/roads';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix default marker icons in webpack/Next.js environment
// (Leaflet's default icon paths break with bundlers)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const SEVERITY_CIRCLE_COLORS = {
  Low:      '#3b82f6',
  Medium:   '#f59e0b',
  High:     '#f97316',
  Critical: '#ef4444',
};

// Custom colored icon by severity
const makeIcon = (severity) => {
  const color = SEVERITY_CIRCLE_COLORS[severity] || '#6b7280';
  return L.divIcon({
    className: '',
    html: `<div style="
      width: 18px; height: 18px;
      background: ${color};
      border: 2px solid white;
      border-radius: 50%;
      box-shadow: 0 1px 4px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
  });
};

// Pune/Hinjewadi center
const MAP_CENTER = [18.5904, 73.7399];

export default function MapView() {
  const router = useRouter();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await incidentsService.getAll({ limit: 100, status: '' });
        // Only incidents that have coordinates
        setIncidents(res.data.data.filter((i) => i.latitude && i.longitude));
      } catch (err) {
        console.error('Map fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-full text-gray-400 text-sm">Loading incident data…</div>;

  return (
    <MapContainer center={MAP_CENTER} zoom={13} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {incidents.map((inc) => (
        <Marker
          key={inc._id}
          position={[inc.latitude, inc.longitude]}
          icon={makeIcon(inc.severity)}
        >
          <Popup>
            <div className="text-sm min-w-[180px]">
              <p className="font-semibold text-gray-800 mb-1">{inc.type}</p>
              <div className="space-y-0.5 text-xs text-gray-600">
                <p>🛣️ {inc.roadId?.name || 'Unknown road'}</p>
                <p>⚠️ Severity: <strong>{inc.severity}</strong></p>
                <p>📋 Status: <strong>{inc.status}</strong></p>
              </div>
              <button
                onClick={() => router.push(`/incidents/${inc._id}`)}
                className="mt-2 w-full text-xs text-blue-600 hover:underline text-left"
              >
                View details →
              </button>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
