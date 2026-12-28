// TurboModule spec (React Native New Architecture codegen style).
// Codegen generates the native interface from this spec; the hand-written
// Kotlin/Swift/C++ stubs in android/ and ios/ must satisfy it.
import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';
import type {BiosValidationResult, EmulatorState} from './W3EmulatorJSI';

export interface Spec extends TurboModule {
  validateBiosFile(uri: string): Promise<BiosValidationResult>;
  loadGame(uri: string, systemId: string): Promise<void>;
  start(): void; pause(): void; reset(): void; stop(): void;
  setButton(player: number, button: string, pressed: boolean): void;
  saveState(slot: number): Promise<void>;
  loadState(slot: number): Promise<void>;
  setShader(shaderId: string): void;
  getState(): EmulatorState;
}

// getEnforcing throws until the native module is registered — that is the
// honest state of this scaffold: no core is bundled yet.
export default TurboModuleRegistry.getEnforcing<Spec>('W3Emulator');
