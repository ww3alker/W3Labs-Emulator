import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, CircleAlert, Gamepad2, HardDrive, Home, Library, LoaderCircle, Search,
  Settings2, ShieldCheck, Sparkles, X, Minus, Square, Wifi, WifiOff, Zap,
} from "lucide-react";
import { useApp } from "../hooks/useAppContext";

const navigation = [
  { route: "/", label: "Início", icon: Home },
  { route: "/library", label: "Biblioteca", icon: Library },
  { route: "/cores", label: "Cores e BIOS", icon: HardDrive },
  { route: "/settings", label: "Configurações", icon: Settings2 },
];

function WindowControls() {
  if (!window.w3labs) return null;
  return (
    <div className="window-controls no-drag flex h-full items-center">
      <button className="grid h-full w-11 place-items-center text-white/45 transition hover:bg-white/5 hover:text-white" onClick={() => window.w3labs?.minimize?.()} aria-label="Minimizar"><Minus size={15}/></button>
      <button className="grid h-full w-11 place-items-center text-white/45 transition hover:bg-white/5 hover:text-white" onClick={() => window.w3labs?.maximize?.()} aria-label="Maximizar"><Square size={13}/></button>
      <button className="grid h-full w-11 place-items-center text-white/45 transition hover:bg-[#e25555] hover:text-white" onClick={() => window.w3labs?.close?.()} aria-label="Fechar"><X size={16}/></button>
    </div>
  );
}

