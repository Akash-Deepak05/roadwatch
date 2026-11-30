'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  LayoutDashboard, AlertTriangle, MapPin, ClipboardList,
  Wrench, Users, Map, LogOut, Shield,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/dashboard',    label: 'Dashboard',   icon: LayoutDashboard, roles: ['Admin', 'Engineer', 'Inspector', 'Viewer'] },
  { href: '/incidents',    label: 'Incidents',   icon: AlertTriangle,   roles: ['Admin', 'Engineer', 'Inspector', 'Viewer'] },
  { href: '/roads',        label: 'Roads',       icon: MapPin,          roles: ['Admin', 'Engineer', 'Inspector', 'Viewer'] },
  { href: '/inspections',  label: 'Inspections', icon: ClipboardList,   roles: ['Admin', 'Inspector'] },
  { href: '/maintenance',  label: 'Maintenance', icon: Wrench,          roles: ['Admin', 'Engineer'] },
  { href: '/map',          label: 'Map View',    icon: Map,             roles: ['Admin', 'Engineer', 'Inspector', 'Viewer'] },
  { href: '/users',        label: 'Users',       icon: Users,           roles: ['Admin'] },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  const visible = NAV_ITEMS.filter((item) => !user || item.roles.includes(user.role));

  return (
    <aside className="w-64 min-h-screen bg-gray-900 text-gray-100 flex flex-col">
      {/* Brand */}
      <div className="px-6 py-5 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <Shield className="text-blue-400" size={22} />
          <span className="font-bold text-lg tracking-tight">RoadWatch</span>
        </div>
        <p className="text-xs text-gray-400 mt-0.5">Road Monitoring Platform</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {visible.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      {user && (
        <div className="px-4 py-4 border-t border-gray-700">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-gray-400">{user.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </aside>
  );
}
