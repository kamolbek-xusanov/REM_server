import { api } from '../lib/api'

export const authService = {
  register: (d) => api.post('/auth/register', d).then((r) => r.data),
  login: (d) => api.post('/auth/login', d).then((r) => r.data),
  google: (d) => api.post('/auth/google', d).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateMe: (d) => api.patch('/users/me', d).then((r) => r.data),
  uploadAvatar: (file, onProgress) => {
    const fd = new FormData()
    fd.append('file', file)
    return api
      .post('/users/me/avatar', fd, {
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
      })
      .then((r) => r.data)
  },
  removeAvatar: () => api.delete('/users/me/avatar').then((r) => r.data),
}
export const propertyService = {
  list: (params) => api.get('/properties', { params }).then((r) => r.data),
  get: (id) => api.get(`/properties/${id}`).then((r) => r.data),
  stats: () => api.get('/properties/stats').then((r) => r.data),
  map: (params) => api.get('/properties/map', { params }).then((r) => r.data),
  mine: (params) => api.get('/properties/my/list', { params }).then((r) => r.data),
  create: (d) => api.post('/properties', d).then((r) => r.data),
  update: (id, d) => api.patch(`/properties/${id}`, d).then((r) => r.data),
  remove: (id) => api.delete(`/properties/${id}`).then((r) => r.data),
  addImage: (id, file, onProgress) => {
    const fd = new FormData()
    fd.append('file', file)
    return api
      .post(`/properties/${id}/images`, fd, {
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
      })
      .then((r) => r.data)
  },
  removeImage: (id, imageId) => api.delete(`/properties/${id}/images/${imageId}`).then((r) => r.data),
}
export const categoryService = { list: () => api.get('/categories').then((r) => r.data) }
export const favoriteService = {
  list: () => api.get('/favorites').then((r) => r.data),
  add: (pid) => api.post(`/favorites/${pid}`).then((r) => r.data),
  remove: (pid) => api.delete(`/favorites/${pid}`).then((r) => r.data),
}
export const inquiryService = {
  create: (pid, d) => api.post(`/properties/${pid}/inquiries`, d).then((r) => r.data),
  mine: () => api.get('/inquiries/my').then((r) => r.data),
  received: () => api.get('/inquiries/received').then((r) => r.data),
  unread: () => api.get('/inquiries/unread-count').then((r) => r.data),
  markRead: (id) => api.patch(`/inquiries/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/inquiries/read-all').then((r) => r.data),
}
export const currencyService = { rates: () => api.get('/currency/rates').then((r) => r.data) }
export const adminService = {
  properties: (params) => api.get('/admin/properties', { params }).then((r) => r.data),
  setStatus: (id, status) => api.patch(`/admin/properties/${id}/status`, { status }).then((r) => r.data),
  users: () => api.get('/admin/users').then((r) => r.data),
}
