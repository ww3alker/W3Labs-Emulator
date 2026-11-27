import { ChevronLeft, ChevronRight, Gamepad2 } from "lucide-react";
import ConsoleLogo from "./ConsoleLogo";
import { CONSOLE_COLORS } from "../data/format";

function statusFor(console) {
  if (console.bios_required && !console.bios_ready) return { label: console.slug === "switch" ? "Keys ausentes" : "BIOS ausente", tone: "text-amber-300", dot: "bg-amber-300" };
  if (console.engine === "libretro" && !console.core_ready) return { label: "Core ausente", tone: "text-white/35", dot: "bg-white/20" };
  if (console.engine === "standalone" && !console.executable_ready) return { label: "App não configurado", tone: "text-white/35", dot: "bg-white/20" };
  return { label: "Pronto para jogar", tone: "text-lime", dot: "bg-lime" };
}

export default function ConsoleCarousel({ consoles, onSelect }) {
  const scroll = (direction) => {
    const element = document.getElementById("console-carousel");
    element?.scrollBy({ left: direction * 440, behavior: "smooth" });
  };
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between px-6 lg:px-10">
        <div><p className="mb-1 text-[9px] font-bold tracking-[.25em] text-lime">SEUS SISTEMAS</p><h2 className="text-xl font-black tracking-tight">Consoles</h2></div>
        <div className="flex gap-2">
          <button data-gamepad-item onClick={() => scroll(-1)} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-white/45 hover:bg-white/5 hover:text-white" aria-label="Consoles anteriores"><ChevronLeft size={17}/></button>
          <button data-gamepad-item onClick={() => scroll(1)} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-white/45 hover:bg-white/5 hover:text-white" aria-label="Próximos consoles"><ChevronRight size={17}/></button>
        </div>
      </div>
      <div id="console-carousel" className="flex snap-x gap-3 overflow-x-auto px-6 pb-5 lg:px-10">
        {consoles.map((console) => {
          const status = statusFor(console);
          const color = CONSOLE_COLORS[console.slug] || "#c8ff5a";
          return (
            <button key={console.id} data-gamepad-item data-console-id={console.id} onClick={() => onSelect(console.slug)} className="group relative w-[196px] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/[.07] bg-panel p-4 text-left transition duration-300 hover:-translate-y-1 hover:border-white/20">
              <div className="absolute -right-10 -top-12 h-32 w-32 rounded-full opacity-15 blur-2xl transition group-hover:opacity-30" style={{ background: color }}/>
              <div className="relative flex items-start justify-between">
                <div className="grid h-14 w-14 place-items-center rounded-xl border border-white/10 bg-black/20" style={{ color }}><ConsoleLogo slug={console.slug} size={38}/></div>
                <span className="rounded-full border border-white/[.07] bg-black/15 px-2 py-1 text-[9px] tabular-nums text-white/45">{console.game_count} jogos</span>
              </div>
              <p className="relative mt-5 truncate text-sm font-bold">{console.name}</p>
              <p className="relative mt-1 text-[10px] text-white/30">{console.manufacturer} · {console.release_year}</p>
              <div className={`relative mt-4 flex items-center gap-2 text-[10px] ${status.tone}`}><span className={`h-1.5 w-1.5 rounded-full ${status.dot}`}/>{status.label}</div>
            </button>
          );
        })}
        {consoles.length === 0 && <div className="flex h-40 w-full items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-white/30"><Gamepad2 size={18} className="mr-2"/> Conectando ao catálogo de consoles...</div>}
      </div>
    </section>
  );
}
