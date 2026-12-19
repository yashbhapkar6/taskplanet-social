const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'tp_social_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch (_err) {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch (_err) {
    // Ignore storage quota / privacy mode failures
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const error = new Error(
      (data && data.message) || `Request failed (${response.status})`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  signup: (payload) =>
    request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => request('/api/auth/me'),
  updateProfile: (payload) =>
    request('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Posts
  getPosts: ({ filter = 'all', search = '', page = 1, limit = 20 } = {}) => {
    const params = new URLSearchParams();
    params.set('filter', filter);
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (search.trim()) {
      params.set('search', search.trim());
    }
    return request(`/api/posts?${params.toString()}`);
  },
  createPost: (payload) =>
    request('/api/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deletePost: (postId) =>
    request(`/api/posts/${postId}`, {
      method: 'DELETE',
    }),
  toggleLike: (postId) =>
    request(`/api/posts/${postId}/like`, {
      method: 'POST',
    }),
  addComment: (postId, text) =>
    request(`/api/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  deleteComment: (postId, commentId) =>
    request(`/api/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
    }),
};
