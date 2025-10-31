// API utility functions
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// Get auth token from localStorage
const getAuthToken = () => {
  return localStorage.getItem('token');
};

// Set auth token in localStorage
export const setAuthToken = (token) => {
  localStorage.setItem('token', token);
};

// Remove auth token from localStorage
export const removeAuthToken = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

// Get user from localStorage
export const getUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

// Set user in localStorage
export const setUser = (user) => {
  localStorage.setItem('user', JSON.stringify(user));
};

// Generic fetch wrapper with auth
const fetchWithAuth = async (endpoint, options = {}) => {
  const token = getAuthToken();
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    // Token expired or invalid
    removeAuthToken();
    window.location.href = '/login';
    throw new Error('Authentication required');
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || data.error || 'Request failed');
  }

  return data;
};

// Auth API
export const authAPI = {
  login: async (email, password) => {
    const data = await fetchWithAuth('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    
    if (data.accessToken) {
      setAuthToken(data.accessToken);
      setUser(data.user);
    }
    
    return data;
  },

  register: async (name, email, password, role = 'student') => {
    const data = await fetchWithAuth('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    
    if (data.accessToken) {
      setAuthToken(data.accessToken);
      setUser(data.user);
    }
    
    return data;
  },

  logout: () => {
    removeAuthToken();
  },

  getProfile: () => fetchWithAuth('/api/auth/me'),
};

// Assignments API
export const assignmentsAPI = {
  getAll: () => fetchWithAuth('/api/assignments'),
  
  getById: (id) => fetchWithAuth(`/api/assignments/${id}`),
  
  create: (assignmentData) => fetchWithAuth('/api/assignments', {
    method: 'POST',
    body: JSON.stringify(assignmentData),
  }),
  
  update: (id, assignmentData) => fetchWithAuth(`/api/assignments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(assignmentData),
  }),
  
  delete: (id) => fetchWithAuth(`/api/assignments/${id}`, {
    method: 'DELETE',
  }),
};

// Groups API
export const groupsAPI = {
  getAll: () => fetchWithAuth('/api/groups'),
  
  getById: (id) => fetchWithAuth(`/api/groups/${id}`),
  
  create: (groupData) => fetchWithAuth('/api/groups', {
    method: 'POST',
    body: JSON.stringify(groupData),
  }),
  
  invite: (groupId, email) => fetchWithAuth(`/api/groups/${groupId}/invite`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),
  
  confirmSubmission: (groupId, assignmentId) => 
    fetchWithAuth(`/api/groups/${groupId}/assignments/${assignmentId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};

export default {
  auth: authAPI,
  assignments: assignmentsAPI,
  groups: groupsAPI,
};

