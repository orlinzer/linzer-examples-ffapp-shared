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
  workspace: {
    heading: string;
    createWorkspace: string;
    inviteMember: string;
    searchPlaceholder: string;
    emptyState: string;
    offlineBadge: string;
    wsConnected: string;
  };
  editor: {
    newItem: string;
    saveDraft: string;
    publish: string;
    conflictBanner: string;
    exportPdf: string;
    commentsHeading: string;
  };
  trash: {
    heading: string;
    restore: string;
    emptyTrash: string;
    undoDelete: string;
  };
  media: {
    uploadLabel: string;
    quarantined: string;
    available: string;
    infected: string;
  };
  admin: {
    heading: string;
    usersTab: string;
    auditTab: string;
    verifyChain: string;
  };
  palette: {
    title: string;
    shortcutsHint: string;
  };
  onboarding: {
    heading: string;
    starterTemplates: string;
    dismissCoachMark: string;
  };
  changelog: {
    heading: string;
  };
  regional: {
    heading: string;
    savePrefs: string;
  };
  compliance: {
    cookieTitle: string;
    rejectNonEssential: string;
    acceptAll: string;
    legalGateTitle: string;
    acceptUpdatedPolicies: string;
    privacyLink: string;
    termsLink: string;
    imprintLink: string;
    licensesLink: string;
    helpLink: string;
    statusLink: string;
  };
  notifications: {
    heading: string;
    markAllRead: string;
    empty: string;
    enablePush: string;
    savePreferences: string;
  };
  billing: {
    heading: string;
    currentPlan: string;
    upgradeToPro: string;
    restorePurchases: string;
    manageSubscription: string;
    promoPlaceholder: string;
    applyPromo: string;
    quotasHeading: string;
    warning80: string;
    exceeded100: string;
    graceBanner: string;
    holdBanner: string;
    revokedBanner: string;
    adSlotLabel: string;
    adFreeActive: string;
  };
  ops: {
    forceUpdateTitle: string;
    flagsTab: string;
    replaysTab: string;
    runRetention: string;
  };
  ai: {
    heading: string;
    disclosureBanner: string;
    zeroTrainingBadge: string;
    promptPlaceholder: string;
    send: string;
    stop: string;
    regenerate: string;
    deleteThread: string;
    approveTool: string;
    rejectTool: string;
  };
  rtc: {
    heading: string;
    createRoom: string;
    joinRoom: string;
    leaveRoom: string;
    muteAudio: string;
    unmuteAudio: string;
    screenShare: string;
    blurBackground: string;
    iceRestart: string;
    recordingConsent: string;
    startRecording: string;
    stopRecording: string;
    activeRecordingBanner: string;
  };
  extensions: {
    heading: string;
    tagLocation: string;
    nearbySearch: string;
    exportIcs: string;
    generateQr: string;
    dictateVoice: string;
    checkUpdate: string;
  };
}

