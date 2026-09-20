const FALLBACK_TIMEZONES = [
  'Pacific/Midway', 'Pacific/Honolulu', 'America/Anchorage', 'America/Los_Angeles',
  'America/Denver', 'America/Chicago', 'America/New_York', 'America/Sao_Paulo',
  'Atlantic/Azores', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Europe/Moscow', 'Africa/Cairo', 'Africa/Johannesburg', 'Asia/Dubai',
  'Asia/Karachi', 'Asia/Kolkata', 'Asia/Dhaka', 'Asia/Bangkok',
  'Asia/Shanghai', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Auckland',
];

function listTimezones(): string[] {
  try {
    const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('timeZone');
    if (supported && supported.length > 0) return supported;
  } catch {
    // fall through to the fallback list below
  }
  return FALLBACK_TIMEZONES;
}

export interface TimezoneOption {
  id: string;
  region: string;
  label: string;
  offsetLabel: string;
}

function offsetLabelFor(tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
  } catch {
    return '';
  }
}

export function getGroupedTimezones(): Record<string, TimezoneOption[]> {
  const groups: Record<string, TimezoneOption[]> = {};
  for (const tz of listTimezones()) {
    const [region, ...rest] = tz.split('/');
    if (rest.length === 0) continue;
    const label = rest.join('/').replace(/_/g, ' ');
    const option: TimezoneOption = { id: tz, region, label, offsetLabel: offsetLabelFor(tz) };
    (groups[region] ??= []).push(option);
  }
  for (const region of Object.keys(groups)) {
    groups[region].sort((a, b) => a.label.localeCompare(b.label));
  }
  return groups;
}
