// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS, LOOKUP_OPTIONS, FIELD_TYPES } from '@/types/app';
import type { Mitarbeiterverwaltung, Werkzeugkatalog, Werkzeugausleihe, WartungUndPruefung } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: unknown): string | null {
  if (!url) return null;
  if (typeof url !== 'string') return null;
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

/** Upload a file to LivingApps. Returns the file URL for use in record fields. */
export async function uploadFile(file: File | Blob, filename?: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file, filename ?? (file instanceof File ? file.name : 'upload'));
  const res = await fetch(`${API_BASE_URL}/files`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) throw new Error(`File upload failed: ${res.status}`);
  const data = await res.json();
  return data.url;
}

function enrichLookupFields<T extends { fields: Record<string, unknown> }>(
  records: T[], entityKey: string
): T[] {
  const opts = LOOKUP_OPTIONS[entityKey];
  if (!opts) return records;
  return records.map(r => {
    const fields = { ...r.fields };
    for (const [fieldKey, options] of Object.entries(opts)) {
      const val = fields[fieldKey];
      if (typeof val === 'string') {
        const m = options.find(o => o.key === val);
        fields[fieldKey] = m ?? { key: val, label: val };
      } else if (Array.isArray(val)) {
        fields[fieldKey] = val.map(v => {
          if (typeof v === 'string') {
            const m = options.find(o => o.key === v);
            return m ?? { key: v, label: v };
          }
          return v;
        });
      }
    }
    return { ...r, fields } as T;
  });
}

/** Normalize fields for API writes: strip lookup objects to keys, fix date formats. */
export function cleanFieldsForApi(
  fields: Record<string, unknown>,
  entityKey: string
): Record<string, unknown> {
  const clean: Record<string, unknown> = { ...fields };
  for (const [k, v] of Object.entries(clean)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && 'key' in v) clean[k] = (v as any).key;
    if (Array.isArray(v)) clean[k] = v.map((item: any) => item && typeof item === 'object' && 'key' in item ? item.key : item);
  }
  const types = FIELD_TYPES[entityKey];
  if (types) {
    for (const [k, ft] of Object.entries(types)) {
      const val = clean[k];
      if (typeof val !== 'string' || !val) continue;
      if (ft === 'date/datetimeminute') clean[k] = val.slice(0, 16);
      else if (ft === 'date/date') clean[k] = val.slice(0, 10);
    }
  }
  return clean;
}

let _cachedUserProfile: Record<string, unknown> | null = null;

export async function getUserProfile(): Promise<Record<string, unknown>> {
  if (_cachedUserProfile) return _cachedUserProfile;
  const raw = await callApi('GET', '/user');
  const skip = new Set(['id', 'image', 'lang', 'gender', 'title', 'fax', 'menus', 'initials']);
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v != null && !skip.has(k)) data[k] = v;
  }
  _cachedUserProfile = data;
  return data;
}

export interface HeaderProfile {
  firstname: string;
  surname: string;
  email: string;
  image: string | null;
  company: string | null;
}

let _cachedHeaderProfile: HeaderProfile | null = null;

export async function getHeaderProfile(): Promise<HeaderProfile> {
  if (_cachedHeaderProfile) return _cachedHeaderProfile;
  const raw = await callApi('GET', '/user');
  _cachedHeaderProfile = {
    firstname: raw.firstname ?? '',
    surname: raw.surname ?? '',
    email: raw.email ?? '',
    image: raw.image ?? null,
    company: raw.company ?? null,
  };
  return _cachedHeaderProfile;
}

export interface AppGroupInfo {
  id: string;
  name: string;
  image: string | null;
  createdat: string;
  /** Resolved link: /objects/{id}/ if the dashboard exists, otherwise /gateway/apps/{firstAppId}?template=list_page */
  href: string;
}

let _cachedAppGroups: AppGroupInfo[] | null = null;

export async function getAppGroups(): Promise<AppGroupInfo[]> {
  if (_cachedAppGroups) return _cachedAppGroups;
  const raw = await callApi('GET', '/appgroups?with=apps');
  const groups: AppGroupInfo[] = Object.values(raw)
    .map((g: any) => {
      const firstAppId = Object.keys(g.apps ?? {})[0] ?? g.id;
      return {
        id: g.id,
        name: g.name,
        image: g.image ?? null,
        createdat: g.createdat ?? '',
        href: `/gateway/apps/${firstAppId}?template=list_page`,
        _firstAppId: firstAppId,
      };
    })
    .sort((a, b) => b.createdat.localeCompare(a.createdat));

  // Check which appgroups have a working dashboard at /objects/{id}/
  const checks = await Promise.allSettled(
    groups.map(g => fetch(`/objects/${g.id}/`, { method: 'HEAD', credentials: 'include' }))
  );
  checks.forEach((result, i) => {
    if (result.status === 'fulfilled' && result.value.ok) {
      groups[i].href = `/objects/${groups[i].id}/`;
    }
  });

  // Clean up internal helper property
  groups.forEach(g => delete (g as any)._firstAppId);

  _cachedAppGroups = groups;
  return _cachedAppGroups;
}

