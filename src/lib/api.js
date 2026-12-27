const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

let memoryToken = null;

export function getAdminToken() {
  return memoryToken;
}

export function setAdminToken(token) {
  memoryToken = token || null;
}

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };

  if (auth && memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: "include",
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

  logout: () =>
    request("/api/auth/logout", { method: "POST", auth: true }),

  me: () =>
    request("/api/auth/me", { auth: true }),

  getSummary: (month) =>
    request(`/api/summary?month=${encodeURIComponent(month)}`),

  getConfig: () => request("/api/config"),
  updateConfig: (payload) =>
    request("/api/config", { method: "PATCH", body: payload, auth: true }),

  getFlats: () => request("/api/flats"),
  createFlat: (payload) =>
    request("/api/flats", { method: "POST", body: payload, auth: true }),
  updateFlat: (id, payload) =>
    request(`/api/flats/${id}`, { method: "PUT", body: payload, auth: true }),
  deleteFlat: (id) =>
    request(`/api/flats/${id}`, { method: "DELETE", auth: true }),

  getPayments: (month) =>
    request(
      month
        ? `/api/payments?month=${encodeURIComponent(month)}`
        : "/api/payments"
    ),
  createPayment: (payload) =>
    request("/api/payments", { method: "POST", body: payload, auth: true }),
  deletePayment: (id) =>
    request(`/api/payments/${id}`, { method: "DELETE", auth: true }),
  updatePayment: (id, payload) =>
    request(`/api/payments/${id}`, { method: "PATCH", body: payload, auth: true }),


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
  updateExpense: (id, payload) =>
    request(`/api/expenses/${id}`, { method: "PATCH", body: payload, auth: true }),


  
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