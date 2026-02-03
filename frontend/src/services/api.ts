import axios from 'axios';
import type {
  AuthResponse,
  LoginCredentials,
  RegisterData,
  User,
  Account,
  CreateAccountData,
  UpdateAccountData,
  YearlyDataResponse,
  InitialYearData,
} from '../types';

const api = axios.create({
  baseURL: '/api',
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authApi = {
  register: async (data: RegisterData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/register', data);
    return response.data;
  },

  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', credentials);
    return response.data;
  },

  getProfile: async (): Promise<User> => {
    const response = await api.get<User>('/auth/me');
    return response.data;
  },

  updateProfile: async (data: Partial<User>): Promise<User> => {
    const response = await api.put<User>('/auth/me', data);
    return response.data;
  },
};

// Accounts
export const accountsApi = {
  list: async (includeInactive = false): Promise<Account[]> => {
    const response = await api.get<Account[]>('/accounts', {
      params: { includeInactive },
    });
    return response.data;
  },

  create: async (data: CreateAccountData): Promise<Account> => {
    const response = await api.post<Account>('/accounts', data);
    return response.data;
  },

  get: async (id: string): Promise<Account> => {
    const response = await api.get<Account>(`/accounts/${id}`);
    return response.data;
  },

  update: async (id: string, data: UpdateAccountData): Promise<Account> => {
    const response = await api.put<Account>(`/accounts/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/accounts/${id}`);
  },

  reorder: async (accountIds: string[]): Promise<Account[]> => {
    const response = await api.post<Account[]>('/accounts/reorder', { accountIds });
    return response.data;
  },
};

// Years / Projections
export const yearsApi = {
  getAll: async (): Promise<YearlyDataResponse> => {
    const response = await api.get<YearlyDataResponse>('/years');
    return response.data;
  },

  getYear: async (year: number): Promise<unknown> => {
    const response = await api.get(`/years/${year}`);
    return response.data;
  },

  updateYear: async (
    year: number,
    accountId: string,
    data: {
      startingAmount?: number;
      contributionAmount?: number;
      endAmount?: number;
      isProjected?: boolean;
    }
  ): Promise<unknown> => {
    const response = await api.put(`/years/${year}`, { accountId, ...data });
    return response.data;
  },

  generate: async (startYear?: number, endAge?: number): Promise<{ message: string; count: number }> => {
    const response = await api.post<{ message: string; count: number }>('/years/generate', {
      startYear,
      endAge,
    });
    return response.data;
  },

  setInitial: async (data: InitialYearData): Promise<{ message: string; count: number }> => {
    const response = await api.post<{ message: string; count: number }>('/years/initial', data);
    return response.data;
  },

  clear: async (): Promise<void> => {
    await api.delete('/years');
  },
};

// Import/Export
export const importExportApi = {
  importExcel: async (file: File): Promise<{ success: boolean; yearsImported: number; errors: string[] }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/import/excel', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  exportExcel: async (): Promise<Blob> => {
    const response = await api.get('/export/excel', {
      responseType: 'blob',
    });
    return response.data;
  },
};

export default api;
