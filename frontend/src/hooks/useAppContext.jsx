import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../services/api";
import { useBackendWS } from "./useBackendWS";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [consoles, setConsoles] = useState([]);
  const [recentGames, setRecentGames] = useState([]);
  const [stats, setStats] = useState({ total: 0, favorites: 0, playtime_seconds: 0, save_states: 0 });
  const [settings, setSettings] = useState({});
  const [profiles, setProfiles] = useState([]);
  const [activeEmulator, setActiveEmulator] = useState({ active: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [scanProgress, setScanProgress] = useState({ running: false, processed: 0, total: 0 });
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((message, type = "info") => {
    setToast({ message, type, id: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    const results = await Promise.allSettled([
      api.consoles(), api.recentGames(), api.stats(), api.settings(), api.profiles(), api.emulatorStatus(),
    ]);
    const failed = results.find((result) => result.status === "rejected");
    if (failed) setError(failed.reason.message);
    const [consoleResult, recentResult, statsResult, settingsResult, profilesResult, emulatorResult] = results;
    if (consoleResult.status === "fulfilled") setConsoles(consoleResult.value);
    if (recentResult.status === "fulfilled") setRecentGames(recentResult.value);
    if (statsResult.status === "fulfilled") setStats(statsResult.value);
    if (settingsResult.status === "fulfilled") setSettings(settingsResult.value);
    if (profilesResult.status === "fulfilled") setProfiles(profilesResult.value);
    if (emulatorResult.status === "fulfilled") setActiveEmulator(emulatorResult.value);
    setLoading(false);
    return !failed;
  }, []);

  useEffect(() => {
    refresh();
    return () => clearTimeout(toastTimer.current);
  }, [refresh]);

  const handleEvent = useCallback((event) => {
    if (event.type === "connected") api.scanStatus().then(setScanProgress).catch(() => {});
    if (event.type === "scan.progress") setScanProgress(event.data);
    if (event.type === "scan.completed") {
      setScanProgress(event.data);
      notify(`Biblioteca atualizada: ${event.data.added} novos, ${event.data.updated} verificados.`, "success");
      refresh();
    }
    if (event.type === "emulator.started") {
      setActiveEmulator({ active: true, ...event.data });
      notify(`${event.data.title} iniciado. Pressione F1 para o menu rápido.`, "success");
    }
    if (event.type === "emulator.stopped") {
      setActiveEmulator({ active: false });
      refresh();
    }
    if (event.type === "emulator.telemetry" && event.data.status === "running") {
      setActiveEmulator({ active: true, ...event.data });
    }
    if (event.type === "emulator.quick_menu") {
      window.w3labs?.showQuickMenu?.();
    }
  }, [notify, refresh]);

  const { connected } = useBackendWS(handleEvent);

  const updateSettings = useCallback(async (values) => {
    const payload = Object.entries(values).map(([key, value]) => ({ key, value }));
    const updated = await api.updateSettings(payload);
    setSettings(updated);
    return updated;
  }, []);

  const updateGame = useCallback(async (id, payload) => {
    const game = await api.updateGame(id, payload);
    setRecentGames((games) => games.map((item) => item.id === id ? { ...item, ...game } : item));
    setStats((current) => ({ ...current, favorites: current.favorites + (payload.is_favorite === undefined ? 0 : payload.is_favorite ? 1 : -1) }));
    return game;
  }, []);

  const updateConsole = useCallback(async (id, payload) => {
    const updated = await api.updateConsole(id, payload);
    setConsoles((items) => items.map((item) => item.id === id ? { ...item, ...updated } : item));
    return updated;
  }, []);

  const applyRomRoot = useCallback(async (directory) => {
    await updateSettings({ "paths.roms_root": directory });
    await Promise.all(consoles.map((console) => updateConsole(console.id, {
      rom_directory: `${directory.replace(/[\\/]+$/, "")}/${console.slug}`,
    })));
    await refresh();
    notify("Pastas de ROMs atualizadas para todos os consoles.", "success");
  }, [consoles, notify, refresh, updateConsole, updateSettings]);

  const scan = useCallback(async (consoleId) => {
    await api.scan(consoleId);
    setScanProgress({ running: true, processed: 0, total: 0 });
    notify(consoleId ? "Verificação do console iniciada." : "Verificação da biblioteca iniciada.");
  }, [notify]);

  const launch = useCallback(async (gameId, options) => {
    const result = await api.launch(gameId, options);
    setActiveEmulator({ active: true, ...result });
    return result;
  }, []);

  const emulatorAction = useCallback(async (action, slot) => api.emulatorAction(action, slot), []);

  const value = useMemo(() => ({
    consoles, recentGames, stats, settings, profiles, activeEmulator, loading, error, connected,
    scanProgress, toast, notify, refresh, updateSettings, updateGame, updateConsole, applyRomRoot,
    scan, launch, emulatorAction, setToast,
  }), [consoles, recentGames, stats, settings, profiles, activeEmulator, loading, error, connected, scanProgress, toast, notify, refresh, updateSettings, updateGame, updateConsole, applyRomRoot, scan, launch, emulatorAction]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp deve ser usado dentro de AppProvider");
  return context;
}
