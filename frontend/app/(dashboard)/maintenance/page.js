'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { maintenanceService } from '@/services/index';
import { useAuth } from '@/hooks/useAuth';
import { Card, Badge, Select, LoadingState, ErrorState, EmptyState, Pagination } from '@/components/ui';
import { formatDate, formatCurrency } from '@/lib/utils';

const MAINT_STATUS_COLORS = {
  Pending:   'bg-yellow-100 text-yellow-800',
  Active:    'bg-blue-100 text-blue-800',
  Completed: 'bg-green-100 text-green-800',
  Cancelled: 'bg-gray-100 text-gray-700',
};

export default function MaintenancePage() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      const res = await maintenanceService.getAll(params);
      setRecords(res.data.data);
      setPagination(res.data.pagination);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Maintenance</h2>
        <p className="text-sm text-gray-500">Track repair and maintenance work orders</p>
      </div>

      <Card className="p-4">
        <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Statuses</option>
          {['Pending', 'Active', 'Completed', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </Card>

      <Card>
        {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={fetch} /> : records.length === 0 ? (
          <EmptyState icon="🔧" title="No maintenance records" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Incident', 'Engineer', 'Status', 'Start Date', 'Completion', 'Cost', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {records.map((rec) => (
                    <tr key={rec._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">
                        <Link href={`/incidents/${rec.incidentId?._id}`} className="text-blue-600 hover:underline">
                          {rec.incidentId?.type || '—'}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{rec.assignedEngineer?.name || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${MAINT_STATUS_COLORS[rec.status]}`}>
                          {rec.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(rec.startDate)}</td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(rec.completionDate) || '—'}</td>
                      <td className="px-4 py-3 font-medium">{formatCurrency(rec.cost)}</td>
                      <td className="px-4 py-3">
                        <Link href={`/maintenance/${rec._id}`} className="text-blue-600 hover:underline text-xs">View</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
