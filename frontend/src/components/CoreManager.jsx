import { useEffect, useState } from "react";
import { AlertTriangle, Check, Cpu, ExternalLink, FileCode2, FolderOpen, HardDrive, LoaderCircle, RefreshCw, ScanLine, ShieldCheck } from "lucide-react";
import { useApp } from "../hooks/useAppContext";
import ConsoleLogo from "./ConsoleLogo";

const executableFilters = [{ name: "Emuladores e cores", extensions: ["exe", "dll", "so", "bat"] }];

function PathInput({ value, onCommit, onPick, placeholder }) {
  const [draft, setDraft] = useState(value || "");
  useEffect(() => setDraft(value || ""), [value]);
  return (
    <div className="flex gap-2">
      <input value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => onCommit(draft)} onKeyDown={(event) => { if (event.key === "Enter") onCommit(draft); }} placeholder={placeholder} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-[11px] text-white/65 outline-none focus:border-lime/30"/>
      {onPick && <button data-gamepad-item onClick={onPick} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 text-white/40 hover:bg-white/5 hover:text-white" title="Selecionar arquivo"><FolderOpen size={15}/></button>}
    </div>
  );
}

export default function CoreManager() {
  const { consoles, settings, updateConsole, updateSettings, refresh, scan, scanProgress, notify } = useApp();
  const [busy, setBusy] = useState(null);
  const platformExtension = /Windows/i.test(navigator.userAgent) ? ".dll" : ".so";

  const commit = async (callback) => {
    setBusy(true);
    try { await callback(); } catch (error) { notify(error.message, "error"); }
    finally { setBusy(false); }
  };

  const chooseCore = async (console) => {
    const selected = await window.w3labs?.selectFile?.(executableFilters);
    if (!selected) return;
    await commit(async () => { await updateConsole(console.id, { core_path: selected }); await refresh(); notify(`Core vinculado a ${console.name}.`, "success"); });
  };

  const chooseExecutable = async (console, key) => {
    const selected = await window.w3labs?.selectFile?.([{ name: "Executável", extensions: ["exe", "AppImage", "bin", "*"] }]);
    if (!selected) return;
    await commit(async () => { await updateSettings({ [key]: selected }); await refresh(); notify("Executável configurado.", "success"); });
  };

  const applyCoreFolder = async (directory) => {
    if (!directory) return;
    await commit(async () => {
      await updateSettings({ "paths.cores_root": directory });
      await Promise.all(consoles.filter((console) => console.engine === "libretro").map((console) => {
        const core = console.core_candidates[0];
        return core ? updateConsole(console.id, { core_path: `${directory.replace(/[\\/]+$/, "")}/${core}${platformExtension}` }) : Promise.resolve();
      }));
      await refresh();
    });
  };

  const executableKeys = { ps3: "paths.rpcs3", xbox: "paths.xemu", xbox360: "paths.xenia", ps2: "paths.pcsx2", switch: "paths.ryujinx" };
  const missing = consoles.filter((console) => (console.engine === "libretro" && !console.core_ready) || (console.engine === "standalone" && !console.executable_ready));

  return (
    <div className="mx-auto w-full max-w-[1450px] px-6 pb-12 pt-7 lg:px-10">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div><p className="mb-2 text-[9px] font-bold uppercase tracking-[.22em] text-violet">MOTOR DE EMULAÇÃO</p><h1 className="text-3xl font-black tracking-[-.045em] md:text-4xl">Cores, executáveis e BIOS</h1><p className="mt-2 max-w-2xl text-xs leading-5 text-white/35">Vincule binários que você já possui. O W3Labs não inclui nem baixa ROMs, BIOS ou emuladores comerciais.</p></div>
        <button data-gamepad-item onClick={() => commit(refresh)} className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-white/55 hover:bg-white/5"><RefreshCw size={14} className={busy ? "animate-spin" : ""}/> Verificar arquivos</button>
      </div>

      <section className="mt-7 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/[.07] bg-panel p-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet/10 text-violet"><FileCode2 size={18}/></div><div><h2 className="text-sm font-bold">Pasta de cores</h2><p className="mt-1 text-[10px] text-white/30">{consoles.filter((console) => console.engine === "libretro" && console.core_ready).length} cores detectados</p></div></div><div className="mt-4"><PathInput value={settings["paths.cores_root"]} placeholder="C:\\Emuladores\\cores" onPick={() => window.w3labs?.selectFolder?.().then(applyCoreFolder)} onCommit={applyCoreFolder}/></div></div>
        <div className="rounded-2xl border border-white/[.07] bg-panel p-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/10 text-cyan"><ShieldCheck size={18}/></div><div><h2 className="text-sm font-bold">Pasta de BIOS</h2><p className="mt-1 text-[10px] text-white/30">Arquivos obrigatórios são verificados por nome e hash</p></div></div><div className="mt-4"><PathInput value={settings["paths.bios_dir"]} placeholder="C:\\Emuladores\\bios" onPick={() => window.w3labs?.selectFolder?.().then((directory) => directory && commit(() => updateSettings({ "paths.bios_dir": directory }).then(refresh)))} onCommit={(value) => commit(() => updateSettings({ "paths.bios_dir": value }).then(refresh))}/></div></div>
        <div className="rounded-2xl border border-white/[.07] bg-panel p-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-lime/10 text-lime"><Cpu size={18}/></div><div><h2 className="text-sm font-bold">RetroArch CLI</h2><p className="mt-1 text-[10px] text-white/30">Alternativa para cores que exigem contexto OpenGL</p></div></div><div className="mt-4"><PathInput value={settings["paths.retroarch"]} placeholder="C:\\RetroArch\\retroarch.exe" onPick={() => window.w3labs?.selectFile?.(executableFilters).then((selected) => selected && commit(() => updateSettings({ "paths.retroarch": selected }).then(refresh)))} onCommit={(value) => commit(() => updateSettings({ "paths.retroarch": value }).then(refresh))}/></div></div>
      </section>

      {missing.length > 0 && <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-300/15 bg-amber-300/[.035] p-4 text-xs text-amber-100"><AlertTriangle size={16} className="mt-0.5 shrink-0"/><p><strong>{missing.length} sistema(s) aguardam configuração.</strong> Um core ausente bloqueia apenas o console correspondente; a biblioteca continua disponível.</p></div>}

      <div className="mt-8 space-y-3">
        {consoles.map((console) => {
          const ready = (!console.bios_required || console.bios_ready) && (console.engine === "libretro" ? console.core_ready : console.executable_ready);
          const firmwareLabel = console.slug === "switch" ? "Keys" : "BIOS";
          const optionalFirmware = console.slug === "gamecube" || console.slug === "wii";
          const alternativeFirmware = console.slug === "ps1";
          return (
            <article key={console.id} className="rounded-2xl border border-white/[.065] bg-panel/70 p-4 md:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-white/[.07] bg-black/20 text-white/65"><ConsoleLogo slug={console.slug} size={38}/></div><div className="min-w-0"><div className="flex items-center gap-2"><h2 className="truncate text-sm font-bold">{console.name}</h2><span className={`rounded-full px-2 py-0.5 text-[8px] font-bold ${ready ? "bg-lime/10 text-lime" : "bg-amber-300/10 text-amber-200"}`}>{ready ? "PRONTO" : "CONFIGURAR"}</span></div><p className="mt-1 text-[10px] text-white/30">{console.engine === "libretro" ? "Libretro" : "Standalone"} · {console.extensions.join(" ")} · {console.game_count} jogos</p></div></div>
                <div className="flex flex-wrap items-center gap-2">
                  {console.bios_required && <span className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[10px] ${console.bios_ready ? "border-lime/15 text-lime/75" : "border-amber-300/20 text-amber-200"}`}>{console.bios_ready ? <Check size={12}/> : <AlertTriangle size={12}/>} {firmwareLabel} {console.bios_ready ? "OK" : "ausente"}</span>}
                  <button data-gamepad-item onClick={() => commit(() => scan(console.id))} disabled={scanProgress.running} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-white/45 hover:bg-white/5 hover:text-white"><ScanLine size={12}/> Indexar</button>
                  {console.engine === "libretro" ? <button data-gamepad-item onClick={() => chooseCore(console)} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-white/55 hover:bg-white/5"><FolderOpen size={12}/> Vincular core</button> : <button data-gamepad-item onClick={() => chooseExecutable(console, executableKeys[console.slug])} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-white/55 hover:bg-white/5"><FolderOpen size={12}/> Vincular app</button>}
                </div>
              </div>
              <div className="mt-4 grid gap-3 border-t border-white/[.05] pt-4 md:grid-cols-2">
                {console.engine === "libretro" ? <div><label className="mb-1.5 block text-[9px] uppercase tracking-wider text-white/25">Core ativo</label><div className="flex gap-2"><select data-gamepad-item value={console.core_path || ""} onChange={(event) => commit(() => updateConsole(console.id, { core_path: event.target.value }).then(refresh))} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-[10px] text-white/60 outline-none"><option value="">Selecionar core...</option>{console.core_candidates.map((core) => <option key={core} value={`cores/${core}`}>{core}{platformExtension}</option>)}</select><button data-gamepad-item onClick={() => chooseCore(console)} className="rounded-lg border border-white/10 px-3 text-white/40"><FolderOpen size={14}/></button></div></div> : <div><label className="mb-1.5 block text-[9px] uppercase tracking-wider text-white/25">Executável</label><PathInput value={settings[executableKeys[console.slug]]} placeholder="Caminho do emulador" onCommit={(value) => commit(() => updateSettings({ [executableKeys[console.slug]]: value }).then(refresh))}/></div>}
                <div><label className="mb-1.5 block text-[9px] uppercase tracking-wider text-white/25">Pasta de ROMs</label><PathInput value={console.rom_directory} placeholder="Caminho das ROMs" onPick={() => window.w3labs?.selectFolder?.().then((directory) => directory && commit(() => updateConsole(console.id, { rom_directory: directory }).then(refresh)))} onCommit={(value) => commit(() => updateConsole(console.id, { rom_directory: value }).then(refresh))}/></div>
              </div>
              {console.bios_files?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{console.bios_files.map((file) => {
                const warning = file.hash_ok === false || (!file.exists && !optionalFirmware && !alternativeFirmware);
                return <span key={file.filename} className={`rounded-md px-2 py-1 text-[9px] ${file.exists && file.hash_ok !== false ? "bg-lime/[.06] text-lime/60" : warning ? "bg-red-400/[.06] text-red-200/70" : "bg-white/[.035] text-white/35"}`}>{file.filename}: {!file.exists ? optionalFirmware ? "opcional" : alternativeFirmware ? "alternativa" : "não encontrado" : file.hash_ok === false ? "hash inválido" : "encontrado"}</span>;
              })}</div>}
              {console.firmware_note && <div className="mt-3 flex items-start gap-2 rounded-lg bg-white/[.02] px-3 py-2 text-[9px] leading-4 text-white/35"><ShieldCheck size={12} className="mt-0.5 shrink-0 text-cyan/60"/><p className="flex-1">{console.firmware_note}</p>{console.firmware_source && <button data-gamepad-item onClick={() => window.w3labs?.openExternal ? window.w3labs.openExternal(console.firmware_source) : window.open(console.firmware_source, "_blank", "noopener,noreferrer")} className="shrink-0 text-cyan/70 hover:text-cyan" title="Fonte oficial"><ExternalLink size={12}/></button>}</div>}
            </article>
          );
        })}
      </div>
      {busy && <div className="fixed bottom-6 right-6 grid h-10 w-10 place-items-center rounded-full border border-lime/20 bg-panel text-lime"><LoaderCircle size={17} className="animate-spin"/></div>}
    </div>
  );
}
