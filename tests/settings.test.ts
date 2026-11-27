import { describe, it, expect } from 'vitest';
import { isValidHexColor, resolveSettings, settingsCssVars, DEFAULT_SITE_NAME, DEFAULT_PRIMARY_COLOR, DEFAULT_ACCENT_COLOR } from '../src/lib/settings';

describe('Stage 2 website settings', () => {
  it('accepts #RGB and #RRGGBB hex colours and rejects anything else', () => {
    expect(isValidHexColor('#1e3a5f')).toBe(true);
    expect(isValidHexColor('#fff')).toBe(true);
    expect(isValidHexColor('#B45309')).toBe(true);
    expect(isValidHexColor('red')).toBe(false);
    expect(isValidHexColor('#12345')).toBe(false);
    expect(isValidHexColor('#gggggg')).toBe(false);
    expect(isValidHexColor('')).toBe(false);
    expect(isValidHexColor(null)).toBe(false);
    expect(isValidHexColor(undefined)).toBe(false);
  });

  it('resolves saved settings, falling back to defaults for missing or invalid values', () => {
    const s = resolveSettings({ siteName: 'My Academy', primaryColor: '#123456', accentColor: 'not-a-colour', homepageTitle: 'Welcome', homepageText: 'Hello' });
    expect(s.siteName).toBe('My Academy');
    expect(s.primaryColor).toBe('#123456');
    expect(s.accentColor).toBe(DEFAULT_ACCENT_COLOR);
    expect(s.homepageTitle).toBe('Welcome');
    expect(s.homepageText).toBe('Hello');
    const empty = resolveSettings(null);
    expect(empty.siteName).toBe(DEFAULT_SITE_NAME);
    expect(empty.primaryColor).toBe(DEFAULT_PRIMARY_COLOR);
    expect(empty.accentColor).toBe(DEFAULT_ACCENT_COLOR);
    expect(empty.homepageTitle).toBe('');
    expect(empty.homepageText).toBe('');
    expect(empty.logoUrl).toBeNull();
  });

  it('exposes the colours as CSS variables for the public site', () => {
    const vars = settingsCssVars(resolveSettings({ primaryColor: '#111111', accentColor: '#222222' }));
    expect(vars).toEqual({ '--lpa-primary': '#111111', '--lpa-accent': '#222222' });
  });

  it('a homepage change is a plain data value: saving it and re-reading it gives the same text (refresh-safe)', () => {
    // This is the property the dashboard relies on: settings live in the
    // database and are read on every request, so a saved homepage title
    // survives a refresh. The round-trip itself is exercised end to end
    // only with a database (see docs/OWNER_DASHBOARD.md).
    const saved = resolveSettings({ homepageTitle: 'New homepage title', homepageText: 'New intro text' });
    const reRead = resolveSettings(saved);
    expect(reRead.homepageTitle).toBe('New homepage title');
    expect(reRead.homepageText).toBe('New intro text');
  });
});