export const enMessages: TranslationCatalog = {
  common: {
    brand: 'Linzer Hub',
    tagline: 'Multi-Tenant Collaborative Workspace & Ops Hub',
    stageBadge: 'Stage 8 — Native OS Polish & Store Readiness (v1.2.0)',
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
  workspace: {
    heading: 'Workspaces & Items',
    createWorkspace: 'New Workspace',
    inviteMember: 'Invite Member',
    searchPlaceholder: 'Search items (full-text)...',
    emptyState: 'No matching items yet. Start from a template or create a new item.',
    offlineBadge: 'Offline Queue',
    wsConnected: 'Live Sync Active',
  },
  editor: {
    newItem: 'Create Item',
    saveDraft: 'Draft Autosaved',
    publish: 'Save Changes',
    conflictBanner: 'Concurrent edit conflict (412 ETag). Reload latest or force overwrite.',
    exportPdf: 'Export PDF',
    commentsHeading: 'Discussion & Activity',
  },
  trash: {
    heading: 'Recycle Bin',
    restore: 'Restore',
    emptyTrash: 'Empty Trash',
    undoDelete: 'Undo Move to Trash',
  },
  media: {
    uploadLabel: 'Attach Media (EXIF Strip + AV Scan)',
    quarantined: 'Quarantined',
    available: 'Clean / Available',
    infected: 'Blocked (Malware Detected)',
  },
  admin: {
    heading: 'System Admin Console',
    usersTab: 'Users & Workspaces',
    auditTab: 'Audit Logs',
    verifyChain: 'Verify Hash Chain',
  },
  palette: {
    title: 'Command Palette (Ctrl/Cmd+K)',
    shortcutsHint: 'Keyboard Shortcuts (?)',
  },
  onboarding: {
    heading: 'Getting Started Checklist',
    starterTemplates: 'Starter Templates',
    dismissCoachMark: 'Got it',
  },
  changelog: {
    heading: "What's New in Linzer Hub",
  },
  regional: {
    heading: 'Regional & Timezone Preferences',
    savePrefs: 'Save Preferences',
  },
  compliance: {
    cookieTitle: 'Your Privacy & Cookie Choices',
    rejectNonEssential: 'Reject Non-Essential',
    acceptAll: 'Accept All',
    legalGateTitle: 'Updated Legal Terms Require Acceptance',
    acceptUpdatedPolicies: 'Accept Updated Policies',
    privacyLink: 'Privacy Policy',
    termsLink: 'Terms of Service',
    imprintLink: 'Legal Imprint',
    licensesLink: 'OSS Licenses & SBOM',
    helpLink: 'Help & FAQ',
    statusLink: 'System Status',
  },
  notifications: {
    heading: 'Notification Center & Quiet Hours',
    markAllRead: 'Mark All Read',
    empty: 'No notifications yet.',
    enablePush: 'Enable Web Push Alerts',
    savePreferences: 'Save Channel & DND Rules',
  },
  billing: {
    heading: 'Plans, Quotas & Monetization',
    currentPlan: 'Current Plan',
    upgradeToPro: 'Complete Checkout',
    restorePurchases: 'Restore Purchases',
    manageSubscription: 'Manage Subscription',
    promoPlaceholder: 'Promo code (e.g. LAUNCH20)',
    applyPromo: 'Preview Pricing',
    quotasHeading: 'Workspace Usage Quotas',
    warning80: 'Approaching limit (>= 80%). Upgrade soon to avoid write interruptions.',
    exceeded100: 'Quota exceeded (100%). Upgrade plan to unlock more capacity.',
    graceBanner: 'Renewal payment failed — grace period active. Update your payment method.',
    holdBanner: 'Account on hold due to unpaid renewal. Recover payment to restore Pro access.',
    revokedBanner: 'Paid access revoked (refund/dispute/Family Sharing). Workspace downgraded to Free.',
    adSlotLabel: 'Sponsored Test Slot (320x100 Reserved)',
    adFreeActive: 'Ad-free experience unlocked via active paid entitlement.',
  },
  ops: {
    forceUpdateTitle: 'Client Update Required (HTTP 426)',
    flagsTab: 'Feature Flags & Rollouts',
    replaysTab: 'PII-Masked Session Replays',
    runRetention: 'Run Data Retention Purge',
  },
  ai: {
    heading: 'AI Assistant & Tenant RAG',
    disclosureBanner:
      'EU AI Act Art. 50: You are interacting with an AI system. Verify citations against workspace records.',
    zeroTrainingBadge: 'Local Inference · Zero Retention · Zero Third-Party Training',
    promptPlaceholder: 'Ask grounded questions across your workspace documents...',
    send: 'Ask AI',
    stop: 'Stop',
    regenerate: 'Regenerate',
    deleteThread: 'Delete Thread',
    approveTool: 'Approve Action',
    rejectTool: 'Reject',
  },
  rtc: {
    heading: 'WebRTC Real-Time Rooms',
    createRoom: 'Create Room',
    joinRoom: 'Join Call',
    leaveRoom: 'Leave Call',
    muteAudio: 'Mute Mic',
    unmuteAudio: 'Unmute Mic',
    screenShare: 'Share Screen',
    blurBackground: 'Background Blur',
    iceRestart: 'Restart ICE',
    recordingConsent: 'I consent to call recording & AI transcription',
    startRecording: 'Start Recording',
    stopRecording: 'Stop Recording',
    activeRecordingBanner: 'Recording Active: All participants are notified of active recording/transcription.',
  },
  extensions: {
    heading: 'Native Extensions, Geo, Calendar, QR & Voice (Stage 8)',
    tagLocation: 'Tag Coordinates (PostGIS)',
    nearbySearch: 'Search Nearby Items',
    exportIcs: 'Export .ics (RRULE)',
    generateQr: 'Generate Invite QR',
    dictateVoice: 'Dictate Voice Note',
    checkUpdate: 'Check Desktop Update',
  },
};

export const heMessages: TranslationCatalog = {
  common: {
    brand: 'לינזר האב',
    tagline: 'מרחב עבודה שיתופי מרובה-דיירים ותפעול',
    stageBadge: 'שלב 8 — ליטוש מערכת הפעלה ומוכנות לחנויות (v1.2.0)',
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
  workspace: {
    heading: 'מרחבי עבודה ופריטים',
    createWorkspace: 'מרחב עבודה חדש',
    inviteMember: 'הזמן חבר',
    searchPlaceholder: 'חיפוש מלא בפריטים...',
    emptyState: 'אין פריטים תואמים עדיין. התחל מתבנית או צור פריט חדש.',
    offlineBadge: 'תור לא מקוון',
    wsConnected: 'סנכרון חי פעיל',
  },
  editor: {
    newItem: 'צור פריט',
    saveDraft: 'טיוטה נשמרה אוטומטית',
    publish: 'שמור שינויים',
    conflictBanner: 'התנגשות עריכה מקבילה (412 ETag). טען מחדש או דרוס בכפייה.',
    exportPdf: 'ייצא ל-PDF',
    commentsHeading: 'תגובות ופעילות',
  },
  trash: {
    heading: 'סל מיחזור',
    restore: 'שחזר',
    emptyTrash: 'רוקן אשפה',
    undoDelete: 'בטל מחיקה',
  },
  media: {
    uploadLabel: 'צירוף מדיה (ניקוי EXIF + סריקה)',
    quarantined: 'בהסגר לסריקה',
    available: 'נקי / זמין',
    infected: 'נחסם (זוהתה נוזקה)',
  },
  admin: {
    heading: 'מסוף ניהול מערכת',
    usersTab: 'משתמשים ומרחבים',
    auditTab: 'יומני ביקורת',
    verifyChain: 'אמת שרשרת גיבוב',
  },
  palette: {
    title: 'פלטת פקודות (Ctrl/Cmd+K)',
    shortcutsHint: 'קיצורי מקלדת (?)',
  },
  onboarding: {
    heading: 'רשימת התחלה מהירה',
    starterTemplates: 'תבניות התחלה',
    dismissCoachMark: 'הבנתי',
  },
  changelog: {
    heading: 'מה חדש ב-Linzer Hub',
  },
  regional: {
    heading: 'העדפות אזוריות וזמן',
    savePrefs: 'שמור העדפות',
  },
  compliance: {
    cookieTitle: 'בחירות פרטיות ועוגיות',
    rejectNonEssential: 'דחה לא-חיוניים',
    acceptAll: 'אשר הכל',
    legalGateTitle: 'עדכון מדיניות משפטי דורש אישור',
    acceptUpdatedPolicies: 'אשר מדיניות מעודכנת',
    privacyLink: 'מדיניות פרטיות',
    termsLink: 'תנאי שימוש',
    imprintLink: 'הודעה משפטית',
    licensesLink: 'רישיונות קוד פתוח',
    helpLink: 'מרכז עזרה ושאלות נפוצות',
    statusLink: 'סטטוס מערכת',
  },
  notifications: {
    heading: 'מרכז התראות ושעות שקט',
    markAllRead: 'סמן הכל כנקרא',
    empty: 'אין התראות חדשות.',
    enablePush: 'הפעל התראות דחיפה',
    savePreferences: 'שמור העדפות וערוצים',
  },
  billing: {
    heading: 'תוכניות, מכסות ומונטיזציה',
    currentPlan: 'תוכנית נוכחית',
    upgradeToPro: 'בצע שדרוג ותשלום',
    restorePurchases: 'שחזר רכישות',
    manageSubscription: 'נהל מנוי',
    promoPlaceholder: 'קוד קופון (למשל LAUNCH20)',
    applyPromo: 'תצוגה מקדימה ומע"מ',
    quotasHeading: 'מכסות שימוש בסביבת העבודה',
    warning80: 'התקרבות למגבלה (>= 80%). מומלץ לשדרג כדי למנוע חסימות.',
    exceeded100: 'המכסה נוצלה במלואה (100%). שדרג תוכנית להמשך כתיבה.',
    graceBanner: 'חידוש התשלום נכשל — תקופת חסד פעילה. עדכן אמצעי תשלום.',
    holdBanner: 'החשבון בהשהיה עקב אי-תשלום. הסדר תשלום להשבת גישת Pro.',
    revokedBanner: 'הגישה בתשלום בוטלה (החזר/הכחשה/שיתוף משפחתי). המנוי הוחזר ל-Free.',
    adSlotLabel: 'מודעת בדיקה (320x100 שמורה)',
    adFreeActive: 'חוויית שימוש ללא פרסומות פעילה למנויי Pro.',
  },
  ops: {
    forceUpdateTitle: 'נדרש עדכון אפליקציה (HTTP 426)',
    flagsTab: 'דגלי תכונה והשקה מדורגת',
    replaysTab: 'הקלטות סשן מסוננות PII',
    runRetention: 'הפעל ניקוי שמירת נתונים',
  },
  ai: {
    heading: 'עוזר AI ו-RAG מבודד-דיירים',
    disclosureBanner:
      'גילוי נאות (EU AI Act סעיף 50): הינך משוחח עם מערכת בינה מלאכותית. יש לאמת ציטוטים מול מסמכי המרחב.',
    zeroTrainingBadge: 'הרצה מקומית · אפס שמירה חיצונית · אפס אימון מודלים',
    promptPlaceholder: 'שאל שאלה מבוססת מסמכים במרחב העבודה...',
    send: 'שלח ל-AI',
    stop: 'עצור',
    regenerate: 'צור מחדש',
    deleteThread: 'מחק שיחה',
    approveTool: 'אשר פעולה',
    rejectTool: 'דחה',
  },
  rtc: {
    heading: 'חדרי WebRTC בזמן אמת',
    createRoom: 'צור חדר',
    joinRoom: 'הצטרף לשיחה',
    leaveRoom: 'עזוב שיחה',
    muteAudio: 'השתק מיקרופון',
    unmuteAudio: 'בטל השתקה',
    screenShare: 'שתף מסך',
    blurBackground: 'טשטוש רקע',
    iceRestart: 'אתחול ICE',
    recordingConsent: 'אני מאשר הקלטת שיחה ותמלול AI',
    startRecording: 'התחל הקלטה',
    stopRecording: 'עצור הקלטה',
    activeRecordingBanner: 'הקלטה פעילה: כל המשתתפים מיודעים על הקלטה או תמלול פעילים.',
  },
  extensions: {
    heading: 'תוספים מתקדמים: מיקום PostGIS, יומן ICS, QR וקול',
    tagLocation: 'שייך מיקום (PostGIS)',
    nearbySearch: 'חיפוש לפי קרבה',
    exportIcs: 'ייצוא יומן .ics',
    generateQr: 'יצירת קוד QR להזמנה',
    dictateVoice: 'הכתבה קולית',
    checkUpdate: 'בדוק עדכון Desktop',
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
