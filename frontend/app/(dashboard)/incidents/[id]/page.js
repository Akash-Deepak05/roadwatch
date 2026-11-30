'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { incidentsService } from '@/services/incidents';
import { usersService } from '@/services/index';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { Card, CardHeader, CardBody, Badge, Button, Select, LoadingState, ErrorState } from '@/components/ui';
import { formatDateTime, timeAgo, buildImageUrl } from '@/lib/utils';
import { ArrowLeft, User, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';

const VALID_TRANSITIONS = {
  Reported:      ['Assigned'],
  Assigned:      ['In Progress', 'Reported'],
  'In Progress': ['Resolved'],
  Resolved:      ['Closed', 'In Progress'],
  Closed:        [],
};

export default function IncidentDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const router = useRouter();

  const [incident, setIncident] = useState(null);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [assignTo, setAssignTo] = useState('');
  const [statusNote, setStatusNote] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await incidentsService.getById(id);
        setIncident(res.data.data);
        if (user?.role === 'Admin') {
          const engRes = await usersService.getAll({ role: 'Engineer', limit: 100 });
          setEngineers(engRes.data.data);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Incident not found');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, user]);

  // Live update when this incident changes
  useEffect(() => {
    if (!socket || !incident) return;
    const handler = (updated) => {
      if (updated._id === incident._id) setIncident(updated);
    };
    socket.on('incident:updated',  handler);
    socket.on('incident:assigned', handler);
    socket.on('incident:resolved', handler);
    return () => {
      socket.off('incident:updated',  handler);
      socket.off('incident:assigned', handler);
      socket.off('incident:resolved', handler);
    };
  }, [socket, incident]);

  const handleUpdate = async () => {
    if (!newStatus) return;
    setUpdating(true);
    try {
      const payload = { status: newStatus, statusNote };
      if (newStatus === 'Assigned' && assignTo) payload.assignedTo = assignTo;
      const res = await incidentsService.update(id, payload);
      setIncident(res.data.data);
      toast.success('Incident updated');
      setNewStatus('');
      setStatusNote('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error)   return <ErrorState message={error} />;
  if (!incident) return null;

  const allowedNext = VALID_TRANSITIONS[incident.status] || [];
  const canChangeStatus =
    (user?.role === 'Admin') ||
    (user?.role === 'Engineer' && ['In Progress', 'Resolved'].includes(allowedNext[0])) ||
    (user?.role === 'Inspector' && incident.reportedBy?._id === user._id);

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-gray-900">{incident.type}</h2>
          <p className="text-sm text-gray-500">
            On <Link href={`/roads/${incident.roadId?._id}`} className="text-blue-600 hover:underline">
              {incident.roadId?.name}
            </Link> · {timeAgo(incident.createdAt)}
          </p>
        </div>
        <div className="flex gap-2">
          <Badge text={incident.severity} type="severity" />
          <Badge text={incident.status} type="status" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Main info */}
        <div className="md:col-span-2 space-y-4">
          <Card>
            <CardHeader><p className="font-semibold text-sm">Incident Details</p></CardHeader>
            <CardBody className="space-y-3 text-sm">
              <p className="text-gray-700 leading-relaxed">{incident.description}</p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Reported by</p>
                  <p className="font-medium flex items-center gap-1"><User size={13} /> {incident.reportedBy?.name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Assigned to</p>
                  <p className="font-medium">{incident.assignedTo?.name || 'Unassigned'}</p>
                </div>
                {incident.latitude && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Location</p>
                    <p className="font-mono text-xs flex items-center gap-1">
                      <MapPin size={12} /> {incident.latitude?.toFixed(4)}, {incident.longitude?.toFixed(4)}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Reported on</p>
                  <p>{formatDateTime(incident.createdAt)}</p>
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Image + AI classification */}
          {incident.imageUrl && (
            <Card>
              <CardHeader><p className="font-semibold text-sm">Uploaded Image</p></CardHeader>
              <CardBody>
                <img
                  src={buildImageUrl(incident.imageUrl)}
                  alt="Incident"
                  className="rounded-lg max-h-64 object-cover w-full"
                />
                {incident.aiClassification && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200 text-sm">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-semibold text-blue-700 text-xs">🤖 AI Classification</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        incident.aiClassification.modelVersion?.startsWith('gemini')
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}>
                        {incident.aiClassification.modelVersion?.startsWith('gemini') ? '✨ Gemini AI' : 'Demo mock'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs mb-2">
                      <div><p className="text-gray-500">Issue Type</p><p className="font-medium">{incident.aiClassification.issueType}</p></div>
                      <div>
                        <p className="text-gray-500">Confidence</p>
                        <p className="font-medium">
                          {Math.round(incident.aiClassification.confidence * 100)}%{' '}
                          <span>{incident.aiClassification.confidence >= 0.8 ? '🟢' : incident.aiClassification.confidence >= 0.6 ? '🟡' : '🔴'}</span>
                        </p>
                      </div>
                      <div><p className="text-gray-500">Suggested Severity</p><p className="font-medium">{incident.aiClassification.suggestedSeverity}</p></div>
                    </div>
                    {incident.aiClassification.description && (
                      <p className="text-xs text-gray-600 italic border-t border-blue-200 pt-1.5">
                        &ldquo;{incident.aiClassification.description}&rdquo;
                      </p>
                    )}
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          {/* Status timeline */}
          <Card>
            <CardHeader><p className="font-semibold text-sm">Status History</p></CardHeader>
            <CardBody>
              <ol className="relative border-l border-gray-200 space-y-4 ml-2">
                {incident.statusHistory?.map((entry, i) => (
                  <li key={i} className="ml-4">
                    <div className="absolute -left-1.5 mt-1 w-3 h-3 rounded-full bg-blue-500 border-2 border-white" />
                    <div className="flex items-center gap-2 mb-0.5">
                      <Badge text={entry.status} type="status" />
                      <span className="text-xs text-gray-400">{formatDateTime(entry.changedAt)}</span>
                    </div>
                    <p className="text-xs text-gray-500">by {entry.changedBy?.name || 'System'}</p>
                    {entry.note && <p className="text-xs text-gray-600 mt-0.5">{entry.note}</p>}
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>

        {/* Sidebar: actions */}
        <div className="space-y-4">
          {canChangeStatus && allowedNext.length > 0 && (
            <Card>
              <CardHeader><p className="font-semibold text-sm">Update Status</p></CardHeader>
              <CardBody className="space-y-3">
                <Select label="New status" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                  <option value="">Select…</option>
                  {allowedNext.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
                {newStatus === 'Assigned' && user?.role === 'Admin' && (
                  <Select label="Assign engineer" value={assignTo} onChange={(e) => setAssignTo(e.target.value)}>
                    <option value="">Select engineer…</option>
                    {engineers.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
                  </Select>
                )}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-700">Note (optional)</label>
                  <textarea
                    className="border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    rows={2}
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Add a note…"
                  />
                </div>
                <Button onClick={handleUpdate} disabled={!newStatus || updating} className="w-full">
                  {updating ? 'Updating…' : 'Update'}
                </Button>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader><p className="font-semibold text-sm">Quick Info</p></CardHeader>
            <CardBody className="space-y-2 text-xs text-gray-600">
              <div className="flex justify-between"><span>Type</span><span className="font-medium">{incident.type}</span></div>
              <div className="flex justify-between"><span>Road</span><span className="font-medium">{incident.roadId?.city}</span></div>
              <div className="flex justify-between"><span>Role</span><span className="font-medium">{user?.role}</span></div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
