/**
 * ContractGuard AI — Axios API Client (khớp với docs/02_api_contract.md)
 * Hỗ trợ Vite proxy cục bộ (/api -> 127.0.0.1:8000) và VITE_API_BASE_URL khi triển khai Vercel -> HF Spaces.
 */
import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'cg_auth_token_v2';
const PREFS_STORAGE_KEY = 'vh_user_prefs_v1';

export const preferencesStore = {
  get() {
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (!raw) return { defaultRole: 'BUYER', defaultPiiMask: true };
      const parsed = JSON.parse(raw);
      return {
        defaultRole: parsed.defaultRole === 'SELLER' ? 'SELLER' : 'BUYER',
        defaultPiiMask: parsed.defaultPiiMask !== false,
      };
    } catch {
      return { defaultRole: 'BUYER', defaultPiiMask: true };
    }
  },
  set(nextPrefs) {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(nextPrefs));
    } catch {
      // Bỏ qua lỗi vượt hạn mức lưu trữ trình duyệt
    }
  },
};

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_STORAGE_KEY) || '',
  set: (token) => {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  },
  clear: () => sessionStorage.removeItem(TOKEN_STORAGE_KEY),
};

export const apiClient = axios.create({
  baseURL: `${API_BASE}/api/v1`,
  timeout: 120000,
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiError(err, fallback = 'Đã xảy ra lỗi kết nối máy chủ.') {
  const data = err?.response?.data;
  if (data?.error?.message) return data.error.message;
  if (typeof data?.detail === 'string') return data.detail;
  if (err?.message) return err.message;
  return fallback;
}

export const authApi = {
  async register({ email, password, full_name }) {
    const { data } = await apiClient.post('/auth/register', { email, password, full_name });
    return data;
  },
  async login({ email, password }) {
    const { data } = await apiClient.post('/auth/login', { email, password });
    return data;
  },
  async googleLogin(idToken) {
    const { data } = await apiClient.post('/auth/google', { id_token: idToken });
    return data;
  },
  async me() {
    const { data } = await apiClient.get('/auth/me');
    return data;
  },
  async updateProfile({ full_name, phone = '', job_title = '' }) {
    const { data } = await apiClient.patch('/auth/me', { full_name, phone, job_title });
    return data;
  },
  async getSettings() {
    const { data } = await apiClient.get('/auth/settings');
    return data;
  },
  async updateSettings(payload) {
    const { data } = await apiClient.put('/auth/settings', payload);
    return data;
  },
  async changePassword({ current_password, new_password }) {
    const { data } = await apiClient.post('/auth/change-password', {
      current_password,
      new_password,
    });
    return data;
  },
  async deleteAccount({ confirm_email }) {
    const { data } = await apiClient.delete('/auth/me', {
      data: { confirm_email },
    });
    return data;
  },
};

export const contractApi = {
  async previewMask({ file, enablePiiMask = true, extraKeywords = [] }) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('enable_pii_mask', String(enablePiiMask));
    if (Array.isArray(extraKeywords) && extraKeywords.length > 0) {
      formData.append('extra_keywords', JSON.stringify(extraKeywords));
    }
    const { data } = await apiClient.post('/contracts/preview-mask', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async analyze({ file, userRole, enablePiiMask, extraKeywords = [] }) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('user_role', userRole);
    formData.append('enable_pii_mask', String(enablePiiMask));
    if (Array.isArray(extraKeywords) && extraKeywords.length > 0) {
      formData.append('extra_keywords', JSON.stringify(extraKeywords));
    }
    const { data } = await apiClient.post('/contracts/analyze', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async history(limit = 30, offset = 0) {
    const { data } = await apiClient.get('/contracts/history', { params: { limit, offset } });
    return data;
  },
  async detail(analysisId) {
    const { data } = await apiClient.get(`/contracts/${analysisId}`);
    return data;
  },
  async remove(analysisId) {
    const { data } = await apiClient.delete(`/contracts/${analysisId}`);
    return data;
  },
  async clearHistory() {
    const { data } = await apiClient.delete('/contracts/history/all');
    return data;
  },
  async exportHistory(format = 'json') {
    const safeFmt = format === 'csv' ? 'csv' : 'json';
    const { data } = await apiClient.get('/contracts/export', {
      params: { format: safeFmt },
      responseType: 'blob',
    });
    const filename = safeFmt === 'csv' ? 'vi_hopdong_history.csv' : 'vi_hopdong_history.json';
    const url = window.URL.createObjectURL(new Blob([data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return { filename };
  },
  async chat(analysisId, { question, selectedQuote = null }) {
    const { data } = await apiClient.post(`/contracts/${analysisId}/chat`, {
      question,
      selected_quote: selectedQuote,
    });
    return data;
  },
};

export const lawsApi = {
  async list() {
    const { data } = await apiClient.get('/laws');
    return data;
  },
  async create(payload) {
    const { data } = await apiClient.post('/admin/laws', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/admin/laws/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await apiClient.delete(`/admin/laws/${id}`);
    return data;
  },
};

export const adminApi = {
  async getOverview() {
    const { data } = await apiClient.get('/admin/overview');
    return data;
  },
  async listUsers() {
    const { data } = await apiClient.get('/admin/users');
    return data;
  },
  async updateUserRole(userId, role) {
    const { data } = await apiClient.patch(`/admin/users/${userId}/role`, { role });
    return data;
  },
  async deleteUser(userId) {
    const { data } = await apiClient.delete(`/admin/users/${userId}`);
    return data;
  },
  async listAnalyses(params = {}) {
    const { data } = await apiClient.get('/admin/analyses', { params });
    return data;
  },
  async deleteAnalysis(analysisId) {
    const { data } = await apiClient.delete(`/admin/analyses/${analysisId}`);
    return data;
  },
  async reindexLaws() {
    const { data } = await apiClient.post('/admin/laws/reindex');
    return data;
  },
  async uploadLawFile({ file, lawName = '' }) {
    const formData = new FormData();
    formData.append('file', file);
    if (lawName.trim()) {
      formData.append('law_name', lawName.trim());
    }
    const { data } = await apiClient.post('/admin/laws/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async getAiSettings() {
    const { data } = await apiClient.get('/admin/settings');
    return data;
  },
  async updateAiSettings(payload) {
    const { data } = await apiClient.patch('/admin/settings', payload);
    return data;
  },
};

export const systemApi = {
  async health() {
    const { data } = await apiClient.get('/health');
    return data;
  },
};
