const API_BASE_URL = "https://hiring-dev.internal.kloudspot.com";

interface LoginParams { email: string | null; password: string | null }

async function request<T = any>(path: string, token?: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) {
    const message = typeof data === "string" ? data : data?.message || data?.error || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return { status: response.status, data };
}

export const loginUser = ({ email, password }: LoginParams) =>
  request("/api/auth/login", undefined, { method: "POST", body: JSON.stringify({ email, password }) });


const analyticsRequest = (path: string, siteId: string, fromUtc: number | null, toUtc: number | null, token: string) =>
  request(path, token, { method: "POST", body: JSON.stringify({ siteId, fromUtc, toUtc }) });

const fetchEntryExit = (path: string, siteId: string, fromUtc: number | null, toUtc: number | null, token: string,pageSize:number,pageNumber:number) =>
  request(path, token, { method: "POST", body: JSON.stringify({ siteId, fromUtc, toUtc,pageSize,pageNumber }) });

export const footFall = (siteId: string, fromUtc: number | null, toUtc: number | null, token: string) => analyticsRequest("/api/analytics/footfall", siteId, fromUtc, toUtc, token);
export const dwellTime = (siteId: string, fromUtc: number | null, toUtc: number | null, token: string) => analyticsRequest("/api/analytics/dwell", siteId, fromUtc, toUtc, token);
export const overallOccupancy = (siteId: string, fromUtc: number | null, toUtc: number | null, token: string) => analyticsRequest("/api/analytics/occupancy", siteId, fromUtc, toUtc, token);
export const demographics = (siteId: string, fromUtc: number | null, toUtc: number | null, token: string) => analyticsRequest("/api/analytics/demographics", siteId, fromUtc, toUtc, token);
export const entryExit = (siteId: string, fromUtc: number | null, toUtc: number | null, token: string,pageSize:number,pageNumber:number) => fetchEntryExit("/api/analytics/entry-exit", siteId, fromUtc, toUtc, token,pageSize,pageNumber);
export const getSites = (token: string) => request("/api/sites", token, { method: "GET" });
export { API_BASE_URL };
