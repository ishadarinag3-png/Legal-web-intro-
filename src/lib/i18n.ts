// Bilingual architecture: English (en) + Punjabi in Gurmukhi (pa).
// Translations are MANUAL ONLY — no automatic translation anywhere.
// Add a locale's strings here (or per-page titlePa fields in the DB) by hand.
export const LOCALES = ['en', 'pa'] as const;
export type Locale = (typeof LOCALES)[number];
export const dict: Record<Locale, Record<string, string>> = {
  en: { home: 'Home', courses: 'Courses', caseLaw: 'Case Law', procedures: 'Court Procedures', drafting: 'Drafting Library', search: 'Search', admin: 'Admin' },
  pa: { home: 'ਮੁੱਖ ਪੰਨਾ', courses: 'ਕੋਰਸ', caseLaw: 'ਕੇਸ ਕਾਨੂੰਨ', procedures: 'ਅਦਾਲਤੀ ਪ੍ਰਕਿਰਿਆਵਾਂ', drafting: 'ਡਰਾਫ਼ਟਿੰਗ ਲਾਇਬ੍ਰੇਰੀ', search: 'ਖੋਜੋ', admin: 'ਐਡਮਿਨ' },
};
export function t(locale: Locale, key: string) { return dict[locale]?.[key] ?? dict.en[key] ?? key; }