export class LivingAppsService {
  // --- MITARBEITERVERWALTUNG ---
  static async getMitarbeiterverwaltung(): Promise<Mitarbeiterverwaltung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.MITARBEITERVERWALTUNG}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Mitarbeiterverwaltung[];
    return enrichLookupFields(records, 'mitarbeiterverwaltung');
  }
  static async getMitarbeiterverwaltungEntry(id: string): Promise<Mitarbeiterverwaltung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.MITARBEITERVERWALTUNG}/records/${id}`);
    const record = { record_id: data.id, ...data } as Mitarbeiterverwaltung;
    return enrichLookupFields([record], 'mitarbeiterverwaltung')[0];
  }
  static async createMitarbeiterverwaltungEntry(fields: Mitarbeiterverwaltung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.MITARBEITERVERWALTUNG}/records`, { fields });
  }
  static async updateMitarbeiterverwaltungEntry(id: string, fields: Partial<Mitarbeiterverwaltung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.MITARBEITERVERWALTUNG}/records/${id}`, { fields });
  }
  static async deleteMitarbeiterverwaltungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.MITARBEITERVERWALTUNG}/records/${id}`);
  }

  // --- WERKZEUGKATALOG ---
  static async getWerkzeugkatalog(): Promise<Werkzeugkatalog[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.WERKZEUGKATALOG}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Werkzeugkatalog[];
    return enrichLookupFields(records, 'werkzeugkatalog');
  }
  static async getWerkzeugkatalogEntry(id: string): Promise<Werkzeugkatalog | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.WERKZEUGKATALOG}/records/${id}`);
    const record = { record_id: data.id, ...data } as Werkzeugkatalog;
    return enrichLookupFields([record], 'werkzeugkatalog')[0];
  }
  static async createWerkzeugkatalogEntry(fields: Werkzeugkatalog['fields']) {
    return callApi('POST', `/apps/${APP_IDS.WERKZEUGKATALOG}/records`, { fields });
  }
  static async updateWerkzeugkatalogEntry(id: string, fields: Partial<Werkzeugkatalog['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.WERKZEUGKATALOG}/records/${id}`, { fields });
  }
  static async deleteWerkzeugkatalogEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.WERKZEUGKATALOG}/records/${id}`);
  }

  // --- WERKZEUGAUSLEIHE ---
  static async getWerkzeugausleihe(): Promise<Werkzeugausleihe[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.WERKZEUGAUSLEIHE}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Werkzeugausleihe[];
    return enrichLookupFields(records, 'werkzeugausleihe');
  }
  static async getWerkzeugausleiheEntry(id: string): Promise<Werkzeugausleihe | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.WERKZEUGAUSLEIHE}/records/${id}`);
    const record = { record_id: data.id, ...data } as Werkzeugausleihe;
    return enrichLookupFields([record], 'werkzeugausleihe')[0];
  }
  static async createWerkzeugausleiheEntry(fields: Werkzeugausleihe['fields']) {
    return callApi('POST', `/apps/${APP_IDS.WERKZEUGAUSLEIHE}/records`, { fields });
  }
  static async updateWerkzeugausleiheEntry(id: string, fields: Partial<Werkzeugausleihe['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.WERKZEUGAUSLEIHE}/records/${id}`, { fields });
  }
  static async deleteWerkzeugausleiheEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.WERKZEUGAUSLEIHE}/records/${id}`);
  }

  // --- WARTUNG_UND_PRUEFUNG ---
  static async getWartungUndPruefung(): Promise<WartungUndPruefung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.WARTUNG_UND_PRUEFUNG}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as WartungUndPruefung[];
    return enrichLookupFields(records, 'wartung_und_pruefung');
  }
  static async getWartungUndPruefungEntry(id: string): Promise<WartungUndPruefung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.WARTUNG_UND_PRUEFUNG}/records/${id}`);
    const record = { record_id: data.id, ...data } as WartungUndPruefung;
    return enrichLookupFields([record], 'wartung_und_pruefung')[0];
  }
  static async createWartungUndPruefungEntry(fields: WartungUndPruefung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.WARTUNG_UND_PRUEFUNG}/records`, { fields });
  }
  static async updateWartungUndPruefungEntry(id: string, fields: Partial<WartungUndPruefung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.WARTUNG_UND_PRUEFUNG}/records/${id}`, { fields });
  }
  static async deleteWartungUndPruefungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.WARTUNG_UND_PRUEFUNG}/records/${id}`);
  }

}