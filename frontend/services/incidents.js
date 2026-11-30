import api from './api';

export const incidentsService = {
  getAll: (params = {}) => api.get('/incidents', { params }),
  getById: (id) => api.get(`/incidents/${id}`),
  create: (formData) =>
    api.post('/incidents', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/incidents/${id}`, data),
  delete: (id) => api.delete(`/incidents/${id}`),
};
