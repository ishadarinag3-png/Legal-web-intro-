import { describe, it, expect } from 'vitest';
import { validateNavDestination, checkNavItems } from '../src/lib/nav';

describe('menu destination validation (Phase 1C)', () => {
  it('accepts static routes, content routes and https links', () => {
    for (const href of ['/', '/courses', '/case-law', '/page/home', '/courses/intro', '/lessons/intro-1', '/case-law/abc', '/procedures/x', '/drafting/y', '/search', 'https://example.com/page']) {
      expect(validateNavDestination(href)).toBeNull();
    }
  });
  it('refuses broken and unsafe destinations', () => {
    expect(validateNavDestination('/nowhere')).toMatch(/No such destination/);
    expect(validateNavDestination('javascript:alert(1)')).toBeTruthy();
    expect(validateNavDestination('//evil.example.com')).toBeTruthy();
    expect(validateNavDestination('courses')).toBeTruthy();
    expect(validateNavDestination('')).toBeTruthy();
  });
  it('check-all-links reports one problem per broken item', () => {
    const problems = checkNavItems([{ label: 'Home', href: '/' }, { label: 'Broken', href: '/nowhere' }]);
    expect(problems).toHaveLength(1);
    expect(problems[0].label).toBe('Broken');
  });
});
