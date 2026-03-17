import type { EnrichedWartungUndPruefung, EnrichedWerkzeugausleihe } from '@/types/enriched';
import type { Mitarbeiterverwaltung, WartungUndPruefung, Werkzeugausleihe, Werkzeugkatalog } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface WerkzeugausleiheMaps {
  werkzeugkatalogMap: Map<string, Werkzeugkatalog>;
  mitarbeiterverwaltungMap: Map<string, Mitarbeiterverwaltung>;
}

export function enrichWerkzeugausleihe(
  werkzeugausleihe: Werkzeugausleihe[],
  maps: WerkzeugausleiheMaps
): EnrichedWerkzeugausleihe[] {
  return werkzeugausleihe.map(r => ({
    ...r,
    werkzeug_ausleiheName: resolveDisplay(r.fields.werkzeug_ausleihe, maps.werkzeugkatalogMap, 'werkzeugname'),
    mitarbeiter_ausleiheName: resolveDisplay(r.fields.mitarbeiter_ausleihe, maps.mitarbeiterverwaltungMap, 'vorname', 'nachname'),
  }));
}

interface WartungUndPruefungMaps {
  werkzeugkatalogMap: Map<string, Werkzeugkatalog>;
}

export function enrichWartungUndPruefung(
  wartungUndPruefung: WartungUndPruefung[],
  maps: WartungUndPruefungMaps
): EnrichedWartungUndPruefung[] {
  return wartungUndPruefung.map(r => ({
    ...r,
    werkzeug_wartungName: resolveDisplay(r.fields.werkzeug_wartung, maps.werkzeugkatalogMap, 'werkzeugname'),
  }));
}
