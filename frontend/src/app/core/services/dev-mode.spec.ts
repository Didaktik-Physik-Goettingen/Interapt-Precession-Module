import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DevModeService, matchesDevPhrase, sha256Hex } from './dev-mode';

// The real phrase must not appear here: the repo would give it away.

describe('dev-mode pass-phrase', () => {
    it('hashes with SHA-256', async () => {
        expect(await sha256Hex('abc'))
            .toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    });

    it('rejects a wrong or empty phrase', async () => {
        expect(await matchesDevPhrase('falsch')).toBe(false);
        expect(await matchesDevPhrase('')).toBe(false);
    });
});

describe('DevModeService', () => {
    const shiftAltD = () =>
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', shiftKey: true, altKey: true }));

    // Other specs leave services' keydown listeners on the shared window, which may
    // write 'false' on our key press: check that dev mode isn't on, not that the key is unset.
    beforeEach(() => sessionStorage.removeItem('devMode'));

    const dialog = () => document.getElementById('dev-phrase-dialog');
    const input = () => dialog()!.querySelector('input')!;
    const button = (text: string) =>
        [...dialog()!.querySelectorAll('button')].find(b => b.textContent === text)!;
    const key = (k: string) =>
        input().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

    afterEach(() => {
        dialog()?.remove();
        sessionStorage.removeItem('devMode');
        vi.restoreAllMocks();
    });

    it('asks for the phrase in a password field, which hides what is typed', () => {
        TestBed.inject(DevModeService);
        shiftAltD();
        expect(dialog()).not.toBeNull();
        expect(input().type).toBe('password');
        expect(document.activeElement).toBe(input());
    });

    it('opens one dialog only, however often the shortcut is pressed', () => {
        TestBed.inject(DevModeService);
        shiftAltD();
        shiftAltD();
        expect(document.querySelectorAll('#dev-phrase-dialog').length).toBe(1);
    });

    it('stays off on a wrong phrase, says so and clears the field', async () => {
        TestBed.inject(DevModeService);
        shiftAltD();
        input().value = 'falsch';
        button('OK').click();
        await vi.waitFor(() => expect(dialog()!.textContent).toContain('Falsche Passphrase.'));
        expect(input().value).toBe('');
        expect(sessionStorage.getItem('devMode')).not.toBe('true');
    });

    it('checks the phrase on Enter as well', async () => {
        TestBed.inject(DevModeService);
        shiftAltD();
        input().value = 'falsch';
        key('Enter');
        await vi.waitFor(() => expect(dialog()!.textContent).toContain('Falsche Passphrase.'));
    });

    it('closes on Esc and on Abbrechen without turning on', () => {
        TestBed.inject(DevModeService);
        shiftAltD();
        key('Escape');
        expect(dialog()).toBeNull();
        shiftAltD();
        button('Abbrechen').click();
        expect(dialog()).toBeNull();
        expect(sessionStorage.getItem('devMode')).not.toBe('true');
    });

    it('is enabled by the sessionStorage flag alone (used by screenshots)', () => {
        sessionStorage.setItem('devMode', 'true');
        expect(TestBed.inject(DevModeService).isEnabled).toBe(true);
    });
});
