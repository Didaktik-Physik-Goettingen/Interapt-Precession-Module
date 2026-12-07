import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DevModeService, matchesDevPhrase, sha256Hex } from './dev-mode';

// The real phrase must not appear here: the repo would give it away.

describe('dev-mode pass-phrase', () => {
    it('hashes with SHA-256', async () => {
        expect(await sha256Hex('abc'))
            .toBe('76a796208b71779c0331e79e8ac17df979c7d2c5bd10b491c94bd1e16d422088');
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

    afterEach(() => {
        sessionStorage.removeItem('devMode');
        vi.restoreAllMocks();
    });

    it('asks for the phrase before turning on, and stays off on a wrong one', async () => {
        const prompt = vi.spyOn(window, 'prompt').mockReturnValue('falsch');
        const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
        TestBed.inject(DevModeService);
        shiftAltD();
        await vi.waitFor(() => expect(alert).toHaveBeenCalled());
        expect(prompt).toHaveBeenCalled();
        expect(sessionStorage.getItem('devMode')).not.toBe('true');
    });

    it('does nothing when the prompt is cancelled', () => {
        vi.spyOn(window, 'prompt').mockReturnValue(null);
        const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
        TestBed.inject(DevModeService);
        shiftAltD();
        expect(alert).not.toHaveBeenCalled();
        expect(sessionStorage.getItem('devMode')).not.toBe('true');
    });

    it('is enabled by the sessionStorage flag alone (used by screenshots)', () => {
        sessionStorage.setItem('devMode', 'true');
        expect(TestBed.inject(DevModeService).isEnabled).toBe(true);
    });
});
