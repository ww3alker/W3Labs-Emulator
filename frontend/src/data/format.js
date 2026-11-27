export const CONSOLE_COLORS = {
  nes: "#ef5350", snes: "#b39ddb", n64: "#42a5f5", ps1: "#78909c", ps2: "#5c6bc0",
  ps3: "#29b6f6", xbox: "#66bb6a", xbox360: "#9ccc65", psp: "#26c6da", gamecube: "#ab47bc", wii: "#42d5d0", switch: "#ef5350",
};

export const CONSOLE_SHORT = {
  nes: "NES", snes: "SNES", n64: "N64", ps1: "PS1", ps2: "PS2", ps3: "PS3",
  xbox: "XBOX", xbox360: "X360", psp: "PSP", gamecube: "GCN", wii: "WII", switch: "SWITCH",
};

export function formatPlaytime(seconds = 0) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}min`;
  if (minutes > 0) return `${minutes} min`;
  return "Ainda não jogado";
}

export function formatRelative(dateValue) {
  if (!dateValue) return "Nunca iniciado";
  const date = new Date(dateValue);
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Agora";
  if (minutes < 60) return `Há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Ontem";
  if (days < 30) return `Há ${days} dias`;
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

export function titleInitials(title = "") {
  return title.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

export function releaseYear(dateValue) {
  return dateValue ? new Date(`${dateValue.slice(0, 10)}T12:00:00`).getFullYear() : null;
}
