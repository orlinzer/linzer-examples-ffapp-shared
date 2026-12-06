export interface RegionalPrefs {
  locale: 'en' | 'he';
  timezone: string;
  clock: '12h' | '24h';
  unit_system: 'metric' | 'imperial';
  currency: 'USD' | 'EUR' | 'ILS';
}

export const DEFAULT_REGIONAL_PREFS: RegionalPrefs = {
  locale: 'en',
  timezone: 'UTC',
  clock: '24h',
  unit_system: 'metric',
  currency: 'USD',
};

export function formatDateTime(value: Date | string | number, prefs: RegionalPrefs = DEFAULT_REGIONAL_PREFS): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(prefs.locale, {
    timeZone: prefs.timezone,
    hour12: prefs.clock === '12h',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatCurrency(amount: number, prefs: RegionalPrefs = DEFAULT_REGIONAL_PREFS): string {
  return new Intl.NumberFormat(prefs.locale, {
    style: 'currency',
    currency: prefs.currency,
  }).format(amount);
}

export function formatDistance(meters: number, prefs: RegionalPrefs = DEFAULT_REGIONAL_PREFS): string {
  if (prefs.unit_system === 'imperial') {
    const miles = meters / 1609.344;
    return `${new Intl.NumberFormat(prefs.locale, { maximumFractionDigits: 1 }).format(miles)} mi`;
  }
  const km = meters / 1000;
  return `${new Intl.NumberFormat(prefs.locale, { maximumFractionDigits: 1 }).format(km)} km`;
}

export const formatRegionalDateTime = formatDateTime;
export const formatRegionalCurrency = formatCurrency;
export const formatRegionalDistance = formatDistance;
