'use client';
/**
 * (dashboard)/layout.js — Protected layout for all authenticated pages.
 *
 * WHY a Route Group layout?
 *   Next.js App Router lets us group routes under a layout without affecting
 *   the URL path. The (dashboard) folder wraps all authenticated pages with
 *   the sidebar + navbar without those appearing in the URL.
 *
 * AUTH GUARD:
 *   If `useAuth()` returns no user and loading is done, redirect to /login.
 *   This prevents unauthenticated users from seeing any protected page.
 */
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import Sidebar from '@/components/layout/Sidebar';
import Navbar from '@/components/layout/Navbar';
import { LoadingState } from '@/components/ui';
import toast from 'react-hot-toast';

export default function DashboardLayout({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { socket, connected } = useSocket();
  const [pageTitle, setPageTitle] = useState('Dashboard');

  // Auth guard
  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  // Global real-time incident notifications
  useEffect(() => {
    if (!socket) return;

    const handleCreated = (incident) => {
      toast.success(`🚨 New incident: ${incident.type} on ${incident.roadId?.name || 'unknown road'}`, { duration: 5000 });
    };
    const handleAssigned = (incident) => {
      toast(`📋 Incident assigned: ${incident.type}`, { icon: '👤' });
    };
    const handleResolved = (incident) => {
      toast.success(`✅ Incident resolved: ${incident.type}`);
    };

    socket.on('incident:created',  handleCreated);
    socket.on('incident:assigned', handleAssigned);
    socket.on('incident:resolved', handleResolved);

    return () => {
      socket.off('incident:created',  handleCreated);
      socket.off('incident:assigned', handleAssigned);
      socket.off('incident:resolved', handleResolved);
    };
  }, [socket]);

  if (loading) return <LoadingState message="Loading RoadWatch…" />;
  if (!user)   return null; // will redirect

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar title={pageTitle} socketConnected={connected} />
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
