import type { FlatConfig } from '../../configs/eslint/typescript.config.js';
import { litApp, litAppTypeChecked } from './lit-app.preset.js';

/** @deprecated Renamed to `litApp` (`@enke.dev/lint/eslint/presets/lit-app`). */
export const frontend: FlatConfig = litApp;

/** @deprecated Renamed to `litAppTypeChecked` (`@enke.dev/lint/eslint/presets/lit-app`). */
export const frontendTypeChecked: FlatConfig = litAppTypeChecked;
