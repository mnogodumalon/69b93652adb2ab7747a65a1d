import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Mitarbeiterverwaltung, Werkzeugkatalog, Werkzeugausleihe, WartungUndPruefung } from '@/types/app';
import { LivingAppsService, extractRecordId, cleanFieldsForApi } from '@/services/livingAppsService';
import { MitarbeiterverwaltungDialog } from '@/components/dialogs/MitarbeiterverwaltungDialog';
import { MitarbeiterverwaltungViewDialog } from '@/components/dialogs/MitarbeiterverwaltungViewDialog';
import { WerkzeugkatalogDialog } from '@/components/dialogs/WerkzeugkatalogDialog';
import { WerkzeugkatalogViewDialog } from '@/components/dialogs/WerkzeugkatalogViewDialog';
import { WerkzeugausleiheDialog } from '@/components/dialogs/WerkzeugausleiheDialog';
import { WerkzeugausleiheViewDialog } from '@/components/dialogs/WerkzeugausleiheViewDialog';
import { WartungUndPruefungDialog } from '@/components/dialogs/WartungUndPruefungDialog';
import { WartungUndPruefungViewDialog } from '@/components/dialogs/WartungUndPruefungViewDialog';
import { BulkEditDialog } from '@/components/dialogs/BulkEditDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Pencil, Trash2, Plus, Filter, X, ArrowUpDown, ArrowUp, ArrowDown, Search, Copy, FileText } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function fmtDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

