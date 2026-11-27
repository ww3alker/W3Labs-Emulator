import { useEffect, useRef, useState } from "react";
import { Check, Gamepad2, LoaderCircle, RotateCcw, Save } from "lucide-react";
import { useApp } from "../hooks/useAppContext";
import { api } from "../services/api";
import { NativeLabel, NativeSurface } from "./ui/RNWPrimitives";

const DEFAULT_BUTTONS = { 0: 1, 1: 3, 2: 6, 3: 7, 4: 4, 5: 5, 6: 6, 7: 7, 8: 0, 9: 2, 10: 4, 11: 5, 12: 6, 13: 7, 14: 8, 15: 9 };
const BUTTON_LABELS = ["B", "Y", "Select", "Start", "↑", "↓", "←", "→", "A", "X", "L", "R", "L2", "R2", "L3", "R3"];
const PHYSICAL_LABELS = ["A / Cross", "B / Circle", "X / Square", "Y / Triangle", "LB / L1", "RB / R1", "Back / Select", "Start / Options", "L3", "R3", "Guide / Home", "11", "12", "13", "14", "15", "16", "17"];

export default function GamepadMapper() {
  const { settings, profiles, updateSettings, refresh, notify } = useApp();
  const [gamepad, setGamepad] = useState(null);
  const [mapping, setMapping] = useState(settings["controller.mapping"] || { buttons: DEFAULT_BUTTONS, axes: { left_x: 0, left_y: 1, right_x: 2, right_y: 3 }, deadzone: 0.18 });
  const [deadzone, setDeadzone] = useState(settings["controller.deadzone"] ?? 0.18);
  const [recording, setRecording] = useState(null);
  const [profileName, setProfileName] = useState("Meu controle");
  const [saving, setSaving] = useState(false);
  const waitingRelease = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
      setGamepad(pad ? { id: pad.id, index: pad.index, buttons: pad.buttons.map((button) => button.pressed), axes: [...pad.axes] } : null);
      if (recording !== null) {
        const pressedIndex = pad?.buttons.findIndex((button) => button.pressed) ?? -1;
        if (waitingRelease.current) {
          if (!pad || !pad.buttons.some((button) => button.pressed)) waitingRelease.current = false;
        } else if (pressedIndex >= 0) {
          setMapping((current) => ({ ...current, buttons: { ...current.buttons, [recording]: pressedIndex } }));
          setRecording(null);
          waitingRelease.current = false;
        }
      }
    }, 40);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    const saved = settings["controller.mapping"];
    if (saved?.buttons) setMapping({ ...mapping, ...saved, buttons: { ...DEFAULT_BUTTONS, ...saved.buttons } });
  }, [settings["controller.mapping"]]);

  const beginRecording = (buttonId) => {
    waitingRelease.current = true;
    setRecording(buttonId);
  };

  const save = async () => {
    setSaving(true);
    try {
      await updateSettings({ "controller.mapping": mapping, "controller.deadzone": deadzone });
      await api.saveProfile({ name: profileName, console_id: null, device_guid: gamepad?.id || "", mapping_json: { ...mapping, deadzone } });
      await refresh();
      notify("Mapeamento salvo e aplicado ao backend.", "success");
    } catch (error) { notify(error.message, "error"); }
    finally { setSaving(false); }
  };

  const reset = () => {
    setMapping({ buttons: DEFAULT_BUTTONS, axes: { left_x: 0, left_y: 1, right_x: 2, right_y: 3 }, deadzone: 0.18 });
    setDeadzone(0.18);
    setRecording(null);
  };

  const axisDot = (x, y) => ({ left: `${50 + Math.max(-1, Math.min(1, x)) * 38}%`, top: `${50 + Math.max(-1, Math.min(1, y)) * 38}%` });

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div className="rounded-2xl border border-white/[.07] bg-panel p-5 md:p-6">
        <NativeSurface className="mb-6 !border-lime/15 !bg-lime/[.035]">
          <div className="flex items-center gap-3">
            <Gamepad2 size={22} className={gamepad ? "text-lime" : "text-white/25"}/>
            <div className="min-w-0 flex-1"><NativeLabel>{gamepad ? "Controle detectado" : "Conecte um controle e pressione um botão"}</NativeLabel><p className="mt-1 truncate text-[10px] text-white/35">{gamepad?.id || "Web Gamepad API · USB e Bluetooth"}</p></div>
            <span className={`h-2 w-2 rounded-full ${gamepad ? "bg-lime" : "bg-white/15"}`}/>
          </div>
        </NativeSurface>

        <div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-black">Botões</h2><p className="mt-1 text-[10px] text-white/30">Clique em uma linha e pressione o botão físico correspondente.</p></div><button data-gamepad-item onClick={reset} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] text-white/40 hover:bg-white/5"><RotateCcw size={12}/> Padrão</button></div>
        <div className="grid gap-2 sm:grid-cols-2">
          {BUTTON_LABELS.map((label, index) => <button key={label} data-gamepad-item onClick={() => beginRecording(index)} className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${recording === index ? "border-lime/40 bg-lime/10" : "border-white/[.07] bg-black/15 hover:bg-white/[.035]"}`}><span className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-white/[.05] text-[10px] font-black text-white/70">{label}</span><span className="text-[10px] text-white/35">Botão Libretro {index}</span></span><span className={`text-[10px] font-semibold ${recording === index ? "animate-pulse text-lime" : "text-white/55"}`}>{recording === index ? "Pressione..." : PHYSICAL_LABELS[mapping.buttons?.[index] ?? -1] || `Índice ${mapping.buttons?.[index] ?? "—"}`}</span></button>)}
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <div><h3 className="text-sm font-black">Eixos analógicos</h3><p className="mt-1 text-[10px] text-white/30">Escolha os eixos reconhecidos pelo driver.</p><div className="mt-3 grid grid-cols-2 gap-2">{[["left_x", "Analógico esquerdo X"], ["left_y", "Analógico esquerdo Y"], ["right_x", "Analógico direito X"], ["right_y", "Analógico direito Y"]].map(([key, label]) => <label key={key} className="rounded-xl border border-white/[.07] bg-black/15 p-3 text-[9px] text-white/35">{label}<select data-gamepad-item value={mapping.axes?.[key] ?? 0} onChange={(event) => setMapping((current) => ({ ...current, axes: { ...current.axes, [key]: Number(event.target.value) } }))} className="mt-1.5 w-full bg-transparent text-[11px] text-white/65 outline-none">{Array.from({ length: 8 }, (_, index) => <option key={index} value={index}>Eixo {index}</option>)}</select></label>)}</div></div>
          <div><h3 className="text-sm font-black">Zona morta</h3><p className="mt-1 text-[10px] text-white/30">Evita movimentos acidentais do analógico.</p><div className="mt-5 flex items-center gap-4"><input data-gamepad-item type="range" min="0" max="0.5" step="0.01" value={deadzone} onChange={(event) => setDeadzone(Number(event.target.value))} className="w-full"/><span className="w-12 text-right text-xs font-bold text-lime">{Math.round(deadzone * 100)}%</span></div><div className="mt-6 grid grid-cols-2 gap-3">{["left", "right"].map((stick) => { const axes = mapping.axes || {}; const x = gamepad?.axes?.[axes[`${stick}_x`] ?? 0] || 0; const y = gamepad?.axes?.[axes[`${stick}_y`] ?? 1] || 0; return <div key={stick}><div className="relative mx-auto h-20 w-20 rounded-full border border-white/10 bg-black/25"><span className="absolute left-1/2 top-1/2 h-px w-full -translate-x-1/2 bg-white/5"/><span className="absolute left-1/2 top-1/2 h-full w-px -translate-y-1/2 bg-white/5"/><span className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime shadow-glow" style={axisDot(x, y)}/></div><p className="mt-2 text-center text-[9px] text-white/25">{stick === "left" ? "Esquerdo" : "Direito"}</p></div>; })}</div></div>
        </div>
      </div>

      <aside className="h-fit rounded-2xl border border-white/[.07] bg-panel p-5">
        <h2 className="text-sm font-black">Salvar perfil</h2><p className="mt-1 text-[10px] leading-5 text-white/30">O mapeamento é usado pelo menu, pelo navegador e pelo backend.</p>
        <label className="mt-5 block text-[10px] text-white/35">Nome do perfil<input data-gamepad-item value={profileName} onChange={(event) => setProfileName(event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-white/70 outline-none focus:border-lime/30"/></label>
        <button data-gamepad-item onClick={save} disabled={saving} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-lime px-4 py-3 text-xs font-black text-ink disabled:opacity-50">{saving ? <LoaderCircle size={15} className="animate-spin"/> : <Save size={15}/>} Salvar e aplicar</button>
        {profiles.length > 0 && <div className="mt-6 border-t border-white/[.06] pt-4"><p className="mb-2 text-[9px] font-bold uppercase tracking-widest text-white/25">Perfis salvos</p>{profiles.map((profile) => <div key={profile.id} className="flex items-center gap-2 rounded-lg bg-white/[.025] px-3 py-2 text-[10px] text-white/45"><Check size={12} className="text-lime/60"/>{profile.name}</div>)}</div>}
        <p className="mt-5 text-[9px] leading-4 text-white/20">DualShock, DualSense, Xbox e controles USB/Bluetooth compatíveis com o mapeamento padrão do navegador.</p>
      </aside>
    </div>
  );
}
