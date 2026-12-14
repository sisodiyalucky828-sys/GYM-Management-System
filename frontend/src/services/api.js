function resolveApiBase() {
  const configured = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '').trim();
  if (configured) {
    const clean = configured.replace(/\/+$/, '');
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }
  return import.meta.env.DEV
    ? '/api'
    : 'https://gym-management-system-2u79.onrender.com/api';
}

const API_BASE = resolveApiBase();

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (API_BASE.startsWith('http') && url.startsWith('/')) {
    const origin = API_BASE.replace(/\/api$/, '');
    return `${origin}${url}`;
  }
  return url;
}
async function request(path, options = {}) {
  const token = options.skipAuth ? null : localStorage.getItem('fitzone_token');
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const { skipAuth: _skipAuth, ...fetchOptions } = options;
  const method = (fetchOptions.method || 'GET').toUpperCase();
  const canRetryNetwork =
    method === 'GET' || path === '/auth/login' || path === '/auth/register' || path.startsWith('/public/');

  let res;
  const maxAttempts = canRetryNetwork ? 3 : 1;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      res = await fetch(`${API_BASE}${path}`, {
        ...fetchOptions,
        headers,
      });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 2500));
        continue;
      }
      break;
    } catch (networkErr) {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 2500));
        continue;
      }
      throw new Error(
        'Unable to reach the server right now (backend may be waking up or blocked by CORS/network). Please wait 20 seconds and try again.'
      );
    }
  }

  if (res.status === 204) return null;

  const contentType = res.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await res.json().catch(() => ({}))
    : await res.text().catch(() => '');

  if (!res.ok) {
    const msg =
      (payload && typeof payload === 'object' && (payload.message || payload.error)) ||
      (typeof payload === 'string' && payload) ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return payload;
}

