import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Mitarbeiterverwaltung, Werkzeugkatalog, Werkzeugausleihe, WartungUndPruefung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [mitarbeiterverwaltung, setMitarbeiterverwaltung] = useState<Mitarbeiterverwaltung[]>([]);
  const [werkzeugkatalog, setWerkzeugkatalog] = useState<Werkzeugkatalog[]>([]);
  const [werkzeugausleihe, setWerkzeugausleihe] = useState<Werkzeugausleihe[]>([]);
  const [wartungUndPruefung, setWartungUndPruefung] = useState<WartungUndPruefung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [mitarbeiterverwaltungData, werkzeugkatalogData, werkzeugausleiheData, wartungUndPruefungData] = await Promise.all([
        LivingAppsService.getMitarbeiterverwaltung(),
        LivingAppsService.getWerkzeugkatalog(),
        LivingAppsService.getWerkzeugausleihe(),
        LivingAppsService.getWartungUndPruefung(),
      ]);
      setMitarbeiterverwaltung(mitarbeiterverwaltungData);
      setWerkzeugkatalog(werkzeugkatalogData);
      setWerkzeugausleihe(werkzeugausleiheData);
      setWartungUndPruefung(wartungUndPruefungData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const mitarbeiterverwaltungMap = useMemo(() => {
    const m = new Map<string, Mitarbeiterverwaltung>();
    mitarbeiterverwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [mitarbeiterverwaltung]);

  const werkzeugkatalogMap = useMemo(() => {
    const m = new Map<string, Werkzeugkatalog>();
    werkzeugkatalog.forEach(r => m.set(r.record_id, r));
    return m;
  }, [werkzeugkatalog]);

  return { mitarbeiterverwaltung, setMitarbeiterverwaltung, werkzeugkatalog, setWerkzeugkatalog, werkzeugausleihe, setWerkzeugausleihe, wartungUndPruefung, setWartungUndPruefung, loading, error, fetchAll, mitarbeiterverwaltungMap, werkzeugkatalogMap };
}