// Field metadata per entity for bulk edit and column filters
const MITARBEITERVERWALTUNG_FIELDS = [
  { key: 'vorname', label: 'Vorname', type: 'string/text' },
  { key: 'nachname', label: 'Nachname', type: 'string/text' },
  { key: 'personalnummer', label: 'Personalnummer', type: 'string/text' },
  { key: 'abteilung', label: 'Abteilung / Team', type: 'lookup/select', options: [{ key: 'montage', label: 'Montage' }, { key: 'installation', label: 'Installation' }, { key: 'wartung', label: 'Wartung' }, { key: 'buero', label: 'Büro / Verwaltung' }, { key: 'lager', label: 'Lager' }, { key: 'sonstiges', label: 'Sonstiges' }] },
  { key: 'telefon', label: 'Telefonnummer', type: 'string/tel' },
  { key: 'email', label: 'E-Mail-Adresse', type: 'string/email' },
];
const WERKZEUGKATALOG_FIELDS = [
  { key: 'anschaffungswert', label: 'Anschaffungswert (€)', type: 'number' },
  { key: 'standort', label: 'Standort / Lagerort', type: 'string/text' },
  { key: 'zustand', label: 'Aktueller Zustand', type: 'lookup/radio', options: [{ key: 'neuwertig', label: 'Neuwertig' }, { key: 'gut', label: 'Gut' }, { key: 'gebraucht', label: 'Gebraucht' }, { key: 'reparaturbeduertig', label: 'Reparaturbedürftig' }, { key: 'ausser_betrieb', label: 'Außer Betrieb' }] },
  { key: 'pruefpflichtig', label: 'Prüfpflicht vorhanden (z.B. DGUV V3)', type: 'bool' },
  { key: 'pruefintervall', label: 'Prüfintervall', type: 'lookup/select', options: [{ key: 'jaehrlich', label: 'Jährlich' }, { key: 'halbjaehrlich', label: 'Halbjährlich' }, { key: 'vierteljaehrlich', label: 'Vierteljährlich' }, { key: 'alle_2_jahre', label: 'Alle 2 Jahre' }, { key: 'nicht_festgelegt', label: 'Nicht festgelegt' }] },
  { key: 'naechste_pruefung', label: 'Nächster Prüftermin', type: 'date/date' },
  { key: 'foto', label: 'Foto des Werkzeugs', type: 'file' },
  { key: 'bemerkungen_werkzeug', label: 'Bemerkungen', type: 'string/textarea' },
  { key: 'werkzeugname', label: 'Werkzeugbezeichnung', type: 'string/text' },
  { key: 'inventarnummer', label: 'Inventarnummer', type: 'string/text' },
  { key: 'kategorie', label: 'Kategorie', type: 'lookup/select', options: [{ key: 'handwerkzeug', label: 'Handwerkzeug' }, { key: 'elektrowerkzeug', label: 'Elektrowerkzeug' }, { key: 'messgeraet', label: 'Messgerät' }, { key: 'pruefgeraet', label: 'Prüfgerät' }, { key: 'maschine', label: 'Maschine' }, { key: 'schutzausruestung', label: 'Schutzausrüstung' }, { key: 'sonstiges', label: 'Sonstiges' }] },
  { key: 'hersteller', label: 'Hersteller', type: 'string/text' },
  { key: 'modell', label: 'Modell / Typ', type: 'string/text' },
  { key: 'seriennummer', label: 'Seriennummer', type: 'string/text' },
  { key: 'anschaffungsdatum', label: 'Anschaffungsdatum', type: 'date/date' },
];
const WERKZEUGAUSLEIHE_FIELDS = [
  { key: 'werkzeug_ausleihe', label: 'Werkzeug', type: 'applookup/select', targetEntity: 'werkzeugkatalog', targetAppId: 'WERKZEUGKATALOG', displayField: 'werkzeugname' },
  { key: 'mitarbeiter_ausleihe', label: 'Mitarbeiter', type: 'applookup/select', targetEntity: 'mitarbeiterverwaltung', targetAppId: 'MITARBEITERVERWALTUNG', displayField: 'vorname' },
  { key: 'ausleihdatum', label: 'Ausleihdatum und -uhrzeit', type: 'date/datetimeminute' },
  { key: 'geplante_rueckgabe', label: 'Geplantes Rückgabedatum', type: 'date/date' },
  { key: 'tatsaechliche_rueckgabe', label: 'Tatsächliches Rückgabedatum', type: 'date/date' },
  { key: 'zustand_rueckgabe', label: 'Zustand bei Rückgabe', type: 'lookup/radio', options: [{ key: 'einwandfrei', label: 'Einwandfrei' }, { key: 'leichte_spuren', label: 'Leichte Gebrauchsspuren' }, { key: 'beschaedigt', label: 'Beschädigt' }, { key: 'defekt', label: 'Defekt' }] },
  { key: 'einsatzort', label: 'Einsatzort / Baustelle', type: 'string/text' },
  { key: 'bemerkungen_ausleihe', label: 'Bemerkungen', type: 'string/textarea' },
];
const WARTUNGUNDPRUEFUNG_FIELDS = [
  { key: 'werkzeug_wartung', label: 'Werkzeug', type: 'applookup/select', targetEntity: 'werkzeugkatalog', targetAppId: 'WERKZEUGKATALOG', displayField: 'werkzeugname' },
  { key: 'massnahme_art', label: 'Art der Maßnahme', type: 'lookup/radio', options: [{ key: 'wartung', label: 'Wartung' }, { key: 'pruefung_dguv', label: 'Prüfung (DGUV V3)' }, { key: 'reparatur', label: 'Reparatur' }, { key: 'kalibrierung', label: 'Kalibrierung' }, { key: 'sichtpruefung', label: 'Sichtprüfung' }, { key: 'sonstiges', label: 'Sonstiges' }] },
  { key: 'datum_massnahme', label: 'Datum der Maßnahme', type: 'date/date' },
  { key: 'durchgefuehrt_von', label: 'Durchgeführt von', type: 'string/text' },
  { key: 'ergebnis', label: 'Ergebnis', type: 'lookup/radio', options: [{ key: 'bestanden', label: 'Bestanden / In Ordnung' }, { key: 'bedingt_bestanden', label: 'Bedingt bestanden' }, { key: 'nicht_bestanden', label: 'Nicht bestanden' }, { key: 'reparatur_erforderlich', label: 'Reparatur erforderlich' }] },
  { key: 'naechster_termin', label: 'Nächster Wartungs-/Prüftermin', type: 'date/date' },
  { key: 'kosten', label: 'Kosten (€)', type: 'number' },
  { key: 'protokoll_anhang', label: 'Prüfprotokoll / Anhang', type: 'file' },
  { key: 'bemerkungen_wartung', label: 'Bemerkungen', type: 'string/textarea' },
];

