const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const TOKEN_KEY = "rimjhim_admin_token";

export function getAdminToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token) {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };

  if (auth) {
    const token = getAdminToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  login: (credentials) =>
    request("/api/auth/login", { method: "POST", body: credentials }),

  getSummary: (month) =>
    request(`/api/summary?month=${encodeURIComponent(month)}`, { auth: true }),

  getConfig: () => request("/api/config"),
  updateConfig: (payload) =>
    request("/api/config", { method: "PATCH", body: payload, auth: true }),

  getFlats: () => request("/api/flats", { auth: true }),
  updateFlat: (id, payload) =>
    request(`/api/flats/${id}`, { method: "PATCH", body: payload, auth: true }),

  getPayments: (month) =>
    request(month ? `/api/payments?month=${encodeURIComponent(month)}` : "/api/payments"),
  createPayment: (payload) =>
    request("/api/payments", { method: "POST", body: payload, auth: true }),
  deletePayment: (id) =>
    request(`/api/payments/${id}`, { method: "DELETE", auth: true }),

  getExpenses: (month, category) => {
    const params = new URLSearchParams();
    if (month) params.set("month", month);
    if (category && category !== "সব") params.set("category", category);
    const qs = params.toString();
    return request(qs ? `/api/expenses?${qs}` : "/api/expenses");
  },
  createExpense: (payload) =>
    request("/api/expenses", { method: "POST", body: payload, auth: true }),
  deleteExpense: (id) =>
    request(`/api/expenses/${id}`, { method: "DELETE", auth: true }),

  getAdvances: () => request("/api/advances"),
  createAdvance: (payload) =>
    request("/api/advances", { method: "POST", body: payload, auth: true }),
  settleAdvance: (id, amount) =>
    request(`/api/advances/${id}/settle`, {
      method: "PATCH",
      body: { amount },
      auth: true,
    }),
};