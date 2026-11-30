'use client';
/**
 * Map page — uses react-leaflet with OpenStreetMap.
 *
 * WHY dynamic import?
 *   Leaflet accesses `window` and `document` directly — it doesn't support
 *   server-side rendering. Next.js renders pages on the server first, so we
 *   must dynamically import the map component with { ssr: false }.
 */
import dynamic from 'next/dynamic';
import { LoadingState } from '@/components/ui';

const MapView = dynamic(() => import('@/components/map/MapView'), {
  ssr: false,
  loading: () => <LoadingState message="Loading map…" />,
});

export default function MapPage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Map View</h2>
        <p className="text-sm text-gray-500">Incident locations across Pune/Hinjewadi area · Demo data</p>
      </div>
      <div className="rounded-xl overflow-hidden border border-gray-200 shadow-sm" style={{ height: 'calc(100vh - 220px)' }}>
        <MapView />
      </div>
    </div>
  );
}
