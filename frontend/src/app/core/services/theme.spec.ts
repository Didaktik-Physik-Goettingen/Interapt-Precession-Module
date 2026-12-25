import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme';

describe('ThemeService', () => {
  const root = document.documentElement;

  const create = () => {
    TestBed.resetTestingModule();
    return TestBed.inject(ThemeService);
  };

  beforeEach(() => {
    localStorage.clear();
    root.removeAttribute('data-design');
    root.removeAttribute('data-theme');
  });

  it('starts in CVC, light, with nothing stored', () => {
    const service = create();
    expect(service.design().id).toBe('cvc');
    expect(service.isDarkMode()).toBe(false);
    expect(root.hasAttribute('data-design')).toBe(false);
  });

  it('takes the stored design and theme, as the portal stores them', () => {
    localStorage.setItem('theme', 'dark');
    const service = create();
    expect(service.isDarkMode()).toBe(true);
    expect(root.getAttribute('data-theme')).toBe('dark');
  });

  it('ignores an unknown design', () => {
    localStorage.setItem('design', 'nonsense');
    expect(create().design().id).toBe('cvc');
  });

  it('shows no dark mode in a design without one, but keeps the wish for CVC', () => {
    localStorage.setItem('theme', 'dark');
    const service = create();

    service.setDesign('classic');
    expect(root.getAttribute('data-design')).toBe('classic');
    expect(root.hasAttribute('data-theme')).toBe(false);
    expect(service.isDarkMode()).toBe(false);
    expect(service.canToggleTheme()).toBe(false);
    expect(service.themeToggleTitle()).toBe('Design Classic hat keinen dunklen Modus');
    expect(localStorage.getItem('design')).toBe('classic');

    service.toggleTheme();                              // greyed out: does nothing
    expect(localStorage.getItem('theme')).toBe('dark');

    service.setDesign('cvc');
    expect(root.hasAttribute('data-design')).toBe(false);
    expect(root.getAttribute('data-theme')).toBe('dark');
  });

  it('shows Uni light or dark, on the same wish as CVC', () => {
    localStorage.setItem('design', 'm');
    const service = create();
    expect(service.design().label).toBe('Uni');
    expect(root.getAttribute('data-design')).toBe('m');
    expect(root.hasAttribute('data-theme')).toBe(false);
    expect(service.canToggleTheme()).toBe(true);

    service.toggleTheme();
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');

    service.setDesign('cvc');
    expect(service.isDarkMode()).toBe(true);
  });

  it('knows Classic and Barbie, light only', () => {
    const service = create();
    for (const id of ['classic', 'barbie']) {
      service.setDesign(id);
      expect(root.getAttribute('data-design')).toBe(id);
      expect(service.canToggleTheme()).toBe(false);
    }
  });

  it('shows Vibe always dark, greyed out, and keeps the light wish for CVC', () => {
    localStorage.setItem('theme', 'light');
    const service = create();

    service.setDesign('vibe');
    expect(root.getAttribute('data-design')).toBe('vibe');
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(service.isDarkMode()).toBe(true);
    expect(service.canToggleTheme()).toBe(false);
    expect(service.themeToggleTitle()).toBe('Design Vibe hat nur einen dunklen Modus');

    service.toggleTheme();                              // greyed out: does nothing
    expect(localStorage.getItem('theme')).toBe('light');
    expect(root.getAttribute('data-theme')).toBe('dark');

    service.setDesign('cvc');
    expect(root.hasAttribute('data-theme')).toBe(false);
    expect(service.themeToggleTitle()).toBeNull();
  });

  it('stores the toggle unprefixed, shared with the portal and the other module', () => {
    const service = create();
    service.toggleTheme();
    expect(localStorage.getItem('theme')).toBe('dark');
    service.toggleTheme();
    expect(localStorage.getItem('theme')).toBe('light');
    expect(root.hasAttribute('data-theme')).toBe(false);
  });
});
