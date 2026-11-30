'use client';
import { useEffect, useState, useCallback } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { dashboardService } from '@/services/index';
import { Card, CardHeader, CardBody, LoadingState, ErrorState, Badge } from '@/components/ui';
import { CHART_COLORS } from '@/lib/constants';
import { formatDate, timeAgo } from '@/lib/utils';
import Link from 'next/link';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, LineChart, Line, CartesianGrid,
} from 'recharts';

function StatCard({ label, value, sub, color = 'blue' }) {
  const colors = {
    blue:   'bg-blue-50 text-blue-600',
    red:    'bg-red-50 text-red-600',
    green:  'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${colors[color].split(' ')[1]}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { socket } = useSocket();

  const fetchStats = useCallback(async () => {
    try {
      const res = await dashboardService.getStatistics();
      setStats(res.data.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  // Refresh stats when new incidents arrive via WebSocket
  useEffect(() => {
    if (!socket) return;
    const refresh = () => fetchStats();
    socket.on('incident:created',  refresh);
    socket.on('incident:resolved', refresh);
    socket.on('incident:assigned', refresh);
    socket.on('incident:updated',  refresh);
    return () => {
      socket.off('incident:created',  refresh);
      socket.off('incident:resolved', refresh);
      socket.off('incident:assigned', refresh);
      socket.off('incident:updated',  refresh);
    };
  }, [socket, fetchStats]);

  if (loading) return <LoadingState message="Loading dashboard…" />;
  if (error)   return <ErrorState message={error} onRetry={fetchStats} />;

  const { roads, incidents, recentIncidents, performance } = stats;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-sm text-gray-500">Real-time overview of road conditions and incidents</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Roads"       value={roads.total}         sub="Monitored" color="blue" />
        <StatCard label="Active Incidents"  value={incidents.active}    sub="Needing attention" color="yellow" />
        <StatCard label="Critical"          value={incidents.critical}  sub="Unresolved critical" color="red" />
        <StatCard label="Resolved"          value={incidents.resolved}  sub="Closed / resolved" color="green" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Incident status distribution */}
        <Card>
          <CardHeader><p className="font-semibold text-gray-800 text-sm">Incidents by Status</p></CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={incidents.byStatus.map(s => ({ name: s._id, value: s.count }))}
                  cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {incidents.byStatus.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        {/* Severity distribution */}
        <Card>
          <CardHeader><p className="font-semibold text-gray-800 text-sm">Incidents by Severity</p></CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={incidents.bySeverity.map(s => ({ name: s._id, count: s.count }))} barSize={28}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        {/* Roads by condition */}
        <Card>
          <CardHeader><p className="font-semibold text-gray-800 text-sm">Roads by Condition</p></CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={roads.byCondition.map(c => ({ name: c._id, value: c.count }))}
                  cx="50%" cy="50%" outerRadius={70} dataKey="value">
                  {roads.byCondition.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      {/* Incidents over time */}
      {incidents.overTime?.length > 0 && (
        <Card>
          <CardHeader><p className="font-semibold text-gray-800 text-sm">Incidents — Last 30 Days</p></CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={incidents.overTime.map(d => ({ date: d._id, count: d.count }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      )}

      {/* Performance + recent incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><p className="font-semibold text-gray-800 text-sm">Performance</p></CardHeader>
          <CardBody className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Avg. resolution time</span>
              <span className="font-medium">{performance.avgResolutionHours}h</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Total maintenance cost</span>
              <span className="font-medium">₹{Number(performance.totalMaintenanceCost).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Total incidents</span>
              <span className="font-medium">{incidents.total}</span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <p className="font-semibold text-gray-800 text-sm">Recent Incidents</p>
            <Link href="/incidents" className="text-xs text-blue-600 hover:underline">View all</Link>
          </CardHeader>
          <div className="divide-y divide-gray-50">
            {recentIncidents.slice(0, 5).map((inc) => (
              <Link key={inc._id} href={`/incidents/${inc._id}`}
                className="flex items-center justify-between px-6 py-3 hover:bg-gray-50 text-sm">
                <div>
                  <p className="font-medium text-gray-800">{inc.type}</p>
                  <p className="text-xs text-gray-400">{inc.roadId?.name || '—'} · {timeAgo(inc.createdAt)}</p>
                </div>
                <Badge text={inc.severity} type="severity" />
              </Link>
            ))}
            {recentIncidents.length === 0 && (
              <p className="px-6 py-4 text-sm text-gray-400">No incidents yet</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
