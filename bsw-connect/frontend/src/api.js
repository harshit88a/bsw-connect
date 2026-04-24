const BASE = (import.meta.env.VITE_API_URL || "").trim();

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || "Request failed");
  }
  return res.json();
}

// User profiles (cross-device persistence)
export const getAllUserProfiles = ()         => request("/api/users");
export const saveUserProfile    = (userData) => request("/api/users", { method: "POST", body: JSON.stringify(userData) });
export const getUserProfile     = (email)    => request(`/api/users/${encodeURIComponent(email)}`);
export const updateUserProfile  = (email, updates) => request(`/api/users/${encodeURIComponent(email)}`, { method: "PATCH", body: JSON.stringify(updates) });
export const deleteUserProfile  = (email)    => request(`/api/users/${encodeURIComponent(email)}`, { method: "DELETE" });

// Interests & matches
export const expressInterest = (from_id, to_id) => request("/api/interests", { method: "POST", body: JSON.stringify({ from_id, to_id }) });
export const removeInterest  = (from_id, to_id) => request(`/api/interests/${encodeURIComponent(from_id)}/${encodeURIComponent(to_id)}`, { method: "DELETE" });
export const getInterests    = (id)              => request(`/api/interests/${encodeURIComponent(id)}`);
export const getMatches      = (id)              => request(`/api/matches/${encodeURIComponent(id)}`);

// App settings (networking toggle)
export const getNetworkingStatus = ()          => request("/api/settings");
export const setNetworkingStatus = (enabled, adminPassword) =>
  request("/api/settings", { method: "POST", body: JSON.stringify({ networkingEnabled: enabled, adminPassword }) });
