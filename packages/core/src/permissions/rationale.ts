import type { SupportedLocale } from '../i18n';

export type RationalePermissionKind = 'camera' | 'microphone' | 'notifications' | 'geolocation';

export interface PermissionRationaleCopy {
  permission: RationalePermissionKind;
  title: string;
  rationale: string;
  denialRecovery: string;
  primaryActionLabel: string;
}

const EN_COPY: Record<RationalePermissionKind, PermissionRationaleCopy> = {
  notifications: {
    permission: 'notifications',
    title: 'Enable Workspace Alerts & Security Notifications',
    rationale: 'Receive real-time alerts when teammates mention you, media scans finish, or security events occur.',
    denialRecovery: 'You can enable notifications anytime in Browser Site Settings -> Notifications or OS Settings.',
    primaryActionLabel: 'Allow Notifications',
  },
  camera: {
    permission: 'camera',
    title: 'Camera Access for Live Media & QR',
    rationale: 'Used only when you attach a live photo or join an audio/video call room.',
    denialRecovery: 'Blocked? Open Browser/OS Privacy -> Camera and allow Linzer Hub, or upload a file instead.',
    primaryActionLabel: 'Enable Camera',
  },
  microphone: {
    permission: 'microphone',
    title: 'Microphone Access for Voice & Calls',
    rationale: 'Used only when you explicitly start a voice note or join a call.',
    denialRecovery: 'Blocked? Check Browser/OS Privacy -> Microphone settings; text collaboration still works.',
    primaryActionLabel: 'Enable Microphone',
  },
  geolocation: {
    permission: 'geolocation',
    title: 'Optional Location Context',
    rationale: 'Used only when attaching location context to a workspace item.',
    denialRecovery: 'You can keep location disabled and enter region preferences manually.',
    primaryActionLabel: 'Allow Location',
  },
};

const HE_COPY: Record<RationalePermissionKind, PermissionRationaleCopy> = {
  notifications: {
    permission: 'notifications',
    title: 'הפעל התראות מרחב עבודה ואבטחה',
    rationale: 'קבל עדכונים בזמן אמת על אזכורים, סריקות מדיה ואירועי אבטחה בחשבונך.',
    denialRecovery: 'ניתן להפעיל התראות בכל עת בהגדרות הדפדפן או מערכת ההפעלה.',
    primaryActionLabel: 'אפשר התראות',
  },
  camera: {
    permission: 'camera',
    title: 'גישה למצלמה עבור מדיה ושיחות',
    rationale: 'נדרשת רק בעת צילום ישיר או הצטרפות לחדר וידאו.',
    denialRecovery: 'חסום? פתח את הגדרות הפרטיות בדפדפן/מערכת או העלה קובץ מהמכשיר.',
    primaryActionLabel: 'אפשר מצלמה',
  },
  microphone: {
    permission: 'microphone',
    title: 'גישה למיקרופון לשיחות',
    rationale: 'נדרשת רק בעת הפעלת שמע או הצטרפות לשיחה.',
    denialRecovery: 'ניתן להמשיך לעבוד בטקסט מלא ולעדכן הרשאה בהגדרות המכשיר.',
    primaryActionLabel: 'אפשר מיקרופון',
  },
  geolocation: {
    permission: 'geolocation',
    title: 'גישה אופציונלית למיקום',
    rationale: 'משמשת רק בעת שיוך מיקום יזום לפריט עבודה.',
    denialRecovery: 'אין חובה לשתף מיקום — אפשר להגדיר אזור ידנית.',
    primaryActionLabel: 'אפשר מיקום',
  },
};

/**
 * Just-in-time permission rationale and denial recovery copy (FR-COMP-007).
 */
export function getPermissionRationale(
  permission: RationalePermissionKind,
  locale: SupportedLocale = 'en',
): PermissionRationaleCopy {
  return locale === 'he' ? HE_COPY[permission] : EN_COPY[permission];
}
