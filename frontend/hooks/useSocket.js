'use client';
/**
 * hooks/useSocket.js
 *
 * Manages the Socket.IO connection lifecycle.
 *
 * WHY a custom hook?
 *   Socket.IO setup and teardown has side effects. A hook cleanly ties the
 *   connection to the component lifecycle — the socket is created on mount
 *   and disconnected on unmount, preventing memory leaks.
 *
 * Usage:
 *   const { socket, connected } = useSocket();
 *   useEffect(() => {
 *     socket?.on('incident:created', handleNew);
 *     return () => socket?.off('incident:created', handleNew);
 *   }, [socket]);
 */
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export function useSocket() {
  const socketRef  = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

    socketRef.current = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'], // websocket first, polling as fallback
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketRef.current.on('connect', () => {
      console.log('🔌 Socket connected:', socketRef.current.id);
      setConnected(true);
    });

    socketRef.current.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      setConnected(false);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  return { socket: socketRef.current, connected };
}
