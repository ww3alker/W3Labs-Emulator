const backendUrl = window.w3labs?.backendUrl || "";

async function request(path, options = {}) {
  const response = await fetch(`${backendUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (!response.ok) {
    let message = `Falha na requisição (${response.status})`;
    try {
      const payload = await response.json();
      message = payload.detail || message;
    } catch {}
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  health: () => request("/api/health"),
  consoles: () => request("/api/consoles"),
  games: (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined) search.set(key, String(value));
    });
    return request(`/api/games?${search}`);
  },
  game: (id) => request(`/api/games/${id}`),
  recentGames: () => request("/api/games/recent?limit=8"),
  stats: () => request("/api/games/stats"),
  updateGame: (id, payload) => request(`/api/games/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  refreshMetadata: (id) => request(`/api/games/${id}/metadata`, { method: "POST" }),
  updateConsole: (id, payload) => request(`/api/consoles/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  scanStatus: () => request("/api/games/scan/status"),
  scan: (consoleId) => request(consoleId ? `/api/consoles/${consoleId}/scan` : "/api/games/scan", {
    method: "POST",
    body: JSON.stringify({ enrich: true, force_hash: false }),
  }),
  settings: () => request("/api/settings"),
  updateSettings: (settings) => request("/api/settings", { method: "PUT", body: JSON.stringify({ settings }) }),
  profiles: () => request("/api/settings/controllers"),
  saveProfile: (profile) => request("/api/settings/controllers", { method: "POST", body: JSON.stringify(profile) }),
  emulatorStatus: () => request("/api/emulator/status"),
  launch: (gameId, options) => request("/api/emulator/launch", { method: "POST", body: JSON.stringify({ game_id: gameId, ...options }) }),
  emulatorAction: (action, slot = 1) => request("/api/emulator/action", { method: "POST", body: JSON.stringify({ action, slot }) }),
};

export function cacheUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.replace(/\\/g, "/").replace(/^\/+/, "");
  return `${backendUrl}/cache/${normalized.split("/").map(encodeURIComponent).join("/")}`;
}

export function saveUrl(path) {
  if (!path) return null;
  const normalized = path.replace(/\\/g, "/");
  const marker = "/saves/";
  const index = normalized.toLowerCase().lastIndexOf(marker);
  if (index < 0) return null;
  return `${backendUrl}/saves/${normalized.slice(index + marker.length).split("/").map(encodeURIComponent).join("/")}`;
}

export function websocketUrl() {
  if (backendUrl) return `${backendUrl.replace(/^http/, "ws")}/ws`;
  return `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws`;
}
