import { readStorageWithLegacy, removeStorageWithLegacy, writeStorage } from './brand.js';

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

const USER_KEY = 'dsadeck-user-cache';

const LEGACY_ACCESS_KEY = 'algoflow-access-token';
const LEGACY_REFRESH_KEY = 'algoflow-refresh-token';
const LEGACY_USER_KEY = 'algoflow-user-cache';

// Short-lived access token lives in memory only (never in localStorage).
// Long-lived refresh token is delivered strictly via HttpOnly cookie.
let memoryAccessToken = null;

function purgeLegacyTokenStorage() {
  removeStorageWithLegacy('dsadeck-access-token', LEGACY_ACCESS_KEY);
  removeStorageWithLegacy('dsadeck-refresh-token', LEGACY_REFRESH_KEY);
}

purgeLegacyTokenStorage();

export function getAccessToken() {
  return memoryAccessToken;
}

export function getRefreshToken() {
  return null;
}

export function getCachedUser() {
  try {
    const raw = readStorageWithLegacy(USER_KEY, LEGACY_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveCachedUser(user) {
  if (user) writeStorage(USER_KEY, JSON.stringify(user));
  else removeStorageWithLegacy(USER_KEY, LEGACY_USER_KEY);
}

export function saveTokens({ accessToken }) {
  if (accessToken) memoryAccessToken = accessToken;
  purgeLegacyTokenStorage();
}

export function clearTokens() {
  memoryAccessToken = null;
  purgeLegacyTokenStorage();
  removeStorageWithLegacy(USER_KEY, LEGACY_USER_KEY);
}

let refreshPromise = null;

async function tryRefreshTokens() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        if (!res.ok) {
          // Only wipe session if the refresh cookie is actually rejected (401/403)
          if (res.status === 401 || res.status === 403) {
            clearTokens();
          }
          return false;
        }
        const json = await res.json();
        if (json?.data?.accessToken) {
          saveTokens(json.data);
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

export async function apiRequest(path, options = {}, retry = true) {
  const token = getAccessToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: 'include',
      headers,
    });
  } catch {
    throw {
      message: 'Could not reach the DSADeck API server.',
      recovery: import.meta.env.DEV
        ? 'Start the backend server with "npm run dev" inside /backend, or continue exploring in local preview mode.'
        : 'Check your internet connection and try again in a moment.',
      status: 0,
    };
  }

  if (
    response.status === 401 &&
    retry &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/google') &&
    !path.startsWith('/auth/forgot-password') &&
    !path.startsWith('/auth/reset-password')
  ) {
    const refreshed = await tryRefreshTokens();
    if (refreshed) {
      return apiRequest(path, options, false);
    }
    // Another concurrent request may have just rotated the token — retry once if it changed
    const latestToken = getAccessToken();
    if (latestToken && latestToken !== token) {
      return apiRequest(path, options, false);
    }
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      throw {
        message: payload?.message || 'Your session has expired or you are not signed in.',
        recovery: 'Sign in again to sync your progress, or continue exploring in preview mode.',
        status: 401,
      };
    }
    if (response.status === 404) {
      throw {
        message: payload?.message || 'The requested DSA sheet or problem record was not found.',
        recovery: 'Select one of the available sheets from the hub or reset your active filters.',
        status: 404,
      };
    }
    throw {
      message: payload?.message || `Server returned an unexpected status (${response.status}).`,
      recovery: 'Retry the request in a moment. Your local changes remain safe in this browser.',
      status: response.status,
    };
  }

  return payload;
}

export const authApi = {
  async register({ name, email, password }) {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }, false);
    saveTokens(res.data);
    saveCachedUser(res.data.user);
    return res.data.user;
  },
  async login({ email, password }) {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, false);
    saveTokens(res.data);
    saveCachedUser(res.data.user);
    return res.data.user;
  },
  async googleLogin(credential) {
    const res = await apiRequest('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }, false);
    saveTokens(res.data);
    saveCachedUser(res.data.user);
    return res.data.user;
  },
  async forgotPassword(email) {
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }, false);
  },
  async resetPassword({ token, password }) {
    return apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    }, false);
  },
  async me() {
    const res = await apiRequest('/auth/me');
    saveCachedUser(res.data.user);
    return res.data.user;
  },
  async logout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' }, false);
    } finally {
      clearTokens();
    }
  },
};

export const sheetsApi = {
  async list() {
    const res = await apiRequest('/sheets');
    return res.data.sheets;
  },
  async getBySlug(slug) {
    const res = await apiRequest(`/sheets/${encodeURIComponent(slug)}`);
    return res.data;
  },
};

export const progressApi = {
  async update(questionId, { status, notes }) {
    const body = {};
    if (status !== undefined) body.status = status;
    if (notes !== undefined) body.notes = notes;
    const res = await apiRequest(`/progress/${encodeURIComponent(questionId)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    return res.data.progress;
  },
};

export const analyticsApi = {
  async getHeatmap() {
    const res = await apiRequest('/analytics/heatmap');
    return res.data.heatmap;
  },
  async getSummary() {
    const res = await apiRequest('/analytics/summary');
    return res.data;
  },
};

export const integrationsApi = {
  async linkLeetCode(username) {
    const res = await apiRequest('/integrations/leetcode', {
      method: 'PATCH',
      body: JSON.stringify({ username }),
    });
    return res;
  },
  async unlinkLeetCode() {
    const res = await apiRequest('/integrations/leetcode', {
      method: 'DELETE',
    });
    return res;
  },
  async syncLeetCode() {
    const res = await apiRequest('/integrations/leetcode/sync', {
      method: 'POST',
    });
    return res;
  },
};
