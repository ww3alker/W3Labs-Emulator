import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Clock3, FolderSearch, Gamepad2, Heart, Play, RefreshCw, Save, ScanLine, Settings2, Sparkles } from "lucide-react";
import { useApp } from "../hooks/useAppContext";
import { api, cacheUrl, saveUrl } from "../services/api";
import { formatPlaytime, formatRelative } from "../data/format";
import ConsoleCarousel from "./ConsoleCarousel";
import CoverArt from "./CoverArt";
import ConsoleLogo from "./ConsoleLogo";

function Stat({ icon: Icon, value, label }) {
  return <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-white/[.07] bg-white/[.025] text-white/45"><Icon size={17}/></div><div><p className="text-lg font-black leading-none">{value}</p><p className="mt-1 text-[10px] text-white/30">{label}</p></div></div>;
}

export default function Dashboard({ navigate, onOpenGame, onQuickMenu }) {
  const { consoles, recentGames, stats, settings, activeEmulator, loading, error, refresh, scan, scanProgress, notify } = useApp();
  const [featured, setFeatured] = useState(null);
  const hero = recentGames[0] || featured;
  const missing = consoles.filter((console) => (console.bios_required && !console.bios_ready) || (console.engine === "libretro" && !console.core_ready) || (console.engine === "standalone" && !console.executable_ready));

  useEffect(() => {
    if (recentGames.length || !stats.total) return;
    let cancelled = false;
    api.games({ page_size: 1, sort: "recent" }).then((result) => {
      if (!cancelled) setFeatured(result.items[0] || null);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [recentGames.length, stats.total]);

  const openConsole = (slug) => navigate(`/library?console=${slug}`);
  const startScan = async () => {
    try { await scan(); } catch (error) { notify(error.message, "error"); }
  };

  if (loading) {
    return <div className="grid min-h-full place-items-center"><div className="text-center"><RefreshCw className="mx-auto animate-spin text-lime" size={28}/><p className="mt-4 text-sm text-white/40">Conectando à sua biblioteca real...</p></div></div>;
  }

  return (
    <div className="relative min-h-full pb-12">
      <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 h-[560px]"/>
      <div className="pointer-events-none absolute left-[28%] top-[-220px] h-[520px] w-[520px] rounded-full bg-violet/10 blur-[120px]"/>
      <section className="relative mx-6 mt-6 overflow-hidden rounded-[28px] border border-white/[.08] bg-panel lg:mx-10">
        {hero && (hero.banner_local_path || hero.cover_local_path) && <img src={cacheUrl(hero.banner_local_path || hero.cover_local_path)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" onError={(event) => { event.currentTarget.style.display = "none"; }}/>}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c1118] via-[#0c1118]/90 to-[#0c1118]/35"/>
        <div className="hero-grid absolute inset-0 opacity-60"/>
        <div className="relative grid min-h-[355px] items-center gap-8 px-7 py-10 md:px-12 lg:grid-cols-[1fr_300px]">
          <div className="max-w-2xl">
            <div className="mb-6 flex items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-lime/20 bg-lime/[.07] px-3 py-1.5 text-[9px] font-bold tracking-[.2em] text-lime"><Sparkles size={11}/> W3LABS HUB</span>
              {activeEmulator.active && <button data-gamepad-item onClick={onQuickMenu} className="rounded-full border border-cyan/20 bg-cyan/10 px-3 py-1.5 text-[9px] font-bold text-cyan">EMULAÇÃO ATIVA</button>}
            </div>
            {hero ? (
              <>
                <div className="mb-3 flex items-center gap-2 text-[11px] text-white/40"><ConsoleLogo slug={hero.console.slug} size={22}/>{hero.console.name}<span className="text-white/15">·</span>{formatRelative(hero.last_played_at)}</div>
                <h1 className="text-gradient text-4xl font-black leading-[1.02] tracking-[-.055em] md:text-6xl">{hero.title}</h1>
                <p className="mt-5 line-clamp-3 max-w-xl text-sm leading-6 text-white/45">{hero.summary || "Este jogo está na sua biblioteca. Selecione-o para ver os detalhes e preparar a emulação."}</p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button data-gamepad-item onClick={() => onOpenGame(hero)} className="group flex items-center gap-3 rounded-xl bg-lime px-5 py-3 text-sm font-black text-ink transition hover:bg-[#d7ff83]"><Play size={17} fill="currentColor"/> {recentGames.length ? "Continuar jogando" : "Ver detalhes"}<ArrowRight size={16} className="transition group-hover:translate-x-1"/></button>
                  <button data-gamepad-item onClick={() => navigate(`/library?console=${hero.console.slug}`)} className="rounded-xl border border-white/10 bg-white/[.03] px-5 py-3 text-sm font-semibold text-white/70 transition hover:bg-white/[.07] hover:text-white">Abrir biblioteca</button>
                </div>
              </>
            ) : (
              <>
                <h1 className="text-gradient max-w-xl text-4xl font-black leading-[1.04] tracking-[-.055em] md:text-6xl">Sua biblioteca.<br/>Seus consoles.<br/>Um só lugar.</h1>
                <p className="mt-5 max-w-lg text-sm leading-6 text-white/45">Aponte suas pastas de ROMs e deixe o W3Labs descobrir seus jogos, buscar metadados e preparar tudo para jogar.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button data-gamepad-item onClick={() => navigate("/settings")} className="flex items-center gap-2 rounded-xl bg-lime px-5 py-3 text-sm font-black text-ink"><FolderSearch size={17}/> Configurar pastas</button>
                  <button data-gamepad-item onClick={startScan} disabled={scanProgress.running} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.03] px-5 py-3 text-sm font-semibold text-white/70"><ScanLine size={17}/>{scanProgress.running ? "Verificando..." : "Verificar ROMs"}</button>
                </div>
              </>
            )}
          </div>
          {hero ? (
            <motion.div initial={{ opacity: 0, rotateY: -8, y: 16 }} animate={{ opacity: 1, rotateY: 0, y: 0 }} transition={{ duration: .55 }} className="hero-art relative mx-auto hidden w-[230px] lg:block">
              <div className="absolute -inset-8 rounded-full bg-violet/20 blur-3xl"/>
              <CoverArt game={hero} console={hero.console} className="relative aspect-[2/3] w-full rotate-3 border border-white/10 shadow-card"/>
              <div className="absolute -bottom-5 -left-8 rounded-xl border border-white/10 bg-[#10151e]/90 px-4 py-3 backdrop-blur-xl"><p className="text-[9px] uppercase tracking-widest text-white/30">Tempo de jogo</p><p className="mt-1 text-sm font-bold">{formatPlaytime(hero.playtime_seconds)}</p></div>
            </motion.div>
          ) : (
            <div className="hero-art relative hidden h-[270px] w-[270px] place-items-center lg:grid">
              <div className="absolute inset-0 animate-pulse-soft rounded-full border border-lime/10"/>
              <div className="absolute inset-8 rounded-full border border-violet/15"/>
              <div className="grid h-36 w-36 place-items-center rounded-[36px] border border-lime/20 bg-lime/[.06] text-lime shadow-glow"><Gamepad2 size={64} strokeWidth={1.2}/></div>
            </div>
          )}
        </div>
      </section>

      <section className="mx-6 mt-6 grid gap-3 rounded-2xl border border-white/[.06] bg-white/[.02] px-6 py-4 sm:grid-cols-2 lg:mx-10 lg:grid-cols-4">
        <Stat icon={Gamepad2} value={stats.total} label="jogos indexados"/>
        <Stat icon={Clock3} value={`${Math.floor(stats.playtime_seconds / 3600)}h`} label="tempo total"/>
        <Stat icon={Heart} value={stats.favorites} label="favoritos"/>
        <Stat icon={Save} value={stats.save_states} label="save states"/>
      </section>

      {error && <div className="mx-6 mt-6 flex items-center gap-3 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-200 lg:mx-10"><RefreshCw size={16}/>{error}<button data-gamepad-item onClick={refresh} className="ml-auto font-bold">Tentar novamente</button></div>}

      <ConsoleCarousel consoles={consoles} onSelect={openConsole}/>

      <section className="mt-8 px-6 lg:px-10">
        <div className="mb-4 flex items-end justify-between">
          <div><p className="mb-1 text-[9px] font-bold tracking-[.25em] text-violet">RETOME SUA AVENTURA</p><h2 className="text-xl font-black tracking-tight">Continuar jogando</h2></div>
          {recentGames.length > 0 && <button data-gamepad-item onClick={() => navigate("/library")} className="flex items-center gap-2 text-[11px] font-semibold text-white/40 hover:text-white">Ver todos <ArrowRight size={14}/></button>}
        </div>
        {recentGames.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {recentGames.map((game) => {
              const latestSave = game.save_states?.[0];
              return (
                <button key={game.id} data-gamepad-item data-game-id={game.id} onClick={() => onOpenGame(game)} className="group flex items-center gap-4 rounded-2xl border border-white/[.06] bg-panel p-3 text-left transition hover:border-white/15 hover:bg-panel2">
                  <CoverArt game={game} console={game.console} className="h-[104px] w-[76px] shrink-0"/>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{game.title}</p><p className="mt-1 text-[10px] text-white/30">{game.console.name}</p><p className="mt-3 flex items-center gap-1.5 text-[10px] text-white/45"><Clock3 size={11}/>{formatPlaytime(game.playtime_seconds)}</p>{latestSave && <p className="mt-2 flex items-center gap-1.5 text-[9px] text-lime/70"><Save size={10}/> Slot {latestSave.slot_number}</p>}</div>
                  <Play size={15} className="shrink-0 text-white/20 transition group-hover:text-lime"/>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[.015] px-6 py-10 text-center"><Clock3 size={24} className="mx-auto text-white/20"/><p className="mt-3 text-sm font-semibold text-white/55">Nenhum jogo iniciado ainda</p><p className="mt-1 text-xs text-white/25">Seu histórico aparecerá aqui automaticamente após a primeira emulação.</p></div>
        )}
      </section>

      {missing.length > 0 && (
        <section className="mx-6 mt-10 flex flex-col gap-4 rounded-2xl border border-amber-300/15 bg-amber-300/[.035] p-5 sm:flex-row sm:items-center lg:mx-10">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-300/10 text-amber-200"><Settings2 size={19}/></div>
          <div className="flex-1"><p className="text-sm font-bold">Prepare seus emuladores</p><p className="mt-1 text-xs leading-5 text-white/40">{missing.length} sistema(s) precisam de core, executável ou BIOS. Nenhum jogo será bloqueado sem necessidade.</p></div>
          <button data-gamepad-item onClick={() => navigate("/cores")} className="flex items-center justify-center gap-2 rounded-xl border border-amber-300/20 px-4 py-2.5 text-xs font-bold text-amber-100 hover:bg-amber-300/10">Revisar sistema <ArrowRight size={14}/></button>
        </section>
      )}
    </div>
  );
}
