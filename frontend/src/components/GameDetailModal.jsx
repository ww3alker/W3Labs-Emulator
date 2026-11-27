import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Clock3, ExternalLink, Gamepad2, Heart, LoaderCircle, Play, RefreshCw, Save, X } from "lucide-react";
import { useApp } from "../hooks/useAppContext";
import { api, cacheUrl, saveUrl } from "../services/api";
import { formatPlaytime, formatRelative, releaseYear } from "../data/format";
import CoverArt from "./CoverArt";
import ConsoleLogo from "./ConsoleLogo";

export default function GameDetailModal({ game, onClose }) {
  const { settings, consoles, updateGame, launch, notify } = useApp();
  const [resolution, setResolution] = useState(settings["graphics.internal_resolution"] || "1x");
  const [shader, setShader] = useState(settings["graphics.filter"] || "bilinear");
  const [launching, setLaunching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [localGame, setLocalGame] = useState(game);

  useEffect(() => {
    setLocalGame(game);
    setResolution(settings["graphics.internal_resolution"] || "1x");
    setShader(settings["graphics.filter"] || "bilinear");
  }, [game, settings]);

  if (!localGame) return null;
  const console = consoles.find((item) => item.id === localGame.console_id) || localGame.console;
  const ready = (!console.bios_required || console.bios_ready) && (console.engine === "standalone" ? console.executable_ready : console.core_ready);

  const toggleFavorite = async () => {
    try {
      const updated = await updateGame(localGame.id, { is_favorite: !localGame.is_favorite });
      setLocalGame(updated);
    } catch (error) { notify(error.message, "error"); }
  };

  const refreshMetadata = async () => {
    setRefreshing(true);
    try {
      const updated = await api.refreshMetadata(localGame.id);
      setLocalGame(updated);
      notify("Metadados atualizados a partir da Wikipedia.", "success");
    } catch (error) { notify(error.message, "error"); }
    finally { setRefreshing(false); }
  };

  const play = async () => {
    setLaunching(true);
    try {
      await launch(localGame.id, { resolution, shader, fullscreen: settings["graphics.fullscreen"] ?? true });
      onClose();
      window.w3labs?.showQuickMenu?.();
    } catch (error) {
      notify(error.message, "error");
      setLaunching(false);
    }
  };

  const openWikipedia = () => {
    if (!localGame.wikipedia_url) return;
    if (window.w3labs?.openExternal) window.w3labs.openExternal(localGame.wikipedia_url);
    else window.open(localGame.wikipedia_url, "_blank", "noopener,noreferrer");
  };

  return (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md md:p-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
        <motion.section role="dialog" aria-modal="true" aria-label={`Detalhes de ${localGame.title}`} initial={{ opacity: 0, y: 28, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: .98 }} transition={{ type: "spring", damping: 28, stiffness: 280 }} className="glass relative flex max-h-[94vh] w-full max-w-[1120px] flex-col overflow-hidden rounded-[26px]">
          <button data-gamepad-item onClick={onClose} className="absolute right-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-black/45 text-white/60 backdrop-blur-md hover:bg-white/10 hover:text-white" aria-label="Fechar detalhes"><X size={19}/></button>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="relative min-h-[220px]">
              {(localGame.banner_local_path || localGame.cover_local_path) && <img src={cacheUrl(localGame.banner_local_path || localGame.cover_local_path)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" onError={(event) => { event.currentTarget.style.display = "none"; }}/>} 
              <div className="absolute inset-0 bg-gradient-to-t from-[#10151e] via-[#10151e]/70 to-[#10151e]/25"/>
              <div className="hero-grid absolute inset-0 opacity-50"/>
              <div className="relative flex min-h-[220px] items-end gap-6 p-6 md:p-8">
                <CoverArt game={localGame} console={localGame.console} className="hidden w-[140px] shrink-0 border border-white/10 shadow-card sm:block"/>
                <div className="min-w-0 pb-1">
                  <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.15em] text-white/45"><ConsoleLogo slug={localGame.console.slug} size={24}/>{localGame.console.name}<span className="text-white/15">/</span>{releaseYear(localGame.release_date) || "Ano não informado"}</div>
                  <h2 className="max-w-3xl text-3xl font-black leading-tight tracking-[-.04em] md:text-5xl">{localGame.title}</h2>
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-white/40"><span className="flex items-center gap-1.5"><Clock3 size={13}/>{formatPlaytime(localGame.playtime_seconds)}</span><span>{formatRelative(localGame.last_played_at)}</span>{localGame.genre && <span className="rounded-full border border-white/10 px-2.5 py-1">{localGame.genre}</span>}</div>
                </div>
              </div>
            </div>

            <div className="grid gap-8 p-6 md:grid-cols-[1fr_290px] md:p-8">
              <div>
                <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-black uppercase tracking-[.14em] text-white/70">Sobre o jogo</h3><button data-gamepad-item onClick={refreshMetadata} disabled={refreshing} className="flex items-center gap-2 rounded-lg px-2 py-1 text-[10px] text-white/35 hover:bg-white/5 hover:text-white"><RefreshCw size={12} className={refreshing ? "animate-spin" : ""}/> Atualizar metadados</button></div>
                <p className="text-sm leading-7 text-white/50">{localGame.summary || "Nenhuma sinopse foi encontrada na Wikipedia. Você pode tentar atualizar os metadados ou ajustar o título na biblioteca."}</p>
                <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/[.06] pt-5">
                  <div><dt className="text-[9px] uppercase tracking-widest text-white/25">Desenvolvedora</dt><dd className="mt-1 text-xs font-semibold text-white/65">{localGame.developer || "Não informado"}</dd></div>
                  <div><dt className="text-[9px] uppercase tracking-widest text-white/25">Gênero</dt><dd className="mt-1 text-xs font-semibold text-white/65">{localGame.genre || "Não informado"}</dd></div>
                </dl>
                {localGame.wikipedia_url && <button data-gamepad-item onClick={openWikipedia} className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-cyan hover:text-white"><ExternalLink size={13}/> Ler artigo na Wikipedia</button>}
                {localGame.save_states?.length > 0 && <div className="mt-7"><h3 className="mb-3 flex items-center gap-2 text-xs font-bold text-white/60"><Save size={14}/> Últimos Save States</h3><div className="flex gap-2 overflow-x-auto pb-2">{localGame.save_states.slice().reverse().map((save) => <div key={save.id} className="w-28 shrink-0 rounded-xl border border-white/[.07] bg-white/[.025] p-2">{save.screenshot_path && saveUrl(save.screenshot_path) ? <img src={saveUrl(save.screenshot_path)} alt={`Captura do slot ${save.slot_number}`} className="aspect-video w-full rounded-lg object-cover"/> : <div className="grid aspect-video place-items-center rounded-lg bg-white/[.03] text-white/20"><Save size={18}/></div>}<p className="mt-2 text-[10px] font-bold">Slot {save.slot_number}</p><p className="mt-1 text-[8px] text-white/25">{new Date(save.created_at).toLocaleDateString("pt-BR")}</p></div>)}</div></div>}
              </div>

              <aside className="space-y-4">
                <div className={`rounded-2xl border p-4 ${ready ? "border-lime/15 bg-lime/[.035]" : "border-amber-300/15 bg-amber-300/[.035]"}`}>
                  <div className="flex items-center gap-2 text-xs font-bold">{ready ? <Check size={15} className="text-lime"/> : <AlertTriangle size={15} className="text-amber-200"/>}{ready ? "Sistema preparado" : "Configuração necessária"}</div>
                  <p className="mt-2 text-[10px] leading-5 text-white/35">{ready ? "Core, executável e BIOS estão disponíveis." : "Verifique o core, executável ou a BIOS deste console antes de iniciar."}</p>
                </div>
                <div className="rounded-2xl border border-white/[.07] bg-black/15 p-4">
                  <h3 className="mb-4 text-[10px] font-bold uppercase tracking-[.16em] text-white/40">Configuração de vídeo</h3>
                  <label className="mb-3 block text-[10px] text-white/35">Resolução interna<select data-gamepad-item value={resolution} onChange={(event) => setResolution(event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-panel2 px-3 py-2 text-xs text-white/75 outline-none"><option value="1x">1x — nativa</option><option value="2x">2x</option><option value="3x">3x</option><option value="4x">4x</option></select></label>
                  <label className="block text-[10px] text-white/35">Filtro / shader<select data-gamepad-item value={shader} onChange={(event) => setShader(event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-panel2 px-3 py-2 text-xs text-white/75 outline-none"><option value="bilinear">Bilinear</option><option value="nearest">Pixel perfeito</option><option value="crt">CRT</option></select></label>
                </div>
                <button data-gamepad-item onClick={toggleFavorite} className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition ${localGame.is_favorite ? "border-lime/25 bg-lime/10 text-lime" : "border-white/10 text-white/50 hover:bg-white/5"}`}><Heart size={15} fill={localGame.is_favorite ? "currentColor" : "none"}/>{localGame.is_favorite ? "Nos favoritos" : "Adicionar aos favoritos"}</button>
                <button data-gamepad-item onClick={play} disabled={launching} className="flex w-full items-center justify-center gap-3 rounded-xl bg-lime px-5 py-4 text-sm font-black text-ink transition hover:bg-[#d7ff83] disabled:opacity-60">{launching ? <LoaderCircle size={18} className="animate-spin"/> : <Play size={18} fill="currentColor"/>}{launching ? "Iniciando..." : "JOGAR"}</button>
                <p className="flex items-start gap-2 text-[9px] leading-4 text-white/25"><Gamepad2 size={13} className="mt-0.5 shrink-0"/> Durante o jogo, use Select + Start, Guide/Home ou F1 para abrir o menu rápido.</p>
              </aside>
            </div>
          </div>
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}
