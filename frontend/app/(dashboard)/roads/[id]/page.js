'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { roadsService } from '@/services/roads';
import { incidentsService } from '@/services/incidents';
import { inspectionsService } from '@/services/index';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardHeader, CardBody, Badge, Button, LoadingState, ErrorState } from '@/components/ui';
import { formatDate, formatDateTime } from '@/lib/utils';
import { ArrowLeft, MapPin, Edit } from 'lucide-react';

export default function RoadDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const router = useRouter();
  const [road, setRoad] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [roadRes, incRes, inspRes] = await Promise.all([
          roadsService.getById(id),
          incidentsService.getAll({ roadId: id, limit: 10 }),
          inspectionsService.getAll({ roadId: id, limit: 5 }),
        ]);
        setRoad(roadRes.data.data);
        setIncidents(incRes.data.data);
        setInspections(inspRes.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load road');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <LoadingState />;
  if (error)   return <ErrorState message={error} />;
  if (!road)   return null;

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-gray-900">{road.name}</h2>
          <p className="text-sm text-gray-500 flex items-center gap-1">
            <MapPin size={13} /> {road.location}, {road.city}
          </p>
        </div>
        {user?.role === 'Admin' && (
          <Link href={`/roads/${id}/edit`}>
            <Button variant="outline" size="sm"><Edit size={14} /> Edit</Button>
          </Link>
        )}
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Condition', value: <Badge text={road.condition} type="condition" /> },
          { label: 'Status',    value: <Badge text={road.status} type="roadStatus" /> },
          { label: 'Road Type', value: road.roadType },
          { label: 'Last Inspection', value: formatDate(road.lastInspectionDate) || '—' },
        ].map(({ label, value }) => (
          <Card key={label} className="p-4">
            <p className="text-xs text-gray-500 mb-1">{label}</p>
            <div className="font-medium text-gray-800 text-sm">{value}</div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Incidents */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <p className="font-semibold text-sm">Recent Incidents</p>
            <Link href={`/incidents?roadId=${id}`} className="text-xs text-blue-600 hover:underline">View all</Link>
          </CardHeader>
          <div className="divide-y divide-gray-50">
            {incidents.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-400 text-center">No incidents</p>
            ) : incidents.map((inc) => (
              <Link key={inc._id} href={`/incidents/${inc._id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 text-sm">
                <div>
                  <p className="font-medium">{inc.type}</p>
                  <p className="text-xs text-gray-400">{formatDate(inc.createdAt)}</p>
                </div>
                <div className="flex gap-2">
                  <Badge text={inc.severity} type="severity" />
                  <Badge text={inc.status} type="status" />
                </div>
              </Link>
            ))}
          </div>
        </Card>

        {/* Inspection history */}
        <Card>
          <CardHeader><p className="font-semibold text-sm">Inspection History</p></CardHeader>
          <div className="divide-y divide-gray-50">
            {inspections.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-400 text-center">No inspections recorded</p>
            ) : inspections.map((insp) => (
              <div key={insp._id} className="px-4 py-3 text-sm">
                <div className="flex items-center justify-between">
                  <Badge text={insp.condition} type="condition" />
                  <span className="text-xs text-gray-400">{formatDate(insp.inspectionDate)}</span>
                </div>
                <p className="text-gray-500 text-xs mt-1 line-clamp-2">{insp.notes}</p>
                <p className="text-xs text-gray-400 mt-0.5">By {insp.inspectorId?.name}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Map preview */}
      <Card>
        <CardHeader><p className="font-semibold text-sm">Location</p></CardHeader>
        <CardBody>
          <p className="text-sm text-gray-600">
            Coordinates: <span className="font-mono">{road.latitude}, {road.longitude}</span>
          </p>
          <p className="text-xs text-gray-400 mt-1">
            View on{' '}
            <a
              href={`https://www.openstreetmap.org/?mlat=${road.latitude}&mlon=${road.longitude}&zoom=16`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              OpenStreetMap ↗
            </a>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
