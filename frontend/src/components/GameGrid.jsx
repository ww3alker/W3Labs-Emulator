import { motion } from "framer-motion";
import { Clock3, Heart, Play } from "lucide-react";
import CoverArt from "./CoverArt";
import { formatPlaytime } from "../data/format";

function GameCardSkeleton() {
  return <div className="animate-pulse"><div className="aspect-[2/3] rounded-xl bg-white/[.045]"/><div className="mt-3 h-3 w-4/5 rounded bg-white/[.05]"/><div className="mt-2 h-2 w-1/2 rounded bg-white/[.035]"/></div>;
}

export default function GameGrid({ games = [], loading = false, onOpen, onFavorite }) {
  if (loading) return <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">{Array.from({ length: 12 }, (_, index) => <GameCardSkeleton key={index}/>)}</div>;
  return (
    <motion.div layout className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
      {games.map((game, index) => (
        <motion.article key={game.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 12) * .025 }} className="group relative min-w-0">
          <button data-gamepad-item data-game-id={game.id} onClick={() => onOpen(game)} className="block w-full text-left" aria-label={`Abrir detalhes de ${game.title}`}>
            <div className="relative">
              <CoverArt game={game} console={game.console} className="aspect-[2/3] w-full border border-white/[.07] transition duration-300 group-hover:-translate-y-1 group-hover:border-white/20 group-hover:shadow-card"/>
              <div className="absolute inset-x-0 bottom-0 flex translate-y-2 items-center gap-2 bg-gradient-to-t from-black/90 to-transparent px-3 pb-3 pt-10 text-[11px] font-bold text-lime opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100"><Play size={13} fill="currentColor"/> Ver detalhes</div>
              {game.last_played_at && <span className="absolute left-2 top-2 rounded-md border border-white/10 bg-black/55 px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-white/65 backdrop-blur-md">Jogado</span>}
            </div>
            <p className="mt-3 truncate text-[13px] font-bold text-white/85">{game.title}</p>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-white/30"><span className="truncate">{game.console.name}</span><span className="flex shrink-0 items-center gap-1"><Clock3 size={10}/>{formatPlaytime(game.playtime_seconds)}</span></div>
          </button>
          <button data-gamepad-item data-favorite-game-id={game.id} onClick={() => onFavorite(game)} className={`absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border backdrop-blur-md transition ${game.is_favorite ? "border-lime/30 bg-lime/15 text-lime" : "border-white/10 bg-black/45 text-white/45 hover:text-white"}`} aria-label={game.is_favorite ? `Remover ${game.title} dos favoritos` : `Favoritar ${game.title}`}><Heart size={14} fill={game.is_favorite ? "currentColor" : "none"}/></button>
        </motion.article>
      ))}
    </motion.div>
  );
}
