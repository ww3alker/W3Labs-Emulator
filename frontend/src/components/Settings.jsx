import { useEffect, useState } from "react";
import { Check, Database, FolderOpen, Gamepad2, Globe2, HardDrive, Info, LoaderCircle, Monitor, Save, Settings2, SlidersHorizontal, Sparkles } from "lucide-react";
import { useApp } from "../hooks/useAppContext";
import { api } from "../services/api";
import GamepadMapper from "./GamepadMapper";

const tabs = [
  { id: "general", label: "Geral", icon: Settings2 },
  { id: "folders", label: "Pastas e dados", icon: HardDrive },
  { id: "emulation", label: "Emulação", icon: SlidersHorizontal },
  { id: "controls", label: "Controles", icon: Gamepad2 },
];

function Toggle({ checked, onChange, label }) {
  return <button data-gamepad-item role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full border transition ${checked ? "border-lime/30 bg-lime/20" : "border-white/10 bg-white/[.04]"}`}><span className={`absolute top-0.5 h-[18px] w-[18px] rounded-full transition-all ${checked ? "left-[22px] bg-lime" : "left-0.5 bg-white/30"}`}/><span className="sr-only">{label}</span></button>;
}

function FolderField({ label, description, value, icon: Icon, onPick, onCommit }) {
  const [draft, setDraft] = useState(value || "");
  useEffect(() => setDraft(value || ""), [value]);
  const pick = async () => {
    const selected = await onPick?.();
    if (selected) onCommit(selected);
  };
  return <div className="rounded-2xl border border-white/[.07] bg-panel p-5"><div className="flex items-start gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet/10 text-violet"><Icon size={18}/></div><div><h3 className="text-sm font-bold">{label}</h3><p className="mt-1 text-[10px] leading-4 text-white/30">{description}</p></div></div><div className="mt-4 flex gap-2"><input data-gamepad-item value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => onCommit(draft)} onKeyDown={(event) => { if (event.key === "Enter") onCommit(draft); }} placeholder="Selecione ou digite uma pasta" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[11px] text-white/60 outline-none focus:border-lime/30"/><button data-gamepad-item onClick={pick} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 text-[11px] font-semibold text-white/45 hover:bg-white/5"><FolderOpen size={14}/> Procurar</button></div></div>;
}

export default function Settings() {
  const { settings, updateSettings, applyRomRoot, notify } = useApp();
  const [tab, setTab] = useState("general");
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState(null);
  const [coreOptions, setCoreOptions] = useState(JSON.stringify(settings["emulation.core_options"] || {}, null, 2));

  useEffect(() => { api.health().then(setHealth).catch(() => {}); }, []);
  useEffect(() => setCoreOptions(JSON.stringify(settings["emulation.core_options"] || {}, null, 2)), [settings["emulation.core_options"]]);

  const commit = async (callback) => {
    setBusy(true);
    try { await callback(); } catch (error) { notify(error.message, "error"); }
    finally { setBusy(false); }
  };
  const save = (values) => commit(() => updateSettings(values));

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pb-12 pt-7 lg:px-10">
      <p className="mb-2 text-[9px] font-bold uppercase tracking-[.22em] text-cyan">PREFERÊNCIAS DO SISTEMA</p><h1 className="text-3xl font-black tracking-[-.045em] md:text-4xl">Configurações</h1><p className="mt-2 text-xs text-white/35">Tudo é salvo localmente no SQLite e aplicado sem reiniciar o emulador.</p>
      <div className="mt-7 flex gap-2 overflow-x-auto border-b border-white/[.06] pb-3">{tabs.map(({ id, label, icon: Icon }) => <button key={id} data-gamepad-item onClick={() => setTab(id)} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${tab === id ? "bg-lime text-ink" : "text-white/40 hover:bg-white/5 hover:text-white"}`}><Icon size={15}/>{label}</button>)}</div>

      <div className="mt-6">
        {tab === "general" && <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-white/[.07] bg-panel p-5"><h2 className="flex items-center gap-2 text-sm font-black"><Globe2 size={16} className="text-cyan"/> Idioma e metadados</h2><div className="mt-5 space-y-4"><label className="block text-[11px] text-white/40">Idioma da Wikipedia<select data-gamepad-item value={settings["general.language"] || "pt"} onChange={(event) => save({ "general.language": event.target.value })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-white/70 outline-none"><option value="pt">Português</option><option value="en">English</option></select></label><div className="flex items-center justify-between rounded-xl border border-white/[.06] bg-black/10 p-3"><div><p className="text-xs font-semibold">Enriquecimento automático</p><p className="mt-1 text-[10px] text-white/30">Busca sinopses, capas e informações.</p></div><Toggle checked={settings["metadata.auto_enrich"] ?? true} onChange={(value) => save({ "metadata.auto_enrich": value })} label="Enriquecimento automático"/></div></div></section>
          <section className="rounded-2xl border border-white/[.07] bg-panel p-5"><h2 className="flex items-center gap-2 text-sm font-black"><Monitor size={16} className="text-violet"/> Experiência</h2><div className="mt-5 space-y-4"><div className="flex items-center justify-between rounded-xl border border-white/[.06] bg-black/10 p-3"><div><p className="text-xs font-semibold">Iniciar em tela cheia</p><p className="mt-1 text-[10px] text-white/30">Aplicado ao iniciar uma emulação.</p></div><Toggle checked={settings["graphics.fullscreen"] ?? true} onChange={(value) => save({ "graphics.fullscreen": value })} label="Tela cheia"/></div><label className="block text-[11px] text-white/40">Botão de confirmação<select data-gamepad-item value={settings["controller.confirm_button"] || "south"} onChange={(event) => save({ "controller.confirm_button": event.target.value })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-white/70 outline-none"><option value="south">A / Cross</option><option value="north">B / Circle</option></select></label></div></section>
          <section className="rounded-2xl border border-white/[.07] bg-panel p-5 lg:col-span-2"><h2 className="flex items-center gap-2 text-sm font-black"><Info size={16} className="text-lime"/> Sobre esta instalação</h2><div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-black/15 p-3"><p className="text-[9px] uppercase tracking-wider text-white/25">Versão</p><p className="mt-1 text-sm font-bold">1.0.0</p></div><div className="rounded-xl bg-black/15 p-3"><p className="text-[9px] uppercase tracking-wider text-white/25">Sistema</p><p className="mt-1 text-sm font-bold">{health ? `${health.app}` : "Conectando..."}</p></div><div className="rounded-xl bg-black/15 p-3"><p className="text-[9px] uppercase tracking-wider text-white/25">Banco de dados</p><p className="mt-1 truncate text-[11px] font-semibold text-white/60">{health?.data_dir || "..."}/w3labs_emulator.db</p></div></div></section>
        </div>}

        {tab === "folders" && <div className="space-y-5"><div className="grid gap-5 lg:grid-cols-2"><FolderField label="Raiz das ROMs" description="Organiza automaticamente subpastas por console." value={settings["paths.roms_root"]} icon={HardDrive} onPick={() => window.w3labs?.selectFolder?.()} onCommit={(directory) => directory && commit(() => applyRomRoot(directory))}/><FolderField label="BIOS e firmware" description="Usada pela verificação de arquivos obrigatórios." value={settings["paths.bios_dir"]} icon={Save} onPick={() => window.w3labs?.selectFolder?.()} onCommit={(directory) => directory && save({ "paths.bios_dir": directory })}/><FolderField label="Cores Libretro" description="Binários .dll no Windows ou .so no Linux." value={settings["paths.cores_root"]} icon={Database} onPick={() => window.w3labs?.selectFolder?.()} onCommit={(directory) => directory && save({ "paths.cores_root": directory })}/><FolderField label="RetroArch" description="Executável para o modo CLI quando necessário." value={settings["paths.retroarch"]} icon={Monitor} onPick={() => window.w3labs?.selectFile?.([{ name: "RetroArch", extensions: ["exe", "AppImage", "bin"] }])} onCommit={(file) => file && save({ "paths.retroarch": file })}/></div><div className="flex items-start gap-3 rounded-xl border border-cyan/15 bg-cyan/[.035] p-4 text-xs leading-5 text-cyan/80"><Sparkles size={16} className="mt-0.5 shrink-0"/><p>As capas são armazenadas em <strong>cache/covers</strong> e <strong>cache/thumbnails</strong>. Depois da primeira indexação, a biblioteca e os metadados continuam disponíveis sem internet.</p></div></div>}

        {tab === "emulation" && <div className="grid gap-5 lg:grid-cols-2"><section className="rounded-2xl border border-white/[.07] bg-panel p-5"><h2 className="text-sm font-black">Vídeo</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-[11px] text-white/40">Resolução interna<select data-gamepad-item value={settings["graphics.internal_resolution"] || "1x"} onChange={(event) => save({ "graphics.internal_resolution": event.target.value })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-white/70"><option value="1x">1x</option><option value="2x">2x</option><option value="3x">3x</option><option value="4x">4x</option></select></label><label className="text-[11px] text-white/40">Filtro padrão<select data-gamepad-item value={settings["graphics.filter"] || "bilinear"} onChange={(event) => save({ "graphics.filter": event.target.value })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-white/70"><option value="bilinear">Bilinear</option><option value="nearest">Pixel perfeito</option><option value="crt">CRT</option></select></label></div></section><section className="rounded-2xl border border-white/[.07] bg-panel p-5"><h2 className="text-sm font-black">Driver Libretro</h2><label className="mt-5 block text-[11px] text-white/40">Modo de execução<select data-gamepad-item value={settings["emulation.libretro_mode"] || "auto"} onChange={(event) => save({ "emulation.libretro_mode": event.target.value })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-white/70"><option value="auto">Automático</option><option value="direct">Ctypes direto</option><option value="retroarch">RetroArch CLI</option><option value="standalone">PCSX2 CLI (PS2)</option></select></label><p className="mt-3 text-[10px] leading-5 text-white/30">O modo automático usa ctypes quando encontra um core e recorre ao RetroArch configurado quando necessário.</p></section><section className="rounded-2xl border border-white/[.07] bg-panel p-5 lg:col-span-2"><h2 className="text-sm font-black">Opções avançadas dos cores</h2><p className="mt-1 text-[10px] text-white/30">JSON no formato {"{"}"chave": "valor"{"}"}. Aplicado ao inicializar um core Libretro.</p><textarea data-gamepad-item value={coreOptions} onChange={(event) => setCoreOptions(event.target.value)} rows={7} className="mt-4 w-full resize-y rounded-xl border border-white/10 bg-black/25 p-4 font-mono text-[11px] leading-5 text-white/60 outline-none focus:border-lime/30"/><button data-gamepad-item onClick={() => commit(async () => { try { const parsed = JSON.parse(coreOptions); await updateSettings({ "emulation.core_options": parsed }); notify("Opções dos cores salvas.", "success"); } catch { notify("JSON inválido. Revise a sintaxe.", "error"); } })} className="mt-3 flex items-center gap-2 rounded-xl bg-lime px-4 py-2.5 text-xs font-black text-ink"><Check size={14}/> Salvar opções</button></section></div>}

        {tab === "controls" && <GamepadMapper/>}
      </div>
      {busy && <div className="fixed bottom-6 right-6 grid h-10 w-10 place-items-center rounded-full border border-lime/20 bg-panel text-lime"><LoaderCircle size={17} className="animate-spin"/></div>}
    </div>
  );
}
