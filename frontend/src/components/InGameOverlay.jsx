import { useEffect, useState } from "react";
import { Activity, ArrowLeft, Camera, Expand, Gamepad2, LoaderCircle, Play, Power, RotateCcw, Save } from "lucide-react";
import { useApp } from "../hooks/useAppContext";
import { api } from "../services/api";
import { formatPlaytime } from "../data/format";
import CoverArt from "./CoverArt";

export default function InGameOverlay({ onClose }) {
  const { activeEmulator, emulatorAction, notify } = useApp();
  const [game, setGame] = useState(null);
  const [slot, setSlot] = useState(1);
  const [busy, setBusy] = useState(null);
  const [elapsed, setElapsed] = useState(activeEmulator.elapsed_seconds || 0);

  useEffect(() => {
    if (activeEmulator.game_id) api.game(activeEmulator.game_id).then(setGame).catch(() => {});
  }, [activeEmulator.game_id]);

  useEffect(() => {
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const run = async (action) => {
    setBusy(action);
    try {
      const result = await emulatorAction(action, slot);
      if (action === "save") notify(`Estado salvo no slot ${slot}.`, "success");
      if (action === "load") notify(`Estado do slot ${slot} carregado.`, "success");
      if (action === "fullscreen") notify(result.fullscreen ? "Tela cheia ativada." : "Tela cheia desativada.");
      if (action === "screenshot") notify("Captura de tela salva.", "success");
      if (action === "restart") notify("Jogo reiniciado.");
      if (game) setGame(await api.game(game.id));
    } catch (error) { notify(error.message, "error"); }
    finally { setBusy(null); }
  };

  const quit = async () => {
    setBusy("stop");
    try { await emulatorAction("stop"); onClose(); }
    catch (error) { notify(error.message, "error"); setBusy(null); }
  };

  return (
    <div className="overlay-root flex h-full w-full items-center justify-center p-6 text-white">
      <div className="glass w-full max-w-[980px] overflow-hidden rounded-[28px] border-white/10 bg-[#0c1118]/95">
        <div className="flex items-center gap-4 border-b border-white/[.07] px-6 py-5"><button data-gamepad-item onClick={onClose} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/50 hover:bg-white/5"><ArrowLeft size={15}/> Voltar ao jogo</button><div className="ml-auto flex items-center gap-2 text-[10px] text-lime"><Activity size={13} className="animate-pulse"/> {activeEmulator.driver || "Emulação ativa"}</div></div>
        {activeEmulator.active ? <div className="grid md:grid-cols-[240px_1fr]">
          <div className="border-b border-white/[.06] p-6 md:border-b-0 md:border-r">{game ? <><CoverArt game={game} console={game.console} className="aspect-[2/3] w-full border border-white/10 shadow-card"/><h1 className="mt-5 text-xl font-black leading-tight">{game.title}</h1><p className="mt-1 text-[11px] text-white/35">{game.console.name}</p></> : <div className="grid aspect-[2/3] place-items-center rounded-xl bg-white/[.03]"><Gamepad2 size={40} className="text-white/15"/></div>}<div className="mt-5 grid grid-cols-2 gap-2"><div className="rounded-xl bg-white/[.03] p-3"><p className="text-[9px] text-white/25">FPS</p><p className="mt-1 text-lg font-black text-lime">{activeEmulator.fps ?? "—"}</p></div><div className="rounded-xl bg-white/[.03] p-3"><p className="text-[9px] text-white/25">Sessão</p><p className="mt-1 text-lg font-black">{formatPlaytime(elapsed)}</p></div></div></div>
          <div className="p-6 md:p-8"><p className="text-[9px] font-bold uppercase tracking-[.24em] text-lime">MENU RÁPIDO</p><h2 className="mt-2 text-3xl font-black tracking-tight">Pause. Salve. Continue.</h2><p className="mt-2 text-xs text-white/35">O jogo permanece em execução enquanto este menu estiver aberto.</p>
            <div className="mt-6"><div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wider text-white/35">Slot de Save State</span><span className="text-[10px] text-white/25">1 a 10</span></div><div className="grid grid-cols-10 gap-1.5">{Array.from({ length: 10 }, (_, index) => index + 1).map((number) => <button key={number} data-gamepad-item onClick={() => setSlot(number)} className={`aspect-square rounded-lg border text-[11px] font-bold ${slot === number ? "border-lime/40 bg-lime/15 text-lime" : "border-white/[.08] bg-white/[.025] text-white/35"}`}>{number}</button>)}</div></div>
            <div className="mt-6 grid grid-cols-2 gap-3"><button data-gamepad-item onClick={() => run("save")} disabled={!!busy} className="flex items-center gap-3 rounded-xl bg-lime p-4 text-left text-ink disabled:opacity-50">{busy === "save" ? <LoaderCircle size={20} className="animate-spin"/> : <Save size={20}/>}<span><strong className="block text-sm">Salvar estado</strong><span className="text-[10px] opacity-60">Slot {slot} + captura</span></span></button><button data-gamepad-item onClick={() => run("load")} disabled={!!busy} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.035] p-4 text-left disabled:opacity-50">{busy === "load" ? <LoaderCircle size={20} className="animate-spin"/> : <Play size={20}/>}<span><strong className="block text-sm">Carregar estado</strong><span className="text-[10px] text-white/30">Slot {slot}</span></span></button><button data-gamepad-item onClick={() => run("restart")} disabled={!!busy} className="flex items-center gap-3 rounded-xl border border-white/[.08] p-4 text-left text-white/60 disabled:opacity-50"><RotateCcw size={19}/><span className="text-sm font-bold">Reiniciar jogo</span></button><button data-gamepad-item onClick={() => run("fullscreen")} disabled={!!busy} className="flex items-center gap-3 rounded-xl border border-white/[.08] p-4 text-left text-white/60 disabled:opacity-50"><Expand size={19}/><span className="text-sm font-bold">Tela cheia</span></button><button data-gamepad-item onClick={() => run("screenshot")} disabled={!!busy} className="flex items-center gap-3 rounded-xl border border-white/[.08] p-4 text-left text-white/60 disabled:opacity-50"><Camera size={19}/><span className="text-sm font-bold">Capturar tela</span></button><button data-gamepad-item onClick={quit} disabled={!!busy} className="flex items-center gap-3 rounded-xl border border-red-400/20 bg-red-400/[.04] p-4 text-left text-red-200 disabled:opacity-50"><Power size={19}/><span className="text-sm font-bold">Encerrar emulação</span></button></div>
            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/[.06] pt-4 text-[9px] text-white/25"><span><kbd className="rounded border border-white/10 px-1.5 py-1">B / Esc</kbd> voltar</span><span><kbd className="rounded border border-white/10 px-1.5 py-1">Guide / Home</kbd> menu</span><span><kbd className="rounded border border-white/10 px-1.5 py-1">F1</kbd> alternar</span></div>
          </div>
        </div> : <div className="p-12 text-center"><Power size={32} className="mx-auto text-white/20"/><h2 className="mt-4 text-xl font-black">Nenhuma emulação ativa</h2><p className="mt-2 text-xs text-white/30">Inicie um jogo pela biblioteca para usar o menu rápido.</p><button data-gamepad-item onClick={onClose} className="mt-5 rounded-xl bg-lime px-5 py-3 text-xs font-black text-ink">Voltar à biblioteca</button></div>}
      </div>
    </div>
  );
}
