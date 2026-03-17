import type { WartungUndPruefung, Werkzeugausleihe } from './app';

export type EnrichedWerkzeugausleihe = Werkzeugausleihe & {
  werkzeug_ausleiheName: string;
  mitarbeiter_ausleiheName: string;
};

export type EnrichedWartungUndPruefung = WartungUndPruefung & {
  werkzeug_wartungName: string;
};
