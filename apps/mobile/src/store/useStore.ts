import {create} from 'zustand';
import {BIOS_MANIFEST, type BiosSystem} from '../services/biosManifest';
import type {BiosValidationStatus} from '../native/W3EmulatorJSI';

export interface Game { id: string; title: string; systemId: string; uri: string; verified: boolean | null; }
export interface BiosEntry { systemId: string; canonicalName: string; status: BiosValidationStatus; }
export interface Profile { id: string; name: string; shaderId: string; }

interface State {
  games: Game[]; bios: BiosEntry[]; profiles: Profile[];
  systems: BiosSystem[]; activeProfileId: string; shaderId: string;
  addGame: (g: Game) => void;
  setBiosStatus: (e: BiosEntry) => void;
  setShader: (id: string) => void;
  biosStatusFor: (systemId: string) => BiosValidationStatus | 'missing' | 'not_required';
}
export const useStore = create<State>((set, get) => ({
  games: [], bios: [], systems: BIOS_MANIFEST.systems,
  profiles: [{id: 'default', name: 'Padrão', shaderId: 'none'}],
  activeProfileId: 'default', shaderId: 'none',
  addGame: g => set(s => ({games: [...s.games.filter(x => x.id !== g.id), g]})),
  setBiosStatus: e => set(s => ({bios: [...s.bios.filter(x => x.canonicalName !== e.canonicalName), e]})),
  setShader: id => set({shaderId: id}),
  biosStatusFor: systemId => {
    const system = get().systems.find(s => s.system_id === systemId);
    if (system && !system.bios_required) { return 'not_required'; }
    const entry = get().bios.find(b => b.systemId === systemId);
    return entry ? entry.status : 'missing';
  },
}));
