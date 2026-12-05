import i18next, { type i18n } from 'i18next';

export const SUPPORTED_LOCALES = ['en', 'he'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export interface TranslationCatalog {
  common: {
    brand: string;
    tagline: string;
    stageBadge: string;
    themeLight: string;
    themeDark: string;
    localeToggle: string;
    refresh: string;
  };
  status: {
    heading: string;
    gatewayLabel: string;
    businessLogicLabel: string;
    postgresLabel: string;
    redisLabel: string;
    minioLabel: string;
    seededPersonas: string;
    seededWorkspaces: string;
    healthy: string;
    degraded: string;
    down: string;
  };
  auth: {
    signIn: string;
    register: string;
    guestMode: string;
    signOut: string;
    signOutAll: string;
    mfaRequired: string;
    exportData: string;
    deleteAccount: string;
    sessionsTitle: string;
  };
}

export const enMessages: TranslationCatalog = {
  common: {
    brand: 'Linzer Hub',
    tagline: 'Multi-Tenant Collaborative Workspace & Ops Hub',
    stageBadge: 'Stage 2 — Identity, Sessions & GDPR (v0.2.0)',
    themeLight: 'Light',
    themeDark: 'Dark',
    localeToggle: 'עברית (RTL)',
    refresh: 'Refresh Status',
  },
  status: {
    heading: 'Live Platform Health',
    gatewayLabel: 'API Gateway (-gw)',
    businessLogicLabel: 'Business Logic (-bl)',
    postgresLabel: 'PostgreSQL 17 + PgBouncer',
    redisLabel: 'Redis 7.4',
    minioLabel: 'MinIO Object Store',
    seededPersonas: 'Seeded Test Personas',
    seededWorkspaces: 'Seeded Workspaces',
    healthy: 'Operational',
    degraded: 'Degraded',
    down: 'Offline',
  },
  auth: {
    signIn: 'Sign In',
    register: 'Create Account',
    guestMode: 'Continue as Guest',
    signOut: 'Sign Out',
    signOutAll: 'Sign Out Everywhere',
    mfaRequired: 'MFA Verification Code',
    exportData: 'Download My Data (GDPR)',
    deleteAccount: 'Delete Account',
    sessionsTitle: 'Active Devices & Sessions',
  },
};

export const heMessages: TranslationCatalog = {
  common: {
    brand: 'לינזר האב',
    tagline: 'מרחב עבודה שיתופי מרובה-דיירים ותפעול',
    stageBadge: 'שלב 2 — זהות, סשנים ואבטחה (v0.2.0)',
    themeLight: 'בהיר',
    themeDark: 'כהה',
    localeToggle: 'English (LTR)',
    refresh: 'רענן סטטוס',
  },
  status: {
    heading: 'בריאות מערכת בזמן אמת',
    gatewayLabel: 'שער API (-gw)',
    businessLogicLabel: 'לוגיקה עסקית (-bl)',
    postgresLabel: 'PostgreSQL 17 + PgBouncer',
    redisLabel: 'Redis 7.4',
    minioLabel: 'אחסון MinIO',
    seededPersonas: 'משתמשי בדיקה פעילים',
    seededWorkspaces: 'סביבות עבודה פעילות',
    healthy: 'תקין',
    degraded: 'מוגבל',
    down: 'לא זמין',
  },
  auth: {
    signIn: 'התחברות',
    register: 'יצירת חשבון',
    guestMode: 'המשך כאורח',
    signOut: 'התנתק',
    signOutAll: 'התנתק מכל המכשירים',
    mfaRequired: 'קוד אימות דו-שלבי',
    exportData: 'הורד את המידע שלי (GDPR)',
    deleteAccount: 'מחק חשבון',
    sessionsTitle: 'מכשירים וסשנים פעילים',
  },
};

export function isRtlLocale(locale: string): boolean {
  return locale === 'he' || locale.startsWith('he-');
}

export function getDirection(locale: string): 'ltr' | 'rtl' {
  return isRtlLocale(locale) ? 'rtl' : 'ltr';
}

export function createFfappI18n(initialLocale: SupportedLocale = 'en'): i18n {
  const instance = i18next.createInstance();
  void instance.init({
    lng: initialLocale,
    fallbackLng: 'en',
    initImmediate: false,
    resources: {
      en: { translation: enMessages },
      he: { translation: heMessages },
    },
    interpolation: { escapeValue: false },
  });
  return instance;
}
