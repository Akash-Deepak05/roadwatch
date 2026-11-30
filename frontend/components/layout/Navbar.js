'use client';
import { Wifi, WifiOff } from 'lucide-react';

export default function Navbar({ title, socketConnected }) {
  return (
    <header className="h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between sticky top-0 z-10">
      <h1 className="text-lg font-semibold text-gray-800">{title}</h1>
      <div className="flex items-center gap-2 text-xs">
        {socketConnected ? (
          <span className="flex items-center gap-1.5 text-green-600">
            <Wifi size={14} /> Live
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-gray-400">
            <WifiOff size={14} /> Offline
          </span>
        )}
      </div>
    </header>
  );
}