export function Toast() {
  const { toast, setToast } = useApp();
  return (
    <AnimatePresence>
      {toast && (
        <motion.div initial={{ opacity: 0, y: 20, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .98 }} className="pointer-events-auto fixed bottom-6 left-1/2 z-[120] w-[min(92vw,560px)] -translate-x-1/2">
          <div className={`glass flex items-center gap-3 rounded-2xl px-4 py-3 ${toast.type === "error" ? "border-red-400/30" : toast.type === "success" ? "border-lime/30" : "border-cyan/25"}`}>
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${toast.type === "error" ? "bg-red-400/15 text-red-300" : "bg-lime/15 text-lime"}`}>
              {toast.type === "error" ? <CircleAlert size={17}/> : toast.type === "success" ? <ShieldCheck size={17}/> : <Sparkles size={17}/>}
            </span>
            <p className="flex-1 text-sm leading-snug text-white/85">{toast.message}</p>
            <button data-gamepad-item onClick={() => setToast(null)} className="rounded-lg p-1 text-white/40 hover:bg-white/5 hover:text-white" aria-label="Fechar aviso"><X size={16}/></button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Layout({ route, navigate, children, controller, onQuickMenu }) {
  const { connected, stats, activeEmulator, scanProgress, error, refresh } = useApp();
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex h-full w-full overflow-hidden bg-ink">
      <aside className="desktop-sidebar relative z-20 flex w-[232px] shrink-0 flex-col border-r border-white/[.06] bg-[#0a0d12]/95">
        <div className="drag-region flex h-[76px] items-center gap-3 px-6">
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-lime/30 bg-lime/10 text-lime shadow-glow"><Zap size={19} fill="currentColor"/></div>
          <div>
            <p className="text-[15px] font-black tracking-[-.03em]">W3LABS</p>
            <p className="text-[9px] font-semibold tracking-[.28em] text-white/35">EMULATOR</p>
          </div>
        </div>
        <nav className="mt-5 space-y-1 px-3">
          {navigation.map(({ route: target, label, icon: Icon }) => {
            const active = target === "/" ? route === "/" : route.startsWith(target);
            return (
              <button key={target} data-gamepad-item onClick={() => navigate(target)} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${active ? "bg-lime text-ink" : "text-white/50 hover:bg-white/5 hover:text-white"}`}>
                <Icon size={19} strokeWidth={active ? 2.5 : 1.8}/>
                <span className="nav-label text-[13px] font-semibold">{label}</span>
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-ink"/>}
              </button>
            );
          })}
        </nav>
        <div className="mx-5 my-6 h-px bg-white/[.06]"/>
        <div className="px-5">
          <p className="mb-3 text-[9px] font-bold tracking-[.22em] text-white/25">SUA BIBLIOTECA</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/[.06] bg-white/[.025] p-3"><p className="text-xl font-black">{stats.total}</p><p className="mt-1 text-[10px] text-white/35">jogos</p></div>
            <div className="rounded-xl border border-white/[.06] bg-white/[.025] p-3"><p className="text-xl font-black">{stats.favorites}</p><p className="mt-1 text-[10px] text-white/35">favoritos</p></div>
          </div>
        </div>
        <div className="mt-auto space-y-3 p-4">
          {activeEmulator.active && (
            <button data-gamepad-item onClick={onQuickMenu} className="w-full rounded-xl border border-lime/25 bg-lime/10 p-3 text-left text-lime transition hover:bg-lime/15">
              <div className="flex items-center gap-2 text-xs font-bold"><Activity size={14} className="animate-pulse"/> EMULAÇÃO ATIVA</div>
              <p className="mt-1 truncate text-[11px] text-white/55">{activeEmulator.title}</p>
            </button>
          )}
          <div className="flex items-center gap-2 rounded-xl border border-white/[.06] bg-white/[.025] px-3 py-2.5">
            <Gamepad2 size={17} className={controller ? "text-lime" : "text-white/25"}/>
            <div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold text-white/70">{controller ? "Controle conectado" : "Controle não detectado"}</p><p className="text-[9px] text-white/30">D-Pad · A confirmar · B voltar</p></div>
            <span className={`h-1.5 w-1.5 rounded-full ${controller ? "bg-lime" : "bg-white/20"}`}/>
          </div>
          <div className="flex items-center gap-2 px-2 text-[10px] text-white/30">
            {connected ? <Wifi size={12} className="text-lime"/> : <WifiOff size={12} className="text-red-300"/>}
            <span>{connected ? "Backend conectado" : "Backend offline"}</span>
            <span className="ml-auto">v1.0.0</span>
          </div>
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="drag-region relative z-20 flex h-[58px] shrink-0 items-center border-b border-white/[.05] bg-[#090c11]/80 px-5 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-[11px] text-white/35"><span className="h-1.5 w-1.5 rounded-full bg-lime"/> W3LABS OS <span className="text-white/15">/</span> <span className="capitalize text-white/60">{navigation.find((item) => item.route === route)?.label || "Sistema"}</span></div>
          <div className="ml-auto flex items-center gap-4 pr-1">
            {error && <button data-gamepad-item onClick={refresh} className="no-drag flex items-center gap-2 rounded-lg bg-red-400/10 px-3 py-1.5 text-[11px] text-red-200"><CircleAlert size={13}/> Reconectar</button>}
            <button data-gamepad-item onClick={() => navigate("/library")} className="no-drag hidden items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] text-white/40 transition hover:bg-white/5 hover:text-white md:flex"><Search size={14}/> Buscar jogos <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-[9px]">/</kbd></button>
            <span className="text-[11px] tabular-nums text-white/45">{time.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
            <WindowControls/>
          </div>
        </header>

        {scanProgress.running && (
          <div className="relative z-10 h-1 overflow-hidden bg-lime/5"><div className="scan h-full w-1/3 bg-gradient-to-r from-transparent via-lime to-transparent"/><span className="absolute left-4 top-2 text-[9px] text-lime/70">Indexando {scanProgress.processed}/{scanProgress.total}</span></div>
        )}

        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">{children}</main>
        <nav className="mobile-nav hidden shrink-0 items-center justify-around border-t border-white/[.06] bg-[#0a0d12] py-2">
          {navigation.map(({ route: target, label, icon: Icon }) => <button key={target} data-gamepad-item onClick={() => navigate(target)} className={`flex flex-col items-center gap-1 p-2 text-[9px] ${route === target ? "text-lime" : "text-white/40"}`}><Icon size={18}/>{label}</button>)}
        </nav>
      </div>
      <Toast/>
    </div>
  );
}
