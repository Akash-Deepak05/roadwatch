'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useSocket } from '@/hooks/useSocket';
import { useAuth } from '@/hooks/useAuth';
import { incidentsService } from '@/services/incidents';
import { Card, Badge, Button, Select, LoadingState, ErrorState, EmptyState, Pagination } from '@/components/ui';
import { INCIDENT_TYPES, SEVERITIES, STATUSES } from '@/lib/constants';
import { formatDate, timeAgo } from '@/lib/utils';
import { Plus, Search } from 'lucide-react';

export default function IncidentsPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ search: '', type: '', severity: '', status: '', page: 1 });

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const res = await incidentsService.getAll(params);
      setIncidents(res.data.data);
      setPagination(res.data.pagination);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);

  // Real-time: add new incidents to the top of the list
  useEffect(() => {
    if (!socket) return;
    const handleNew = (incident) => {
      setIncidents((prev) => [incident, ...prev.slice(0, -1)]);
    };
    socket.on('incident:created', handleNew);
    return () => socket.off('incident:created', handleNew);
  }, [socket]);

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v, page: 1 }));

  const canCreate = ['Admin', 'Inspector', 'Engineer'].includes(user?.role);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Incidents</h2>
          <p className="text-sm text-gray-500">Track and manage road incidents</p>
        </div>
        {canCreate && (
          <Link href="/incidents/new">
            <Button><Plus size={16} /> Report Incident</Button>
          </Link>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="relative col-span-2 md:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input
              className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Search description…"
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
            />
          </div>
          <Select value={filters.type} onChange={(e) => setFilter('type', e.target.value)}>
            <option value="">All Types</option>
            {INCIDENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
          <Select value={filters.severity} onChange={(e) => setFilter('severity', e.target.value)}>
            <option value="">All Severities</option>
            {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchIncidents} />
        ) : incidents.length === 0 ? (
          <EmptyState icon="🚨" title="No incidents found" description="No incidents match the current filters." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Type', 'Road', 'Severity', 'Status', 'Reported By', 'Date', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {incidents.map((inc) => (
                    <tr key={inc._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{inc.type}</p>
                        <p className="text-xs text-gray-400 truncate max-w-xs">{inc.description}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{inc.roadId?.name || '—'}</td>
                      <td className="px-4 py-3"><Badge text={inc.severity} type="severity" /></td>
                      <td className="px-4 py-3"><Badge text={inc.status} type="status" /></td>
                      <td className="px-4 py-3 text-gray-500">{inc.reportedBy?.name || '—'}</td>
                      <td className="px-4 py-3 text-gray-400">{timeAgo(inc.createdAt)}</td>
                      <td className="px-4 py-3">
                        <Link href={`/incidents/${inc._id}`} className="text-blue-600 hover:underline text-xs">View</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))} />
          </>
        )}
      </Card>
    </div>
  );
}