const ENTITY_TABS = [
  { key: 'mitarbeiterverwaltung', label: 'Mitarbeiterverwaltung', pascal: 'Mitarbeiterverwaltung' },
  { key: 'werkzeugkatalog', label: 'Werkzeugkatalog', pascal: 'Werkzeugkatalog' },
  { key: 'werkzeugausleihe', label: 'Werkzeugausleihe', pascal: 'Werkzeugausleihe' },
  { key: 'wartung_und_pruefung', label: 'Wartung und Prüfung', pascal: 'WartungUndPruefung' },
] as const;

type EntityKey = typeof ENTITY_TABS[number]['key'];

export default function AdminPage() {
  const data = useDashboardData();
  const { loading, error, fetchAll } = data;

  const [activeTab, setActiveTab] = useState<EntityKey>('mitarbeiterverwaltung');
  const [selectedIds, setSelectedIds] = useState<Record<EntityKey, Set<string>>>(() => ({
    mitarbeiterverwaltung: new Set(),
    werkzeugkatalog: new Set(),
    werkzeugausleihe: new Set(),
    wartung_und_pruefung: new Set(),
  }));
  const [filters, setFilters] = useState<Record<EntityKey, Record<string, string>>>(() => ({
    mitarbeiterverwaltung: {},
    werkzeugkatalog: {},
    werkzeugausleihe: {},
    wartung_und_pruefung: {},
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [dialogState, setDialogState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [createEntity, setCreateEntity] = useState<EntityKey | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<{ entity: EntityKey; ids: string[] } | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState<EntityKey | null>(null);
  const [viewState, setViewState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  const getRecords = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'mitarbeiterverwaltung': return (data as any).mitarbeiterverwaltung as Mitarbeiterverwaltung[] ?? [];
      case 'werkzeugkatalog': return (data as any).werkzeugkatalog as Werkzeugkatalog[] ?? [];
      case 'werkzeugausleihe': return (data as any).werkzeugausleihe as Werkzeugausleihe[] ?? [];
      case 'wartung_und_pruefung': return (data as any).wartungUndPruefung as WartungUndPruefung[] ?? [];
      default: return [];
    }
  }, [data]);

  const getLookupLists = useCallback((entity: EntityKey) => {
    const lists: Record<string, any[]> = {};
    switch (entity) {
      case 'werkzeugausleihe':
        lists.werkzeugkatalogList = (data as any).werkzeugkatalog ?? [];
        lists.mitarbeiterverwaltungList = (data as any).mitarbeiterverwaltung ?? [];
        break;
      case 'wartung_und_pruefung':
        lists.werkzeugkatalogList = (data as any).werkzeugkatalog ?? [];
        break;
    }
    return lists;
  }, [data]);

  const getApplookupDisplay = useCallback((entity: EntityKey, fieldKey: string, url?: unknown) => {
    if (!url) return '—';
    const id = extractRecordId(url);
    if (!id) return '—';
    const lists = getLookupLists(entity);
    void fieldKey; // ensure used for noUnusedParameters
    if (entity === 'werkzeugausleihe' && fieldKey === 'werkzeug_ausleihe') {
      const match = (lists.werkzeugkatalogList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.werkzeugname ?? '—';
    }
    if (entity === 'werkzeugausleihe' && fieldKey === 'mitarbeiter_ausleihe') {
      const match = (lists.mitarbeiterverwaltungList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.vorname ?? '—';
    }
    if (entity === 'wartung_und_pruefung' && fieldKey === 'werkzeug_wartung') {
      const match = (lists.werkzeugkatalogList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.werkzeugname ?? '—';
    }
    return String(url);
  }, [getLookupLists]);

  const getFieldMeta = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'mitarbeiterverwaltung': return MITARBEITERVERWALTUNG_FIELDS;
      case 'werkzeugkatalog': return WERKZEUGKATALOG_FIELDS;
      case 'werkzeugausleihe': return WERKZEUGAUSLEIHE_FIELDS;
      case 'wartung_und_pruefung': return WARTUNGUNDPRUEFUNG_FIELDS;
      default: return [];
    }
  }, []);

  const getFilteredRecords = useCallback((entity: EntityKey) => {
    const records = getRecords(entity);
    const s = search.toLowerCase();
    const searched = !s ? records : records.filter((r: any) => {
      return Object.values(r.fields).some((v: any) => {
        if (v == null) return false;
        if (Array.isArray(v)) return v.some((item: any) => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
        if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
        return String(v).toLowerCase().includes(s);
      });
    });
    const entityFilters = filters[entity] ?? {};
    const fieldMeta = getFieldMeta(entity);
    return searched.filter((r: any) => {
      return fieldMeta.every((fm: any) => {
        const fv = entityFilters[fm.key];
        if (!fv || fv === '') return true;
        const val = r.fields?.[fm.key];
        if (fm.type === 'bool') {
          if (fv === 'true') return val === true;
          if (fv === 'false') return val !== true;
          return true;
        }
        if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
          const label = val && typeof val === 'object' && 'label' in val ? val.label : '';
          return String(label).toLowerCase().includes(fv.toLowerCase());
        }
        if (fm.type.includes('multiplelookup')) {
          if (!Array.isArray(val)) return false;
          return val.some((item: any) => String(item?.label ?? '').toLowerCase().includes(fv.toLowerCase()));
        }
        if (fm.type.includes('applookup')) {
          const display = getApplookupDisplay(entity, fm.key, val);
          return String(display).toLowerCase().includes(fv.toLowerCase());
        }
        return String(val ?? '').toLowerCase().includes(fv.toLowerCase());
      });
    });
  }, [getRecords, filters, getFieldMeta, getApplookupDisplay, search]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(''); setSortDir('asc'); }
    } else { setSortKey(key); setSortDir('asc'); }
  }

  function sortRecords<T extends { fields: Record<string, any> }>(recs: T[]): T[] {
    if (!sortKey) return recs;
    return [...recs].sort((a, b) => {
      let va: any = a.fields[sortKey], vb: any = b.fields[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'object' && 'label' in va) va = va.label;
      if (typeof vb === 'object' && 'label' in vb) vb = vb.label;
      if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }

  const toggleSelect = useCallback((entity: EntityKey, id: string) => {
    setSelectedIds(prev => {
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (next[entity].has(id)) next[entity].delete(id);
      else next[entity].add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((entity: EntityKey) => {
    const filtered = getFilteredRecords(entity);
    setSelectedIds(prev => {
      const allSelected = filtered.every((r: any) => prev[entity].has(r.record_id));
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (allSelected) {
        filtered.forEach((r: any) => next[entity].delete(r.record_id));
      } else {
        filtered.forEach((r: any) => next[entity].add(r.record_id));
      }
      return next;
    });
  }, [getFilteredRecords]);

  const clearSelection = useCallback((entity: EntityKey) => {
    setSelectedIds(prev => ({ ...prev, [entity]: new Set() }));
  }, []);

  const getServiceMethods = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'mitarbeiterverwaltung': return {
        create: (fields: any) => LivingAppsService.createMitarbeiterverwaltungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateMitarbeiterverwaltungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteMitarbeiterverwaltungEntry(id),
      };
      case 'werkzeugkatalog': return {
        create: (fields: any) => LivingAppsService.createWerkzeugkatalogEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateWerkzeugkatalogEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteWerkzeugkatalogEntry(id),
      };
      case 'werkzeugausleihe': return {
        create: (fields: any) => LivingAppsService.createWerkzeugausleiheEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateWerkzeugausleiheEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteWerkzeugausleiheEntry(id),
      };
      case 'wartung_und_pruefung': return {
        create: (fields: any) => LivingAppsService.createWartungUndPruefungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateWartungUndPruefungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteWartungUndPruefungEntry(id),
      };
      default: return null;
    }
  }, []);

  async function handleCreate(entity: EntityKey, fields: any) {
    const svc = getServiceMethods(entity);
    if (!svc) return;
    await svc.create(fields);
    fetchAll();
    setCreateEntity(null);
  }

  async function handleUpdate(fields: any) {
    if (!dialogState) return;
    const svc = getServiceMethods(dialogState.entity);
    if (!svc) return;
    await svc.update(dialogState.record.record_id, fields);
    fetchAll();
    setDialogState(null);
  }

  async function handleBulkDelete() {
    if (!deleteTargets) return;
    const svc = getServiceMethods(deleteTargets.entity);
    if (!svc) return;
    setBulkLoading(true);
    try {
      for (const id of deleteTargets.ids) {
        await svc.remove(id);
      }
      clearSelection(deleteTargets.entity);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setDeleteTargets(null);
    }
  }

  async function handleBulkClone() {
    const svc = getServiceMethods(activeTab);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const records = getRecords(activeTab);
      const ids = Array.from(selectedIds[activeTab]);
      for (const id of ids) {
        const rec = records.find((r: any) => r.record_id === id);
        if (!rec) continue;
        const clean = cleanFieldsForApi(rec.fields, activeTab);
        await svc.create(clean as any);
      }
      clearSelection(activeTab);
      fetchAll();
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkEdit(fieldKey: string, value: any) {
    if (!bulkEditOpen) return;
    const svc = getServiceMethods(bulkEditOpen);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds[bulkEditOpen]);
      for (const id of ids) {
        await svc.update(id, { [fieldKey]: value });
      }
      clearSelection(bulkEditOpen);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setBulkEditOpen(null);
    }
  }

  function updateFilter(entity: EntityKey, fieldKey: string, value: string) {
    setFilters(prev => ({
      ...prev,
      [entity]: { ...prev[entity], [fieldKey]: value },
    }));
  }

  function clearEntityFilters(entity: EntityKey) {
    setFilters(prev => ({ ...prev, [entity]: {} }));
  }

  const activeFilterCount = useMemo(() => {
    const f = filters[activeTab] ?? {};
    return Object.values(f).filter(v => v && v !== '').length;
  }, [filters, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <p className="text-destructive">{error.message}</p>
        <Button onClick={fetchAll}>Erneut versuchen</Button>
      </div>
    );
  }

  const filtered = getFilteredRecords(activeTab);
  const sel = selectedIds[activeTab];
  const allFiltered = filtered.every((r: any) => sel.has(r.record_id)) && filtered.length > 0;
  const fieldMeta = getFieldMeta(activeTab);

  return (
    <PageShell
      title="Verwaltung"
      subtitle="Alle Daten verwalten"
      action={
        <Button onClick={() => setCreateEntity(activeTab)} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="flex gap-2 flex-wrap">
        {ENTITY_TABS.map(tab => {
          const count = getRecords(tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); setSortKey(''); setSortDir('asc'); fetchAll(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-1 text-xs">{count}</Badge>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)} className="gap-2">
            <Filter className="h-4 w-4" />
            Filtern
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => clearEntityFilters(activeTab)}>
              Filter zurücksetzen
            </Button>
          )}
        </div>
        {sel.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-muted/60 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{sel.size} ausgewählt</span>
            <Button variant="outline" size="sm" onClick={() => setBulkEditOpen(activeTab)}>
              <Pencil className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Feld bearbeiten</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkClone()}>
              <Copy className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Kopieren</span>
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteTargets({ entity: activeTab, ids: Array.from(sel) })}>
              <Trash2 className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Ausgewählte löschen</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => clearSelection(activeTab)}>
              <X className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Auswahl aufheben</span>
            </Button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4 rounded-lg border bg-muted/30">
          {fieldMeta.map((fm: any) => (
            <div key={fm.key} className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">{fm.label}</label>
              {fm.type === 'bool' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : fm.type === 'lookup/select' || fm.type === 'lookup/radio' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    {fm.options?.map((o: any) => (
                      <SelectItem key={o.key} value={o.label}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="h-8 text-xs"
                  placeholder="Filtern..."
                  value={filters[activeTab]?.[fm.key] ?? ''}
                  onChange={e => updateFilter(activeTab, fm.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-[27px] bg-card shadow-lg overflow-x-auto">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="w-10 px-6">
                <Checkbox
                  checked={allFiltered}
                  onCheckedChange={() => toggleSelectAll(activeTab)}
                />
              </TableHead>
              {fieldMeta.map((fm: any) => (
                <TableHead key={fm.key} className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort(fm.key)}>
                  <span className="inline-flex items-center gap-1">
                    {fm.label}
                    {sortKey === fm.key ? (sortDir === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />) : <ArrowUpDown size={14} className="opacity-30" />}
                  </span>
                </TableHead>
              ))}
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map((record: any) => (
              <TableRow key={record.record_id} className={`transition-colors cursor-pointer ${sel.has(record.record_id) ? "bg-primary/5" : "hover:bg-muted/50"}`} onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewState({ entity: activeTab, record }); }}>
                <TableCell>
                  <Checkbox
                    checked={sel.has(record.record_id)}
                    onCheckedChange={() => toggleSelect(activeTab, record.record_id)}
                  />
                </TableCell>
                {fieldMeta.map((fm: any) => {
                  const val = record.fields?.[fm.key];
                  if (fm.type === 'bool') {
                    return (
                      <TableCell key={fm.key}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          val ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val ? 'Ja' : 'Nein'}
                        </span>
                      </TableCell>
                    );
                  }
                  if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{val?.label ?? '—'}</span></TableCell>;
                  }
                  if (fm.type.includes('multiplelookup')) {
                    return <TableCell key={fm.key}>{Array.isArray(val) ? val.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>;
                  }
                  if (fm.type.includes('applookup')) {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getApplookupDisplay(activeTab, fm.key, val)}</span></TableCell>;
                  }
                  if (fm.type.includes('date')) {
                    return <TableCell key={fm.key} className="text-muted-foreground">{fmtDate(val)}</TableCell>;
                  }
                  if (fm.type.startsWith('file')) {
                    return (
                      <TableCell key={fm.key}>
                        {val ? (
                          <div className="relative h-8 w-8 rounded bg-muted overflow-hidden">
                            <img src={val} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          </div>
                        ) : '—'}
                      </TableCell>
                    );
                  }
                  if (fm.type === 'string/textarea') {
                    return <TableCell key={fm.key} className="max-w-xs"><span className="truncate block">{val ?? '—'}</span></TableCell>;
                  }
                  if (fm.type === 'geo') {
                    return (
                      <TableCell key={fm.key} className="max-w-[200px]">
                        <span className="truncate block" title={val ? `${val.lat}, ${val.long}` : undefined}>
                          {val?.info ?? (val ? `${val.lat?.toFixed(4)}, ${val.long?.toFixed(4)}` : '—')}
                        </span>
                      </TableCell>
                    );
                  }
                  return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                })}
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDialogState({ entity: activeTab, record })}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTargets({ entity: activeTab, ids: [record.record_id] })}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={fieldMeta.length + 2} className="text-center py-16 text-muted-foreground">
                  Keine Ergebnisse gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(createEntity === 'mitarbeiterverwaltung' || dialogState?.entity === 'mitarbeiterverwaltung') && (
        <MitarbeiterverwaltungDialog
          open={createEntity === 'mitarbeiterverwaltung' || dialogState?.entity === 'mitarbeiterverwaltung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'mitarbeiterverwaltung' ? handleUpdate : (fields: any) => handleCreate('mitarbeiterverwaltung', fields)}
          defaultValues={dialogState?.entity === 'mitarbeiterverwaltung' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Mitarbeiterverwaltung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Mitarbeiterverwaltung']}
        />
      )}
      {(createEntity === 'werkzeugkatalog' || dialogState?.entity === 'werkzeugkatalog') && (
        <WerkzeugkatalogDialog
          open={createEntity === 'werkzeugkatalog' || dialogState?.entity === 'werkzeugkatalog'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'werkzeugkatalog' ? handleUpdate : (fields: any) => handleCreate('werkzeugkatalog', fields)}
          defaultValues={dialogState?.entity === 'werkzeugkatalog' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Werkzeugkatalog']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Werkzeugkatalog']}
        />
      )}
      {(createEntity === 'werkzeugausleihe' || dialogState?.entity === 'werkzeugausleihe') && (
        <WerkzeugausleiheDialog
          open={createEntity === 'werkzeugausleihe' || dialogState?.entity === 'werkzeugausleihe'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'werkzeugausleihe' ? handleUpdate : (fields: any) => handleCreate('werkzeugausleihe', fields)}
          defaultValues={dialogState?.entity === 'werkzeugausleihe' ? dialogState.record?.fields : undefined}
          werkzeugkatalogList={(data as any).werkzeugkatalog ?? []}
          mitarbeiterverwaltungList={(data as any).mitarbeiterverwaltung ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Werkzeugausleihe']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Werkzeugausleihe']}
        />
      )}
      {(createEntity === 'wartung_und_pruefung' || dialogState?.entity === 'wartung_und_pruefung') && (
        <WartungUndPruefungDialog
          open={createEntity === 'wartung_und_pruefung' || dialogState?.entity === 'wartung_und_pruefung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'wartung_und_pruefung' ? handleUpdate : (fields: any) => handleCreate('wartung_und_pruefung', fields)}
          defaultValues={dialogState?.entity === 'wartung_und_pruefung' ? dialogState.record?.fields : undefined}
          werkzeugkatalogList={(data as any).werkzeugkatalog ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['WartungUndPruefung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['WartungUndPruefung']}
        />
      )}
      {viewState?.entity === 'mitarbeiterverwaltung' && (
        <MitarbeiterverwaltungViewDialog
          open={viewState?.entity === 'mitarbeiterverwaltung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'mitarbeiterverwaltung', record: r }); }}
        />
      )}
      {viewState?.entity === 'werkzeugkatalog' && (
        <WerkzeugkatalogViewDialog
          open={viewState?.entity === 'werkzeugkatalog'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'werkzeugkatalog', record: r }); }}
        />
      )}
      {viewState?.entity === 'werkzeugausleihe' && (
        <WerkzeugausleiheViewDialog
          open={viewState?.entity === 'werkzeugausleihe'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'werkzeugausleihe', record: r }); }}
          werkzeugkatalogList={(data as any).werkzeugkatalog ?? []}
          mitarbeiterverwaltungList={(data as any).mitarbeiterverwaltung ?? []}
        />
      )}
      {viewState?.entity === 'wartung_und_pruefung' && (
        <WartungUndPruefungViewDialog
          open={viewState?.entity === 'wartung_und_pruefung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'wartung_und_pruefung', record: r }); }}
          werkzeugkatalogList={(data as any).werkzeugkatalog ?? []}
        />
      )}

      <BulkEditDialog
        open={!!bulkEditOpen}
        onClose={() => setBulkEditOpen(null)}
        onApply={handleBulkEdit}
        fields={bulkEditOpen ? getFieldMeta(bulkEditOpen) : []}
        selectedCount={bulkEditOpen ? selectedIds[bulkEditOpen].size : 0}
        loading={bulkLoading}
        lookupLists={bulkEditOpen ? getLookupLists(bulkEditOpen) : {}}
      />

      <ConfirmDialog
        open={!!deleteTargets}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleBulkDelete}
        title="Ausgewählte löschen"
        description={`Sollen ${deleteTargets?.ids.length ?? 0} Einträge wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
      />
    </PageShell>
  );
}