async function downloadBlob(path, filename) {
  const token = localStorage.getItem('fitzone_token');
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || `Download failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const api = {
  public: {
    homeOverview: () => request('/public/overview'),
    submitInquiry: (body) => request('/public/inquiry', { method: 'POST', body: JSON.stringify(body) }),
  },
  auth: {
    login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body), skipAuth: true }),
    register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body), skipAuth: true }),
    me: () => request('/auth/me'),
  },
  dashboard: {
    adminStats: () => request('/admin/dashboard'),
  },
  members: {
    list: (params = {}) => {
      const q = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'ALL')
      ).toString();
      return request(`/admin/members${q ? `?${q}` : ''}`);
    },
    getById: (id) => request(`/admin/members/${id}`),
    create: (body) => request('/admin/members', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/admin/members/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/admin/members/${id}`, { method: 'DELETE' }),
    uploadPhoto: (id, file) => {
      const form = new FormData();
      form.append('photo', file);
      return request(`/admin/members/${id}/photo`, { method: 'POST', body: form });
    },
  },
  plans: {
    list: () => request('/plans'),
    create: (body) => request('/admin/plans', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/admin/plans/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/admin/plans/${id}`, { method: 'DELETE' }),
  },
  memberships: {
    list: (filter = 'ALL') => request(`/admin/memberships?filter=${encodeURIComponent(filter)}`),
    activateOrRenew: (body) => request('/admin/memberships/renew', { method: 'POST', body: JSON.stringify(body) }),
    refreshStatuses: () => request('/admin/memberships/refresh-statuses', { method: 'POST' }),
  },
  attendance: {
    today: () => request('/admin/attendance/today'),
    currentlyInside: () => request('/admin/attendance/inside'),
    history: (search = '', month = '') => {
      const q = new URLSearchParams();
      if (search) q.set('search', search);
      if (month) q.set('month', month);
      return request(`/admin/attendance/history${q.toString() ? `?${q}` : ''}`);
    },
    monthlySummary: (month = '') => request(`/admin/attendance/monthly-report${month ? `?month=${month}` : ''}`),
    checkIn: (memberId, notes = '') =>
      request('/admin/attendance/check-in', { method: 'POST', body: JSON.stringify({ memberId, notes }) }),
    checkOut: (memberId) =>
      request('/admin/attendance/check-out', { method: 'POST', body: JSON.stringify({ memberId }) }),
  },
  payments: {
    list: (status = 'ALL') => request(`/admin/payments?status=${encodeURIComponent(status)}`),
    revenueSummary: () => request('/admin/payments/revenue-summary'),
    recordOffline: (body) => request('/admin/payments/offline', { method: 'POST', body: JSON.stringify(body) }),
    initiateOnlineOrder: (body) =>
      request('/payments/online/initiate', { method: 'POST', body: JSON.stringify(body) }),
    verifyOnlineOrder: (body) =>
      request('/payments/online/verify', { method: 'POST', body: JSON.stringify(body) }),
    receipt: (id) => request(`/payments/${id}/receipt`),
  },
  notifications: {
    list: () => request('/admin/notifications'),
    runSweep: () => request('/admin/notifications/run-expiry-sweep', { method: 'POST' }),
    sendCustom: (body) => request('/admin/notifications/send', { method: 'POST', body: JSON.stringify(body) }),
    channelConfig: () => request('/admin/notifications/config'),
    saveWhatsappConfig: (body) =>
      request('/admin/notifications/whatsapp-config', { method: 'POST', body: JSON.stringify(body) }),
    retryPendingWhatsapp: () =>
      request('/admin/notifications/retry-pending-whatsapp', { method: 'POST' }),
    markSent: (id) => request(`/admin/notifications/${id}/mark-sent`, { method: 'PUT' }),
  },
  trainers: {
    list: () => request('/trainers'),
    create: (body) => request('/admin/trainers', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/admin/trainers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/admin/trainers/${id}`, { method: 'DELETE' }),
    assignments: () => request('/admin/trainers/assignments'),
    assign: (body) => request('/admin/trainers/assign', { method: 'POST', body: JSON.stringify(body) }),
  },
  workouts: {
    plans: () => request('/workouts/plans'),
    createPlan: (body) => request('/admin/workouts/plans', { method: 'POST', body: JSON.stringify(body) }),
    exercises: () => request('/workouts/exercises'),
    createExercise: (body) => request('/admin/workouts/exercises', { method: 'POST', body: JSON.stringify(body) }),
    assignPlanToMember: (body) =>
      request('/admin/workouts/assign', { method: 'POST', body: JSON.stringify(body) }),
    memberProgress: (memberId) => request(`/admin/workouts/progress/${memberId}`),
    logProgress: (body) => request('/workouts/progress', { method: 'POST', body: JSON.stringify(body) }),
  },
  reports: {
    preview: (type, params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/admin/reports/${type}${q ? `?${q}` : ''}`);
    },
    exportPdf: (type, params = {}) => {
      const q = new URLSearchParams(params).toString();
      return downloadBlob(`/admin/reports/${type}/export/pdf${q ? `?${q}` : ''}`, `fitzone-${type}-report.pdf`);
    },
    exportExcel: (type, params = {}) => {
      const q = new URLSearchParams(params).toString();
      return downloadBlob(`/admin/reports/${type}/export/excel${q ? `?${q}` : ''}`, `fitzone-${type}-report.xlsx`);
    },
  },
  memberPortal: {
    dashboard: () => request('/member/dashboard'),
    updateProfile: (body) => request('/member/profile', { method: 'PUT', body: JSON.stringify(body) }),
    uploadMyPhoto: (file) => {
      const form = new FormData();
      form.append('photo', file);
      return request('/member/profile/photo', { method: 'POST', body: form });
    },
    attendance: () => request('/member/attendance'),
    payments: () => request('/member/payments'),
    workouts: () => request('/member/workouts'),
    notifications: () => request('/member/notifications'),
    markNotificationRead: (id) => request(`/member/notifications/${id}/read`, { method: 'PUT' }),
  },
  settings: {
    get: () => request('/admin/settings'),
    update: (body) => request('/admin/settings', { method: 'PUT', body: JSON.stringify(body) }),
  },
};
