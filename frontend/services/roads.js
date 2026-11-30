import api from './api';

export const roadsService = {
  getAll: (params = {}) => api.get('/roads', { params }),
  getById: (id) => api.get(`/roads/${id}`),
  create: (data) => api.post('/roads', data),
  update: (id, data) => api.put(`/roads/${id}`, data),
  delete: (id) => api.delete(`/roads/${id}`),
};
