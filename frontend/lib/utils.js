import { format, formatDistanceToNow } from 'date-fns';

export const formatDate = (date) =>
  date ? format(new Date(date), 'dd MMM yyyy') : '—';

export const formatDateTime = (date) =>
  date ? format(new Date(date), 'dd MMM yyyy, HH:mm') : '—';

export const timeAgo = (date) =>
  date ? formatDistanceToNow(new Date(date), { addSuffix: true }) : '—';

export const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0);

export const getInitials = (name = '') =>
  name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

export const truncate = (str, n = 80) =>
  str && str.length > n ? str.slice(0, n) + '…' : str;

export const buildImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000'}${path}`;
};
