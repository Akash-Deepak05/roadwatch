'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { inspectionsService } from '@/services/index';
import { useAuth } from '@/hooks/useAuth';
import { Card, Badge, Button, Select, LoadingState, ErrorState, EmptyState, Pagination } from '@/components/ui';
import { CONDITIONS } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';

export default function InspectionsPage() {
  const { user } = useAuth();
  const [inspections, setInspections] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ condition: '', page: 1 });

  const fetchInspections = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const res = await inspectionsService.getAll(params);
      setInspections(res.data.data);
      setPagination(res.data.pagination);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inspections');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchInspections(); }, [fetchInspections]);

  const canCreate = ['Admin', 'Inspector'].includes(user?.role);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Inspections</h2>
          <p className="text-sm text-gray-500">Road condition inspection records</p>
        </div>
        {canCreate && (
          <Link href="/inspections/new">
            <Button><Plus size={16} /> New Inspection</Button>
          </Link>
        )}
      </div>

      <Card className="p-4">
        <Select value={filters.condition} onChange={(e) => setFilters((f) => ({ ...f, condition: e.target.value, page: 1 }))}>
          <option value="">All Conditions</option>
          {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      </Card>

      <Card>
        {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={fetchInspections} /> : inspections.length === 0 ? (
          <EmptyState icon="🔍" title="No inspections yet" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Road', 'Condition', 'Inspector', 'Inspection Date', 'Notes', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {inspections.map((insp) => (
                    <tr key={insp._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-800">{insp.roadId?.name || '—'}</td>
                      <td className="px-4 py-3"><Badge text={insp.condition} type="condition" /></td>
                      <td className="px-4 py-3 text-gray-500">{insp.inspectorId?.name || '—'}</td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(insp.inspectionDate)}</td>
                      <td className="px-4 py-3 text-gray-400 text-xs max-w-xs truncate">{insp.notes}</td>
                      <td className="px-4 py-3">
                        <Link href={`/inspections/${insp._id}`} className="text-blue-600 hover:underline text-xs">View</Link>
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
