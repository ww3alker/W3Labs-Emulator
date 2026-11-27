import { useCallback, useEffect, useState } from "react";
import { AppProvider, useApp } from "./hooks/useAppContext";
import { useGamepadNavigation } from "./hooks/useGamepadNavigation";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import Library from "./components/Library";
import Settings from "./components/Settings";
import CoreManager from "./components/CoreManager";
import GameDetailModal from "./components/GameDetailModal";
import InGameOverlay from "./components/InGameOverlay";

function currentRoute() {
  return window.location.hash.replace(/^#/, "") || "/";
}

function EmulatorApp() {
  const { settings, activeEmulator, notify, updateGame } = useApp();
  const [route, setRoute] = useState(currentRoute);
  const [selectedGame, setSelectedGame] = useState(null);
  const isOverlay = route === "/overlay";

  useEffect(() => {
    const onHashChange = () => {
      setRoute(currentRoute());
      setSelectedGame(null);
      document.querySelector("main")?.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("overlay-body", isOverlay);
    return () => document.body.classList.remove("overlay-body");
  }, [isOverlay]);

  const navigate = useCallback((target) => {
    if (currentRoute() === target) {
      setSelectedGame(null);
      document.querySelector("main")?.scrollTo({ top: 0 });
      return;
    }
    window.location.hash = target;
  }, []);

  const closeOverlay = useCallback(() => {
    if (window.w3labs?.hideQuickMenu) window.w3labs.hideQuickMenu();
    else navigate("/");
  }, [navigate]);

  const quickMenu = useCallback(() => {
    if (!activeEmulator.active) {
      notify("Inicie um jogo para abrir o menu rápido.", "info");
      return;
    }
    if (window.w3labs?.showQuickMenu) window.w3labs.showQuickMenu();
    else navigate("/overlay");
  }, [activeEmulator.active, navigate, notify]);

  const goBack = useCallback(() => {
    if (selectedGame) setSelectedGame(null);
    else if (isOverlay) closeOverlay();
    else if (route !== "/") navigate("/");
  }, [closeOverlay, isOverlay, navigate, route, selectedGame]);

  const { controller } = useGamepadNavigation({
    confirmButton: settings["controller.confirm_button"] || "south",
    onBack: goBack,
    onQuickMenu: quickMenu,
    onToggleFavorite: async (gameId) => {
      const game = selectedGame?.id === gameId ? selectedGame : null;
      if (!game) return;
      try { setSelectedGame(await updateGame(gameId, { is_favorite: !game.is_favorite })); } catch (error) { notify(error.message, "error"); }
    },
    routeKey: `${route}:${selectedGame?.id || "none"}`,
  });

  if (isOverlay) return <InGameOverlay onClose={closeOverlay}/>;

  let page;
  if (route.startsWith("/library")) page = <Library route={route} onOpenGame={setSelectedGame}/>;
  else if (route.startsWith("/settings")) page = <Settings/>;
  else if (route.startsWith("/cores")) page = <CoreManager/>;
  else page = <Dashboard navigate={navigate} onOpenGame={setSelectedGame} onQuickMenu={quickMenu}/>;

  return (
    <>
      <Layout route={route.split("?")[0]} navigate={navigate} controller={controller} onQuickMenu={quickMenu}>{page}</Layout>
      {selectedGame && <GameDetailModal game={selectedGame} onClose={() => setSelectedGame(null)}/>}
    </>
  );
}

export default function App() {
  return <AppProvider><EmulatorApp/></AppProvider>;
}
