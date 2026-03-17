// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Mitarbeiterverwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    personalnummer?: string;
    abteilung?: LookupValue;
    telefon?: string;
    email?: string;
  };
}

export interface Werkzeugkatalog {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    anschaffungswert?: number;
    standort?: string;
    zustand?: LookupValue;
    pruefpflichtig?: boolean;
    pruefintervall?: LookupValue;
    naechste_pruefung?: string; // Format: YYYY-MM-DD oder ISO String
    foto?: string;
    bemerkungen_werkzeug?: string;
    werkzeugname?: string;
    inventarnummer?: string;
    kategorie?: LookupValue;
    hersteller?: string;
    modell?: string;
    seriennummer?: string;
    anschaffungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Werkzeugausleihe {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug_ausleihe?: string; // applookup -> URL zu 'Werkzeugkatalog' Record
    mitarbeiter_ausleihe?: string; // applookup -> URL zu 'Mitarbeiterverwaltung' Record
    ausleihdatum?: string; // Format: YYYY-MM-DD oder ISO String
    geplante_rueckgabe?: string; // Format: YYYY-MM-DD oder ISO String
    tatsaechliche_rueckgabe?: string; // Format: YYYY-MM-DD oder ISO String
    zustand_rueckgabe?: LookupValue;
    einsatzort?: string;
    bemerkungen_ausleihe?: string;
  };
}

export interface WartungUndPruefung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug_wartung?: string; // applookup -> URL zu 'Werkzeugkatalog' Record
    massnahme_art?: LookupValue;
    datum_massnahme?: string; // Format: YYYY-MM-DD oder ISO String
    durchgefuehrt_von?: string;
    ergebnis?: LookupValue;
    naechster_termin?: string; // Format: YYYY-MM-DD oder ISO String
    kosten?: number;
    protokoll_anhang?: string;
    bemerkungen_wartung?: string;
  };
}

export const APP_IDS = {
  MITARBEITERVERWALTUNG: '69b9362807de6fa259af8fb0',
  WERKZEUGKATALOG: '69b9362dc1891bbed02ed793',
  WERKZEUGAUSLEIHE: '69b9362e4aa3cdcd3754282e',
  WARTUNG_UND_PRUEFUNG: '69b9362f6c231f96d04631e9',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  mitarbeiterverwaltung: {
    abteilung: [{ key: "montage", label: "Montage" }, { key: "installation", label: "Installation" }, { key: "wartung", label: "Wartung" }, { key: "buero", label: "Büro / Verwaltung" }, { key: "lager", label: "Lager" }, { key: "sonstiges", label: "Sonstiges" }],
  },
  werkzeugkatalog: {
    zustand: [{ key: "neuwertig", label: "Neuwertig" }, { key: "gut", label: "Gut" }, { key: "gebraucht", label: "Gebraucht" }, { key: "reparaturbeduertig", label: "Reparaturbedürftig" }, { key: "ausser_betrieb", label: "Außer Betrieb" }],
    pruefintervall: [{ key: "jaehrlich", label: "Jährlich" }, { key: "halbjaehrlich", label: "Halbjährlich" }, { key: "vierteljaehrlich", label: "Vierteljährlich" }, { key: "alle_2_jahre", label: "Alle 2 Jahre" }, { key: "nicht_festgelegt", label: "Nicht festgelegt" }],
    kategorie: [{ key: "handwerkzeug", label: "Handwerkzeug" }, { key: "elektrowerkzeug", label: "Elektrowerkzeug" }, { key: "messgeraet", label: "Messgerät" }, { key: "pruefgeraet", label: "Prüfgerät" }, { key: "maschine", label: "Maschine" }, { key: "schutzausruestung", label: "Schutzausrüstung" }, { key: "sonstiges", label: "Sonstiges" }],
  },
  werkzeugausleihe: {
    zustand_rueckgabe: [{ key: "einwandfrei", label: "Einwandfrei" }, { key: "leichte_spuren", label: "Leichte Gebrauchsspuren" }, { key: "beschaedigt", label: "Beschädigt" }, { key: "defekt", label: "Defekt" }],
  },
  wartung_und_pruefung: {
    massnahme_art: [{ key: "wartung", label: "Wartung" }, { key: "pruefung_dguv", label: "Prüfung (DGUV V3)" }, { key: "reparatur", label: "Reparatur" }, { key: "kalibrierung", label: "Kalibrierung" }, { key: "sichtpruefung", label: "Sichtprüfung" }, { key: "sonstiges", label: "Sonstiges" }],
    ergebnis: [{ key: "bestanden", label: "Bestanden / In Ordnung" }, { key: "bedingt_bestanden", label: "Bedingt bestanden" }, { key: "nicht_bestanden", label: "Nicht bestanden" }, { key: "reparatur_erforderlich", label: "Reparatur erforderlich" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'mitarbeiterverwaltung': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'personalnummer': 'string/text',
    'abteilung': 'lookup/select',
    'telefon': 'string/tel',
    'email': 'string/email',
  },
  'werkzeugkatalog': {
    'anschaffungswert': 'number',
    'standort': 'string/text',
    'zustand': 'lookup/radio',
    'pruefpflichtig': 'bool',
    'pruefintervall': 'lookup/select',
    'naechste_pruefung': 'date/date',
    'foto': 'file',
    'bemerkungen_werkzeug': 'string/textarea',
    'werkzeugname': 'string/text',
    'inventarnummer': 'string/text',
    'kategorie': 'lookup/select',
    'hersteller': 'string/text',
    'modell': 'string/text',
    'seriennummer': 'string/text',
    'anschaffungsdatum': 'date/date',
  },
  'werkzeugausleihe': {
    'werkzeug_ausleihe': 'applookup/select',
    'mitarbeiter_ausleihe': 'applookup/select',
    'ausleihdatum': 'date/datetimeminute',
    'geplante_rueckgabe': 'date/date',
    'tatsaechliche_rueckgabe': 'date/date',
    'zustand_rueckgabe': 'lookup/radio',
    'einsatzort': 'string/text',
    'bemerkungen_ausleihe': 'string/textarea',
  },
  'wartung_und_pruefung': {
    'werkzeug_wartung': 'applookup/select',
    'massnahme_art': 'lookup/radio',
    'datum_massnahme': 'date/date',
    'durchgefuehrt_von': 'string/text',
    'ergebnis': 'lookup/radio',
    'naechster_termin': 'date/date',
    'kosten': 'number',
    'protokoll_anhang': 'file',
    'bemerkungen_wartung': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMitarbeiterverwaltung = StripLookup<Mitarbeiterverwaltung['fields']>;
export type CreateWerkzeugkatalog = StripLookup<Werkzeugkatalog['fields']>;
export type CreateWerkzeugausleihe = StripLookup<Werkzeugausleihe['fields']>;
export type CreateWartungUndPruefung = StripLookup<WartungUndPruefung['fields']>;