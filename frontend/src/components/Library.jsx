import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, FolderSearch, Gamepad2, Heart, LoaderCircle, RefreshCw, ScanLine, Search, SlidersHorizontal, X } from "lucide-react";
import { useApp } from "../hooks/useAppContext";
import { api } from "../services/api";
import GameGrid from "./GameGrid";
import ConsoleLogo from "./ConsoleLogo";

export default function Library({ route, onOpenGame }) {
  const { consoles, stats, updateGame, scan, scanProgress, refresh, notify } = useApp();
  const params = useMemo(() => new URLSearchParams(route.split("?")[1] || ""), [route]);
  const [consoleId, setConsoleId] = useState(params.get("console") || "");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [sort, setSort] = useState("title");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0, page: 1, page_size: 60 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const searchRef = useRef(null);

  useEffect(() => { setConsoleId(params.get("console") || ""); }, [params]);
  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedQuery(query); setPage(1); }, 280);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const numericConsoleId = consoles.find((console) => console.slug === consoleId)?.id;
    api.games({ console_id: numericConsoleId, q: debouncedQuery, favorites, sort, page, page_size: 60 })
      .then((data) => { if (!cancelled) setResult(data); })
      .catch((error) => { if (!cancelled) setError(error.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [consoleId, consoles, debouncedQuery, favorites, sort, page]);

  const selected = consoles.find((console) => console.slug === consoleId);
  const pageCount = Math.max(1, Math.ceil(result.total / result.page_size));

  const toggleFavorite = async (game) => {
    try { await updateGame(game.id, { is_favorite: !game.is_favorite }); setResult((current) => ({ ...current, items: current.items.map((item) => item.id === game.id ? { ...item, is_favorite: !item.is_favorite } : item) })); }
    catch (error) { notify(error.message, "error"); }
  };

  const startScan = async (id) => {
    try { await scan(id || undefined); } catch (error) { notify(error.message, "error"); }
  };

  return (
    <div className="mx-auto w-full max-w-[1700px] px-6 pb-12 pt-7 lg:px-10">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.22em] text-lime"><Gamepad2 size={12}/> BIBLIOTECA LOCAL</div>
          <h1 className="text-3xl font-black tracking-[-.045em] md:text-4xl">{selected ? selected.name : "Todos os jogos"}</h1>
          <p className="mt-2 text-xs text-white/35">{result.total} {result.total === 1 ? "jogo encontrado" : "jogos encontrados"}{selected ? ` · ${selected.extensions.join(" ")}` : ` · ${stats.total} no total`}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button data-gamepad-item onClick={() => refresh()} className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-white/55 hover:bg-white/5 hover:text-white"><RefreshCw size={14}/> Atualizar</button>
          <button data-gamepad-item onClick={() => startScan(selected?.id)} disabled={scanProgress.running} className="flex items-center gap-2 rounded-xl bg-lime px-4 py-2.5 text-xs font-black text-ink disabled:opacity-50"><ScanLine size={15}/>{scanProgress.running ? "Verificando..." : "Verificar ROMs"}</button>
        </div>
      </div>

      <div className="mt-7 flex gap-2 overflow-x-auto pb-3">
        <button data-gamepad-item onClick={() => { setConsoleId(""); setPage(1); }} className={`shrink-0 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${!consoleId ? "border-lime/30 bg-lime/10 text-lime" : "border-white/[.07] bg-white/[.02] text-white/40 hover:text-white"}`}>Todos <span className="ml-1 opacity-50">{stats.total}</span></button>
        {consoles.map((console) => <button key={console.id} data-gamepad-item onClick={() => { setConsoleId(console.slug); setPage(1); }} className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${consoleId === console.slug ? "border-lime/30 bg-lime/10 text-lime" : "border-white/[.07] bg-white/[.02] text-white/40 hover:text-white"}`}><ConsoleLogo slug={console.slug} size={22}/>{console.name}<span className="opacity-40">{console.game_count}</span></button>)}
      </div>

      <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-white/[.06] bg-panel/65 p-3 sm:flex-row sm:items-center">
        <label className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25"/><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por título ou desenvolvedora..." className="w-full rounded-xl border border-white/[.07] bg-black/20 py-2.5 pl-10 pr-9 text-xs text-white/80 outline-none transition placeholder:text-white/20 focus:border-lime/30"/>{query && <button data-gamepad-item onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-white/30 hover:text-white" aria-label="Limpar busca"><X size={14}/></button>}</label>
        <div className="flex gap-2">
          <button data-gamepad-item onClick={() => { setFavorites((value) => !value); setPage(1); }} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${favorites ? "border-lime/30 bg-lime/10 text-lime" : "border-white/[.07] text-white/40"}`}><Heart size={14} fill={favorites ? "currentColor" : "none"}/> Favoritos</button>
          <label className="flex items-center gap-2 rounded-xl border border-white/[.07] px-3 text-white/35"><SlidersHorizontal size={14}/><select data-gamepad-item value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className="bg-transparent py-2 text-xs text-white/60 outline-none"><option value="title">Título A–Z</option><option value="recent">Jogados recentemente</option><option value="playtime">Mais tempo jogado</option><option value="favorite">Favoritos primeiro</option></select></label>
        </div>
      </div>

      <div className="mt-7 min-h-[300px]">
        {error ? <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-8 text-center text-sm text-red-200">{error}<button data-gamepad-item onClick={() => refresh()} className="ml-3 font-bold underline">Tentar novamente</button></div>
          : result.items.length || loading ? <GameGrid games={result.items} loading={loading} onOpen={onOpenGame} onFavorite={toggleFavorite}/>
          : <div className="grid min-h-[360px] place-items-center rounded-2xl border border-dashed border-white/10 bg-white/[.015] px-6 text-center"><div><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-white/[.07] bg-white/[.025] text-white/20">{debouncedQuery || favorites ? <Search size={27}/> : <FolderSearch size={27}/>}</div><h2 className="mt-5 text-lg font-black">{debouncedQuery ? "Nenhum resultado" : favorites ? "Nenhum favorito ainda" : "Nenhum jogo neste console"}</h2><p className="mx-auto mt-2 max-w-md text-xs leading-5 text-white/30">{debouncedQuery ? "Tente outro termo ou remova os filtros." : favorites ? "Use o botão de coração nas capas para montar sua seleção." : "Configure a pasta de ROMs ou execute uma verificação para indexar seus arquivos."}</p>{!debouncedQuery && !favorites && <button data-gamepad-item onClick={() => startScan(selected?.id)} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-lime px-4 py-2.5 text-xs font-black text-ink"><ScanLine size={14}/> Verificar agora</button>}</div></div>}
      </div>

      {pageCount > 1 && <div className="mt-8 flex items-center justify-center gap-3"><button data-gamepad-item disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/55 disabled:opacity-25"><ChevronLeft size={14}/> Anterior</button><span className="text-xs tabular-nums text-white/35">Página {page} de {pageCount}</span><button data-gamepad-item disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/55 disabled:opacity-25">Próxima <ChevronRight size={14}/></button></div>}
      {loading && <div className="pointer-events-none fixed bottom-6 right-6 grid h-10 w-10 place-items-center rounded-full border border-lime/20 bg-panel text-lime"><LoaderCircle size={17} className="animate-spin"/></div>}
    </div>
  );
}
