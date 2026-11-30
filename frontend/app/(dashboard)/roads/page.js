'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { roadsService } from '@/services/roads';
import { Card, Badge, Button, Input, Select, LoadingState, ErrorState, EmptyState, Pagination } from '@/components/ui';
import { ROAD_TYPES, CONDITIONS } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { Plus, Search } from 'lucide-react';

export default function RoadsPage() {
  const { user } = useAuth();
  const [roads, setRoads] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ search: '', condition: '', status: '', roadType: '', page: 1 });

  const fetchRoads = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const res = await roadsService.getAll(params);
      setRoads(res.data.data);
      setPagination(res.data.pagination);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load roads');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchRoads(); }, [fetchRoads]);

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v, page: 1 }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Roads</h2>
          <p className="text-sm text-gray-500">Manage and monitor road network</p>
        </div>
        {user?.role === 'Admin' && (
          <Link href="/roads/new">
            <Button><Plus size={16} /> Add Road</Button>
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
              placeholder="Search roads…"
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
            />
          </div>
          <Select value={filters.condition} onChange={(e) => setFilter('condition', e.target.value)}>
            <option value="">All Conditions</option>
            {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Select value={filters.roadType} onChange={(e) => setFilter('roadType', e.target.value)}>
            <option value="">All Types</option>
            {ROAD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
          <Select value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">All Statuses</option>
            {['Active', 'Under Maintenance', 'Closed'].map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
      </Card>

      {/* Table */}
      <Card>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchRoads} />
        ) : roads.length === 0 ? (
          <EmptyState icon="🛣️" title="No roads found" description="Try adjusting your filters or add a new road." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Name', 'City', 'Type', 'Condition', 'Status', 'Last Inspection', 'Active Incidents', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {roads.map((road) => (
                    <tr key={road._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-800">{road.name}</td>
                      <td className="px-4 py-3 text-gray-500">{road.city}</td>
                      <td className="px-4 py-3 text-gray-500">{road.roadType}</td>
                      <td className="px-4 py-3"><Badge text={road.condition} type="condition" /></td>
                      <td className="px-4 py-3"><Badge text={road.status} type="roadStatus" /></td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(road.lastInspectionDate)}</td>
                      <td className="px-4 py-3">
                        <span className={`font-medium ${road.activeIncidentCount > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                          {road.activeIncidentCount || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/roads/${road._id}`} className="text-blue-600 hover:underline text-xs">View</Link>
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
