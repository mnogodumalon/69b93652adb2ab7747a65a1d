import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichWerkzeugausleihe, enrichWartungUndPruefung } from '@/lib/enrich';
import type { EnrichedWerkzeugausleihe, EnrichedWartungUndPruefung } from '@/types/enriched';
import type { Werkzeugkatalog, Werkzeugausleihe, WartungUndPruefung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Wrench, Users, PackageCheck, AlertTriangle, Plus, Pencil, Trash2, ArrowLeftRight, ClipboardCheck, Search, ChevronRight, Calendar, MapPin, User, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { WerkzeugausleiheDialog } from '@/components/dialogs/WerkzeugausleiheDialog';
import { WartungUndPruefungDialog } from '@/components/dialogs/WartungUndPruefungDialog';
import { WerkzeugkatalogDialog } from '@/components/dialogs/WerkzeugkatalogDialog';

export default function DashboardOverview() {
  const {
    mitarbeiterverwaltung, werkzeugkatalog, werkzeugausleihe, wartungUndPruefung,
    mitarbeiterverwaltungMap, werkzeugkatalogMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedWerkzeugausleihe = enrichWerkzeugausleihe(werkzeugausleihe, { werkzeugkatalogMap, mitarbeiterverwaltungMap });
  const enrichedWartungUndPruefung = enrichWartungUndPruefung(wartungUndPruefung, { werkzeugkatalogMap });

  // All hooks before early returns
  const [activeTab, setActiveTab] = useState<'inventar' | 'ausleihe' | 'wartung'>('inventar');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWerkzeug, setSelectedWerkzeug] = useState<Werkzeugkatalog | null>(null);
  const [ausleiheDialogOpen, setAusleiheDialogOpen] = useState(false);
  const [ausleiheEdit, setAusleiheEdit] = useState<EnrichedWerkzeugausleihe | null>(null);
  const [wartungDialogOpen, setWartungDialogOpen] = useState(false);
  const [wartungEdit, setWartungEdit] = useState<EnrichedWartungUndPruefung | null>(null);
  const [werkzeugDialogOpen, setWerkzeugDialogOpen] = useState(false);
  const [werkzeugEdit, setWerkzeugEdit] = useState<Werkzeugkatalog | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'ausleihe' | 'wartung' | 'werkzeug'; id: string } | null>(null);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Active loans (no return date)
  const activeLoans = useMemo(() =>
    enrichedWerkzeugausleihe.filter(a => !a.fields.tatsaechliche_rueckgabe),
    [enrichedWerkzeugausleihe]
  );

  // Overdue loans
  const overdueLoans = useMemo(() =>
    activeLoans.filter(a => a.fields.geplante_rueckgabe && a.fields.geplante_rueckgabe < today),
    [activeLoans, today]
  );

  // Upcoming maintenance (next 30 days)
  const thirtyDaysLater = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  }, []);

  const upcomingMaintenance = useMemo(() =>
    werkzeugkatalog.filter(w =>
      w.fields.naechste_pruefung &&
      w.fields.naechste_pruefung >= today &&
      w.fields.naechste_pruefung <= thirtyDaysLater
    ),
    [werkzeugkatalog, today, thirtyDaysLater]
  );

  const overdueMaintenance = useMemo(() =>
    werkzeugkatalog.filter(w =>
      w.fields.naechste_pruefung && w.fields.naechste_pruefung < today
    ),
    [werkzeugkatalog, today]
  );

  // Tools currently on loan (set of werkzeug IDs)
  const loanedToolIds = useMemo(() => {
    const ids = new Set<string>();
    activeLoans.forEach(a => {
      const id = extractRecordId(a.fields.werkzeug_ausleihe);
      if (id) ids.add(id);
    });
    return ids;
  }, [activeLoans]);

  // Filtered inventar
  const filteredWerkzeug = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return werkzeugkatalog.filter(w =>
      !q ||
      w.fields.werkzeugname?.toLowerCase().includes(q) ||
      w.fields.inventarnummer?.toLowerCase().includes(q) ||
      w.fields.hersteller?.toLowerCase().includes(q) ||
      w.fields.kategorie?.label.toLowerCase().includes(q)
    );
  }, [werkzeugkatalog, searchQuery]);

  const filteredAusleihe = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return enrichedWerkzeugausleihe.filter(a =>
      !q ||
      a.werkzeug_ausleiheName?.toLowerCase().includes(q) ||
      a.mitarbeiter_ausleiheName?.toLowerCase().includes(q) ||
      a.fields.einsatzort?.toLowerCase().includes(q)
    );
  }, [enrichedWerkzeugausleihe, searchQuery]);

  const filteredWartung = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return enrichedWartungUndPruefung.filter(w =>
      !q ||
      w.werkzeug_wartungName?.toLowerCase().includes(q) ||
      w.fields.durchgefuehrt_von?.toLowerCase().includes(q) ||
      w.fields.massnahme_art?.label.toLowerCase().includes(q)
    );
  }, [enrichedWartungUndPruefung, searchQuery]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'ausleihe') {
      await LivingAppsService.deleteWerkzeugausleiheEntry(deleteTarget.id);
    } else if (deleteTarget.type === 'wartung') {
      await LivingAppsService.deleteWartungUndPruefungEntry(deleteTarget.id);
    } else if (deleteTarget.type === 'werkzeug') {
      await LivingAppsService.deleteWerkzeugkatalogEntry(deleteTarget.id);
    }
    setDeleteTarget(null);
    fetchAll();
  };

  const zustandColor = (key?: string) => {
    if (!key) return 'bg-muted text-muted-foreground';
    const map: Record<string, string> = {
      neuwertig: 'bg-emerald-100 text-emerald-700',
      gut: 'bg-green-100 text-green-700',
      gebraucht: 'bg-yellow-100 text-yellow-700',
      reparaturbeduertig: 'bg-orange-100 text-orange-700',
      ausser_betrieb: 'bg-red-100 text-red-700',
    };
    return map[key] ?? 'bg-muted text-muted-foreground';
  };

  const ergebnisColor = (key?: string) => {
    if (!key) return 'bg-muted text-muted-foreground';
    const map: Record<string, string> = {
      bestanden: 'bg-emerald-100 text-emerald-700',
      bedingt_bestanden: 'bg-yellow-100 text-yellow-700',
      nicht_bestanden: 'bg-red-100 text-red-700',
      reparatur_erforderlich: 'bg-orange-100 text-orange-700',
    };
    return map[key] ?? 'bg-muted text-muted-foreground';
  };

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Werkzeuge gesamt"
          value={String(werkzeugkatalog.length)}
          description="im Inventar"
          icon={<Wrench size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Aktive Ausleihen"
          value={String(activeLoans.length)}
          description={overdueLoans.length > 0 ? `${overdueLoans.length} überfällig` : 'keine überfällig'}
          icon={<ArrowLeftRight size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Prüfungen fällig"
          value={String(overdueMaintenance.length + upcomingMaintenance.length)}
          description={`${overdueMaintenance.length} überfällig, ${upcomingMaintenance.length} in 30 Tagen`}
          icon={<ClipboardCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Mitarbeiter"
          value={String(mitarbeiterverwaltung.length)}
          description="erfasst"
          icon={<Users size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Alert banners */}
      {overdueLoans.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
          <AlertTriangle size={18} className="text-red-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="font-semibold text-red-800 text-sm">{overdueLoans.length} Ausleihe{overdueLoans.length > 1 ? 'n' : ''} überfällig</p>
            <p className="text-xs text-red-600 mt-0.5 truncate">
              {overdueLoans.map(a => a.werkzeug_ausleiheName || 'Unbekanntes Werkzeug').join(', ')}
            </p>
          </div>
        </div>
      )}
      {overdueMaintenance.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-orange-50 border border-orange-200">
          <AlertTriangle size={18} className="text-orange-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="font-semibold text-orange-800 text-sm">{overdueMaintenance.length} Prüftermin{overdueMaintenance.length > 1 ? 'e' : ''} überschritten</p>
            <p className="text-xs text-orange-600 mt-0.5 truncate">
              {overdueMaintenance.map(w => w.fields.werkzeugname || 'Unbekannt').join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Main workspace */}
      <div className="rounded-2xl border bg-card overflow-hidden">
        {/* Tab header + actions */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b">
          <div className="flex gap-1 bg-muted rounded-lg p-1 shrink-0">
            {([
              { key: 'inventar', label: 'Inventar', count: werkzeugkatalog.length },
              { key: 'ausleihe', label: 'Ausleihe', count: activeLoans.length },
              { key: 'wartung', label: 'Wartung / Prüfung', count: wartungUndPruefung.length },
            ] as const).map(tab => (
              <button
                key={tab.key}
                onClick={() => { setActiveTab(tab.key); setSearchQuery(''); }}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  activeTab === tab.key
                    ? 'bg-background shadow-sm text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.key === 'inventar' ? 'Inventar' : tab.key === 'ausleihe' ? 'Ausleihe' : 'Wartung'}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === tab.key ? 'bg-primary/10 text-primary' : 'bg-muted-foreground/20'}`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Suchen..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-sm"
              />
            </div>
            {activeTab === 'inventar' && (
              <Button size="sm" onClick={() => { setWerkzeugEdit(null); setWerkzeugDialogOpen(true); }} className="shrink-0">
                <Plus size={14} className="shrink-0" /><span className="hidden sm:inline ml-1">Werkzeug</span>
              </Button>
            )}
            {activeTab === 'ausleihe' && (
              <Button size="sm" onClick={() => { setAusleiheEdit(null); setAusleiheDialogOpen(true); }} className="shrink-0">
                <Plus size={14} className="shrink-0" /><span className="hidden sm:inline ml-1">Ausleihe</span>
              </Button>
            )}
            {activeTab === 'wartung' && (
              <Button size="sm" onClick={() => { setWartungEdit(null); setWartungDialogOpen(true); }} className="shrink-0">
                <Plus size={14} className="shrink-0" /><span className="hidden sm:inline ml-1">Eintrag</span>
              </Button>
            )}
          </div>
        </div>

        {/* Inventar tab */}
        {activeTab === 'inventar' && (
          <div className="overflow-x-auto">
            {filteredWerkzeug.length === 0 ? (
              <EmptyState icon={<Wrench size={40} className="text-muted-foreground" />} text="Keine Werkzeuge gefunden" />
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30 text-muted-foreground text-xs uppercase tracking-wide">
                    <th className="px-4 py-3 text-left font-medium">Werkzeug</th>
                    <th className="px-4 py-3 text-left font-medium hidden md:table-cell">Kategorie</th>
                    <th className="px-4 py-3 text-left font-medium hidden sm:table-cell">Zustand</th>
                    <th className="px-4 py-3 text-left font-medium hidden lg:table-cell">Nächste Prüfung</th>
                    <th className="px-4 py-3 text-left font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Aktionen</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredWerkzeug.map(w => {
                    const isLoaned = loanedToolIds.has(w.record_id);
                    const isOverduePruef = w.fields.naechste_pruefung && w.fields.naechste_pruefung < today;
                    const isUpcomingPruef = !isOverduePruef && w.fields.naechste_pruefung && w.fields.naechste_pruefung <= thirtyDaysLater;
                    return (
                      <tr key={w.record_id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {w.fields.foto ? (
                              <img src={w.fields.foto} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0 border" />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                                <Wrench size={16} className="text-muted-foreground" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-medium truncate">{w.fields.werkzeugname || '—'}</p>
                              <p className="text-xs text-muted-foreground truncate">{w.fields.inventarnummer || ''} {w.fields.hersteller ? `· ${w.fields.hersteller}` : ''}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <span className="text-muted-foreground">{w.fields.kategorie?.label || '—'}</span>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          {w.fields.zustand ? (
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${zustandColor(w.fields.zustand.key)}`}>
                              {w.fields.zustand.label}
                            </span>
                          ) : <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          {w.fields.naechste_pruefung ? (
                            <span className={`text-xs flex items-center gap-1 ${isOverduePruef ? 'text-red-600 font-semibold' : isUpcomingPruef ? 'text-orange-600' : 'text-muted-foreground'}`}>
                              {isOverduePruef && <AlertTriangle size={12} />}
                              {formatDate(w.fields.naechste_pruefung)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">Nicht festgelegt</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isLoaned ? (
                            <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">Ausgeliehen</span>
                          ) : (
                            <span className="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 font-medium flex items-center gap-1 w-fit">
                              <CheckCircle2 size={11} />Verfügbar
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => { setWerkzeugEdit(w); setWerkzeugDialogOpen(true); }}
                              className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                              title="Bearbeiten"
                            >
                              <Pencil size={14} className="shrink-0" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget({ type: 'werkzeug', id: w.record_id })}
                              className="p-1.5 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                              title="Löschen"
                            >
                              <Trash2 size={14} className="shrink-0" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Ausleihe tab */}
        {activeTab === 'ausleihe' && (
          <div className="divide-y">
            {filteredAusleihe.length === 0 ? (
              <EmptyState icon={<ArrowLeftRight size={40} className="text-muted-foreground" />} text="Keine Ausleihen gefunden" />
            ) : (
              filteredAusleihe.map(a => {
                const isActive = !a.fields.tatsaechliche_rueckgabe;
                const isOverdue = isActive && a.fields.geplante_rueckgabe && a.fields.geplante_rueckgabe < today;
                return (
                  <div key={a.record_id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                    <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Wrench size={13} className="text-muted-foreground shrink-0" />
                          <span className="font-medium truncate text-sm">{a.werkzeug_ausleiheName || '—'}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <User size={12} className="text-muted-foreground shrink-0" />
                          <span className="text-xs text-muted-foreground truncate">{a.mitarbeiter_ausleiheName || '—'}</span>
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Calendar size={12} className="text-muted-foreground shrink-0" />
                          <span className="text-xs text-muted-foreground">Ausgeliehen: {a.fields.ausleihdatum ? formatDate(a.fields.ausleihdatum) : '—'}</span>
                        </div>
                        {a.fields.einsatzort && (
                          <div className="flex items-center gap-2 mt-0.5">
                            <MapPin size={12} className="text-muted-foreground shrink-0" />
                            <span className="text-xs text-muted-foreground truncate">{a.fields.einsatzort}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {isActive ? (
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${isOverdue ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                            {isOverdue ? '⚠ Überfällig' : 'Aktiv'}
                          </span>
                        ) : (
                          <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground font-medium">Zurückgegeben</span>
                        )}
                        {a.fields.geplante_rueckgabe && isActive && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock size={11} />bis {formatDate(a.fields.geplante_rueckgabe)}
                          </span>
                        )}
                        {a.fields.tatsaechliche_rueckgabe && (
                          <span className="text-xs text-muted-foreground">Zurück: {formatDate(a.fields.tatsaechliche_rueckgabe)}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => { setAusleiheEdit(a); setAusleiheDialogOpen(true); }}
                        className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                        title="Bearbeiten"
                      >
                        <Pencil size={14} className="shrink-0" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget({ type: 'ausleihe', id: a.record_id })}
                        className="p-1.5 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                        title="Löschen"
                      >
                        <Trash2 size={14} className="shrink-0" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Wartung tab */}
        {activeTab === 'wartung' && (
          <div className="divide-y">
            {filteredWartung.length === 0 ? (
              <EmptyState icon={<ClipboardCheck size={40} className="text-muted-foreground" />} text="Keine Wartungseinträge gefunden" />
            ) : (
              filteredWartung.map(w => (
                <div key={w.record_id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                  <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Wrench size={13} className="text-muted-foreground shrink-0" />
                        <span className="font-medium truncate text-sm">{w.werkzeug_wartungName || '—'}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground truncate">{w.fields.massnahme_art?.label || '—'}</span>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Calendar size={12} className="text-muted-foreground shrink-0" />
                        <span className="text-xs text-muted-foreground">{w.fields.datum_massnahme ? formatDate(w.fields.datum_massnahme) : '—'}</span>
                      </div>
                      {w.fields.durchgefuehrt_von && (
                        <div className="flex items-center gap-2 mt-0.5">
                          <User size={12} className="text-muted-foreground shrink-0" />
                          <span className="text-xs text-muted-foreground truncate">{w.fields.durchgefuehrt_von}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {w.fields.ergebnis && (
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${ergebnisColor(w.fields.ergebnis.key)}`}>
                          {w.fields.ergebnis.label}
                        </span>
                      )}
                      {w.fields.kosten != null && (
                        <span className="text-xs text-muted-foreground">{formatCurrency(w.fields.kosten)}</span>
                      )}
                      {w.fields.naechster_termin && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <ChevronRight size={11} />nächster: {formatDate(w.fields.naechster_termin)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => { setWartungEdit(w); setWartungDialogOpen(true); }}
                      className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                      title="Bearbeiten"
                    >
                      <Pencil size={14} className="shrink-0" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget({ type: 'wartung', id: w.record_id })}
                      className="p-1.5 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                      title="Löschen"
                    >
                      <Trash2 size={14} className="shrink-0" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Upcoming maintenance card */}
      {upcomingMaintenance.length > 0 && activeTab === 'inventar' && (
        <div className="rounded-2xl border bg-card p-4">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <ClipboardCheck size={15} className="text-primary" />
            Prüfungen in den nächsten 30 Tagen ({upcomingMaintenance.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {upcomingMaintenance.map(w => (
              <div key={w.record_id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/40 border border-orange-100">
                <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                  <Calendar size={14} className="text-orange-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{w.fields.werkzeugname || '—'}</p>
                  <p className="text-xs text-orange-600">{w.fields.naechste_pruefung ? formatDate(w.fields.naechste_pruefung) : ''}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dialogs */}
      <WerkzeugausleiheDialog
        open={ausleiheDialogOpen}
        onClose={() => { setAusleiheDialogOpen(false); setAusleiheEdit(null); }}
        onSubmit={async (fields) => {
          if (ausleiheEdit) {
            await LivingAppsService.updateWerkzeugausleiheEntry(ausleiheEdit.record_id, fields);
          } else {
            await LivingAppsService.createWerkzeugausleiheEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={ausleiheEdit?.fields}
        werkzeugkatalogList={werkzeugkatalog}
        mitarbeiterverwaltungList={mitarbeiterverwaltung}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeugausleihe']}
      />

      <WartungUndPruefungDialog
        open={wartungDialogOpen}
        onClose={() => { setWartungDialogOpen(false); setWartungEdit(null); }}
        onSubmit={async (fields) => {
          if (wartungEdit) {
            await LivingAppsService.updateWartungUndPruefungEntry(wartungEdit.record_id, fields);
          } else {
            await LivingAppsService.createWartungUndPruefungEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={wartungEdit?.fields}
        werkzeugkatalogList={werkzeugkatalog}
        enablePhotoScan={AI_PHOTO_SCAN['WartungUndPruefung']}
      />

      <WerkzeugkatalogDialog
        open={werkzeugDialogOpen}
        onClose={() => { setWerkzeugDialogOpen(false); setWerkzeugEdit(null); }}
        onSubmit={async (fields) => {
          if (werkzeugEdit) {
            await LivingAppsService.updateWerkzeugkatalogEntry(werkzeugEdit.record_id, fields);
          } else {
            await LivingAppsService.createWerkzeugkatalogEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={werkzeugEdit?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeugkatalog']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description="Dieser Eintrag wird unwiderruflich gelöscht."
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
      {icon}
      <p className="text-sm">{text}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
