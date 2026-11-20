import { describe, it, expect } from 'vitest';
import { t, LOCALES } from '../src/lib/i18n';
import { MODULE_KEYS, TEMPLATES, LESSON_SECTIONS } from '../src/lib/modules';
describe('i18n and registries', () => {
  it('has en + pa locales', () => { expect(LOCALES).toEqual(['en','pa']); expect(t('pa','home')).toBe('ਮੁੱਖ ਪੰਨਾ'); });
  it('has 11 modules, 8 templates, 16 lesson sections', () => { expect(MODULE_KEYS).toHaveLength(11); expect(TEMPLATES).toHaveLength(8); expect(LESSON_SECTIONS).toHaveLength(16); });
});
