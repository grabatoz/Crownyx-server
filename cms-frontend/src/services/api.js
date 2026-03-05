import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error.response?.data || error.message)
  }
)

export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  getProfile: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  refresh: () => api.post('/auth/refresh'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
}

export const productsService = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.patch(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  duplicate: (id) => api.post(`/products/${id}/duplicate`),
  getByCategory: (categoryId) => api.get(`/products/category/${categoryId}`),
}

export const categoriesService = {
  getAll: () => api.get('/categories'),
  getById: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.patch(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
  reorder: (categoryIds) => api.put('/categories/reorder', { categoryIds }),
}

export const featuredService = {
  get: () => api.get('/featured'),
  update: (data) => api.put('/featured', data),
}

export const settingsService = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
}

export const brandingService = {
  get: () => api.get('/settings/branding'),
  getPublic: () => api.get('/settings/branding/public'),
  update: (data) => api.patch('/settings/branding', data),
}

export const translationsService = {
  getAll: (section) => api.get('/translations', { params: { section } }),
  getById: (id) => api.get(`/translations/${id}`),
  create: (data) => api.post('/translations', data),
  update: (id, data) => api.patch(`/translations/${id}`, data),
  delete: (id) => api.delete(`/translations/${id}`),
  export: () => api.get('/translations/export'),
  import: (data) => api.post('/translations/import', data),
}

export const aboutService = {
  get: () => api.get('/about'),
  update: (data) => api.put('/about', data),
}

export const mediaService = {
  getAll: (params) => api.get('/media', { params }),
  getById: (id) => api.get(`/media/${id}`),
  upload: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/media/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },
  delete: (id) => api.delete(`/media/${id}`),
}

export const reviewsService = {
  getAll: (params) => api.get('/reviews', { params }),
  getPending: () => api.get('/reviews/pending'),
  getById: (id) => api.get(`/reviews/${id}`),
  create: (data) => api.post('/reviews', data),
  update: (id, data) => api.patch(`/reviews/${id}`, data),
  approve: (id) => api.put(`/reviews/${id}/approve`),
  reject: (id) => api.put(`/reviews/${id}/reject`),
  delete: (id) => api.delete(`/reviews/${id}`),
}

export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
}

export const catalogueService = {
  getAll: (params) => api.get('/catalogue', { params }),
  getPublic: (params) => api.get('/catalogue/public', { params }),
  getById: (id) => api.get(`/catalogue/public/${id}`),
  create: (data) => api.post('/catalogue', data),
  bulkImport: (items) => api.post('/catalogue/bulk-import', items),
  bulkImportFile: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/catalogue/bulk-import/file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  update: (id, data) => api.patch(`/catalogue/${id}`, data),
  delete: (id) => api.delete(`/catalogue/${id}`),
  reorder: (orderedIds) => api.patch('/catalogue/reorder', { orderedIds }),
}

export default api
