import { Injectable, Inject, PLATFORM_ID, signal, computed } from '@angular/core';
import { isPlatformBrowser, DOCUMENT } from '@angular/common';

/* Designs and light/dark, the same rule and storage keys as the portal's assets/design.js, so a choice made on the
   landing or login page carries over to every module and back. Both keys are unprefixed on purpose (see
   storage-prefix.ts): they are the student's, not the module's.

   <html data-design="m">   the chosen design; none = CVC, so CSS written for CVC needs no selector
   <html data-theme="dark"> dark mode, where the design has one: on the student's wish (dark: true) or always
                            (onlyDark: true, Vibe), so the dark rules written for CVC serve that design too

   'theme' keeps the student's own light/dark wish also while a design without a choice is active: switching back
   to CVC or Uni brings dark back. To add a design: one entry here and in the portal's design.js, one stylesheet
   (styles_design_<id>.css, listed in angular.json), and the id in index.html's script, which sets both attributes
   before the first paint. */
export interface Design {
    id: string;
    label: string;      // short: the select sits in the phone header
    dark: boolean;      // has a dark mode the student can switch
    onlyDark?: boolean; // is always dark (the toggle greyed out, the student's wish kept for CVC)
}

export const DESIGNS: readonly Design[] = [
    { id: 'cvc', label: 'CVC', dark: true },
    { id: 'm',   label: 'Uni', dark: true },       // the id is its working name: students have it stored
    { id: 'classic', label: 'Classic', dark: false },
    { id: 'barbie', label: 'Barbie', dark: false },
    { id: 'vibe', label: 'Vibe', dark: false, onlyDark: true },
];

export const DEFAULT_DESIGN = 'cvc';


@Injectable({
    providedIn: 'root'
})
export class ThemeService {
    private readonly darkWish = signal(false);
    private readonly designId = signal(DEFAULT_DESIGN);
    private isBrowser: boolean;

    readonly designs = DESIGNS;
    readonly design = computed(() => DESIGNS.find(d => d.id === this.designId())!);
    /** dark mode as shown: always in a dark-only design, else the student's wish where the design has one */
    readonly isDarkMode = computed(() => !!this.design().onlyDark || (this.darkWish() && this.design().dark));
    readonly canToggleTheme = computed(() => this.design().dark);
    /** the greyed-out toggle says why */
    readonly themeToggleTitle = computed(() => this.canToggleTheme() ? null
        : 'Design ' + this.design().label + (this.design().onlyDark ? ' hat nur einen dunklen Modus' : ' hat keinen dunklen Modus'));
    readonly themeIconPath = computed(() =>
        this.isDarkMode() ? 'assets/icons/moon.svg' : 'assets/icons/sun.svg'
    );


    constructor(
        @Inject(PLATFORM_ID) platformId: Object,
        @Inject(DOCUMENT) private doc: Document
    ) {
        this.isBrowser = isPlatformBrowser(platformId);

        if (this.isBrowser) {
            this.darkWish.set(this.read('theme') === 'dark');
            const stored = this.read('design');
            if (DESIGNS.some(d => d.id === stored)) this.designId.set(stored!);
            this.apply();

            // another tab (a module or the portal) changed the design or the theme: follow it
            window.addEventListener('storage', event => {
                if (event.key === 'theme') this.darkWish.set(event.newValue === 'dark');
                else if (event.key === 'design' && DESIGNS.some(d => d.id === event.newValue)) this.designId.set(event.newValue!);
                else return;
                this.apply();
            });
        }
    }

    toggleTheme() {
        if (!this.canToggleTheme()) return;
        this.darkWish.set(!this.isDarkMode());
        this.write('theme', this.darkWish() ? 'dark' : 'light');
        this.apply();
    }

    setDesign(id: string) {
        if (!DESIGNS.some(d => d.id === id)) return;
        this.designId.set(id);
        this.write('design', id);
        this.apply();
    }

    private apply() {
        if (!this.isBrowser) return;
        const root = this.doc.documentElement;
        if (this.design().id === DEFAULT_DESIGN) root.removeAttribute('data-design');
        else root.setAttribute('data-design', this.design().id);
        if (this.isDarkMode()) root.setAttribute('data-theme', 'dark');
        else root.removeAttribute('data-theme');
    }

    private read(key: string): string | null {
        try { return localStorage.getItem(key); } catch { return null; }
    }

    private write(key: string, value: string) {
        try { localStorage.setItem(key, value); } catch { /* not remembered */ }
    }
}
