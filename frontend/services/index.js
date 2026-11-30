import api from './api';

export const inspectionsService = {
  getAll: (params = {}) => api.get('/inspections', { params }),
  getById: (id) => api.get(`/inspections/${id}`),
  create: (formData) =>
    api.post('/inspections', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/inspections/${id}`, data),
};

export const maintenanceService = {
  getAll: (params = {}) => api.get('/maintenance', { params }),
  getById: (id) => api.get(`/maintenance/${id}`),
  create: (data) => api.post('/maintenance', data),
  update: (id, data) => api.put(`/maintenance/${id}`, data),
};

export const dashboardService = {
  getStatistics: () => api.get('/dashboard/statistics'),
};

export const usersService = {
  getAll: (params = {}) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  deactivate: (id) => api.patch(`/users/${id}/deactivate`),
};

export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};
