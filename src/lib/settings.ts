// Website settings — Stage 2 (v1.5.0). Pure functions; no database access.
import { isSafeUrl } from '@/lib/urls';
// The public site reads the SiteSetting row from the database on every
// request (see src/app/layout.tsx and src/app/page.tsx), so a settings
// change saved in the dashboard is visible on the public site after a
// refresh — it is never client-only state.
export type SiteSettingsInput = {
  siteName?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  theme?: string | null;
  primaryColor?: string | null;
  accentColor?: string | null;
  homepageTitle?: string | null;
  homepageText?: string | null;
};

export type ResolvedSettings = {
  siteName: string;
  description: string;
  logoUrl: string | null;
  theme: string;
  primaryColor: string;
  accentColor: string;
  homepageTitle: string;
  homepageText: string;
};

export const DEFAULT_SITE_NAME = 'Legal Practice Academy';
export const DEFAULT_PRIMARY_COLOR = '#1e3a5f';
export const DEFAULT_ACCENT_COLOR = '#b45309';

/** A valid #RGB or #RRGGBB hex colour. Anything else is rejected by the settings endpoint. */
export function isValidHexColor(value: string | null | undefined): boolean {
  return typeof value === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
}

/** Resolve a (possibly null / partial) SiteSetting row into the values the public site uses. */
export function resolveSettings(s: SiteSettingsInput | null | undefined): ResolvedSettings {
  return {
    siteName: s?.siteName?.trim() ? s.siteName.trim() : DEFAULT_SITE_NAME,
    description: s?.description ?? '',
    logoUrl: isSafeUrl(s?.logoUrl) ? (s!.logoUrl as string).trim() : null,
    theme: s?.theme ?? 'light',
    primaryColor: isValidHexColor(s?.primaryColor) ? (s!.primaryColor as string).trim() : DEFAULT_PRIMARY_COLOR,
    accentColor: isValidHexColor(s?.accentColor) ? (s!.accentColor as string).trim() : DEFAULT_ACCENT_COLOR,
    homepageTitle: s?.homepageTitle?.trim() ?? '',
    homepageText: s?.homepageText?.trim() ?? '',
  };
}

/** Inline CSS variables applied to the public site from the saved settings. */
export function settingsCssVars(s: ResolvedSettings): Record<string, string> {
  return { '--lpa-primary': s.primaryColor, '--lpa-accent': s.accentColor };
}
