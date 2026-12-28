// Typed contract for the native (C++/JSI) emulator core.
// The emulator core does NOT run in JS: JS only sends commands and receives
// state/events. Implementations live in android/.../cpp and ios/.
export type BiosValidationStatus =
  | 'verified' | 'corrupted_or_unknown' | 'unknown_file'
  | 'size_mismatch' | 'unverifiable_no_reference_hash';

export interface BiosValidationResult {
  status: BiosValidationStatus;
  systemId: string | null;
  canonicalName: string | null;
  region: string | null;
  message: string;
}

export interface EmulatorState {
  running: boolean;
  systemId: string | null;
  coreId: string | null;
  fps: number;
  biosStatus: 'verified' | 'missing' | 'corrupted_or_unknown' | 'not_required' | 'hle';
}

export interface W3EmulatorJSI {
  /** Validate a user-imported BIOS file by hashing it natively. Hash only leaves the device. */
  validateBiosFile(uri: string): Promise<BiosValidationResult>;
  loadGame(uri: string, systemId: string): Promise<void>;
  start(): void; pause(): void; reset(): void; stop(): void;
  setButton(player: number, button: string, pressed: boolean): void;
  setAnalog(player: number, stick: 'left' | 'right', x: number, y: number): void;
  saveState(slot: number): Promise<void>;
  loadState(slot: number): Promise<void>;
  setShader(shaderId: string): void;
  getState(): EmulatorState;
}
