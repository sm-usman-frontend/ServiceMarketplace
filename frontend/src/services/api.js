import axios from 'axios'

export const api = axios.create({
  baseURL: localStorage.getItem('apiBaseUrl') || import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1',
  timeout: 10000,
  headers: { Accept: 'application/json' },
})
const token = localStorage.getItem('token')
if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`
