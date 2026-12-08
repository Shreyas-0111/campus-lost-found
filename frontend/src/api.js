const TOKEN_KEY = "clf_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(path, { method = "GET", body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(`/api${path}`, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  register: (b) => request("/auth/register", { method: "POST", body: b }),
  login: (b) => request("/auth/login", { method: "POST", body: b }),
  me: () => request("/auth/me"),
  items: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return request(`/items${qs ? `?${qs}` : ""}`);
  },
  mine: () => request("/items/mine/list"),
  pendingClaims: () => request("/items/claims/pending"),
  item: (id) => request(`/items/${id}`),
  matches: (id) => request(`/items/${id}/matches`),
  create: (form) => request("/items", { method: "POST", form }),
  claim: (id, note) => request(`/items/${id}/claim`, { method: "POST", body: { note } }),
  resolve: (id, approve) => request(`/items/${id}/resolve`, { method: "POST", body: { approve } }),
  close: (id) => request(`/items/${id}/close`, { method: "POST" }),
};
