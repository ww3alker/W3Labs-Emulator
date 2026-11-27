import { useMemo, useState } from "react";
import { cacheUrl } from "../services/api";
import { CONSOLE_COLORS, titleInitials } from "../data/format";
import ConsoleLogo from "./ConsoleLogo";

export default function CoverArt({ game, console, className = "", wide = false, showTitle = true }) {
  const [failed, setFailed] = useState(false);
  const slug = console?.slug || game?.console?.slug || "nes";
  const color = CONSOLE_COLORS[slug] || "#c8ff5a";
  const source = wide ? game?.banner_local_path || game?.cover_local_path : game?.cover_local_path;
  const imageUrl = cacheUrl(source);
  const pattern = useMemo(() => [...(game?.title || "")].reduce((total, char) => total + char.charCodeAt(0), 0), [game?.title]);
  const style = { "--console-color": color, "--pattern-rotation": `${pattern % 45}deg` };

  if (imageUrl && !failed) {
    return (
      <div className={`relative overflow-hidden bg-panel2 ${wide ? "rounded-2xl" : "rounded-xl"} ${className}`} style={style}>
        <img src={imageUrl} alt={`Capa de ${game?.title || "jogo"}`} className="h-full w-full object-cover" onError={() => setFailed(true)} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-white/5" />
      </div>
    );
  }

  return (
    <div
      className={`cover-shine relative isolate overflow-hidden ${wide ? "rounded-2xl" : "rounded-xl"} ${className}`}
      style={{ ...style, background: `radial-gradient(circle at 75% 20%, ${color}66, transparent 42%), linear-gradient(145deg, ${color}30, #10151e 55%, #080b10)` }}
      role="img"
      aria-label={`Capa não disponível para ${game?.title || "jogo"}`}
    >
      <div className="absolute -right-8 -top-10 h-36 w-36 rotate-12 rounded-[32px] border border-white/10 bg-white/5" style={{ transform: `rotate(var(--pattern-rotation))` }} />
      <div className="absolute -bottom-16 -left-10 h-44 w-44 rounded-full border border-white/10" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
      <div className="relative flex h-full flex-col justify-between p-4">
        <div className="flex items-start justify-between">
          <ConsoleLogo slug={slug} size={wide ? 36 : 30} className="text-white/80"/>
          <span className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-[9px] font-bold tracking-[.18em] text-white/55">W3LABS</span>
        </div>
        {showTitle && (
          <div>
            <div className="mb-2 h-px w-8" style={{ background: color }} />
            <p className={`${wide ? "text-2xl" : "text-sm"} font-black uppercase leading-tight tracking-tight text-white`}>{game?.title || "Sem título"}</p>
          </div>
        )}
      </div>
    </div>
  );
}
