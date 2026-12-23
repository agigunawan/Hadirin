export type ConfigFieldKey =
  | 'full_name'
  | 'nip_or_id'
  | 'gender'
  | 'agency'
  | 'position'
  | 'phone'
  | 'address'
  | 'coordinates'
  | 'swafoto'
  | 'transport';

export interface FieldConfigState {
  enabled: boolean;
  required: boolean;
}

export type ResolvedConfigFields = Record<ConfigFieldKey, FieldConfigState>;

export type EventGeofenceMode = 'all_locations' | 'work_location' | 'custom';

export interface EventGeofenceConfig {
  enabled: boolean;
  mode: EventGeofenceMode;
  workLocationId: string | null;
  customName: string;
  latitude: string;
  longitude: string;
  radiusMeters: number;
}

export const DEFAULT_EVENT_GEOFENCE: EventGeofenceConfig = {
  enabled: false,
  mode: 'all_locations',
  workLocationId: null,
  customName: '',
  latitude: '',
  longitude: '',
  radiusMeters: 100,
};

export type StoredConfigFields =
  | (ResolvedConfigFields & { geofence?: EventGeofenceConfig })
  | Record<string, unknown>
  | { fields: string[] }
  | string[];

export const DEFAULT_FIELDS_CONFIG: ResolvedConfigFields = {
  full_name: { enabled: true, required: true },
  nip_or_id: { enabled: true, required: true },
  gender: { enabled: true, required: true },
  agency: { enabled: true, required: true },
  position: { enabled: true, required: true },
  phone: { enabled: true, required: true },
  address: { enabled: true, required: true },
  coordinates: { enabled: false, required: false },
  swafoto: { enabled: false, required: false },
  transport: { enabled: false, required: false },
};

export const CONFIG_FIELD_META: Array<{
  key: ConfigFieldKey;
  label: string;
  description: string;
}> = [
  { key: 'full_name', label: 'Nama Lengkap & Gelar', description: 'Identitas nama peserta di daftar hadir' },
  { key: 'nip_or_id', label: 'NIP / NIK / ID Pegawai', description: 'Nomor identitas & pencegah duplikasi' },
  { key: 'gender', label: 'Jenis Kelamin', description: 'Laki-laki / Perempuan' },
  { key: 'agency', label: 'Instansi / Bagian Asal', description: 'Asal unit kerja atau instansi eksternal' },
  { key: 'position', label: 'Jabatan Kedinasan', description: 'Jabatan peserta saat rapat' },
  { key: 'phone', label: 'Nomor HP / WhatsApp', description: 'Kontak koordinasi kedinasan' },
  { key: 'address', label: 'Alamat Instansi / Domisili', description: 'Alamat peserta' },
  { key: 'coordinates', label: 'Koordinat Lokasi GPS', description: 'Deteksi lokasi perangkat & geofencing' },
  { key: 'swafoto', label: 'Swafoto (Selfie)', description: 'Foto kamera wajah bukti kehadiran' },
  { key: 'transport', label: 'Biaya Penggantian Transport', description: 'Isian rekening bank kondisional' },
];

export function resolveConfigFields(raw: unknown): ResolvedConfigFields {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_FIELDS_CONFIG);
  }

  const rawObj = raw as Record<string, unknown>;
  const source = Array.isArray(raw)
    ? raw
    : Array.isArray(rawObj.fields)
      ? rawObj.fields
      : rawObj;

  if (Array.isArray(source)) {
    const resolved = {} as ResolvedConfigFields;
    for (const key of Object.keys(DEFAULT_FIELDS_CONFIG) as ConfigFieldKey[]) {
      const enabled = source.includes(key);
      resolved[key] = { enabled, required: enabled };
    }
    return resolved;
  }

  const record = source as Record<string, unknown>;
  if (Object.keys(record).length === 0) {
    return structuredClone(DEFAULT_FIELDS_CONFIG);
  }

  const resolved = {} as ResolvedConfigFields;
  for (const key of Object.keys(DEFAULT_FIELDS_CONFIG) as ConfigFieldKey[]) {
    const item = record[key];
    let enabled = false;
    if (typeof item === 'boolean') {
      enabled = item;
    } else if (item && typeof item === 'object') {
      const itemObj = item as Record<string, unknown>;
      enabled = Boolean(itemObj.enabled ?? itemObj.required ?? false);
    }
    resolved[key] = { enabled, required: enabled };
  }
  return resolved;
}

export function isFieldActive(raw: unknown, field: ConfigFieldKey): boolean {
  return resolveConfigFields(raw)[field].enabled;
}

export function isFieldRequired(raw: unknown, field: ConfigFieldKey): boolean {
  return resolveConfigFields(raw)[field].required;
}

export function resolveEventGeofence(raw: unknown): EventGeofenceConfig | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const rawGeo = (raw as Record<string, unknown>).geofence;
  if (!rawGeo || typeof rawGeo !== 'object' || Array.isArray(rawGeo)) {
    return null;
  }

  const geo = rawGeo as Record<string, unknown>;
  const modeRaw = String(geo.mode ?? 'all_locations');
  const mode: EventGeofenceMode =
    modeRaw === 'work_location' || modeRaw === 'custom'
      ? modeRaw
      : 'all_locations';
  const radiusNum = Number(geo.radiusMeters);
  const radiusMeters =
    Number.isFinite(radiusNum) && radiusNum >= 10
      ? Math.min(10000, Math.round(radiusNum))
      : DEFAULT_EVENT_GEOFENCE.radiusMeters;

  return {
    enabled: Boolean(geo.enabled),
    mode,
    workLocationId:
      typeof geo.workLocationId === 'string' && geo.workLocationId.trim()
        ? geo.workLocationId.trim()
        : null,
    customName: typeof geo.customName === 'string' ? geo.customName.trim() : '',
    latitude: typeof geo.latitude === 'string' ? geo.latitude.trim() : '',
    longitude: typeof geo.longitude === 'string' ? geo.longitude.trim() : '',
    radiusMeters,
  };
}

export function serializeEventConfig(
  fields: ResolvedConfigFields,
  geofence: EventGeofenceConfig
): StoredConfigFields {
  const effectiveFields: ResolvedConfigFields = geofence.enabled
    ? { ...fields, coordinates: { enabled: true, required: true } }
    : fields;
  return {
    ...effectiveFields,
    geofence,
  };
}
