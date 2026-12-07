import { Injectable, Inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

/**
 * SHA-256 of the dev-mode pass-phrase (trimmed, lower case). Only the hash is
 * in the code, so the phrase can't be read from the repo or the bundle.
 * New phrase: printf '%s' 'new phrase in lower case' | sha256sum
 * Keep it the same in the Pohl and the precession module.
 */
const DEV_PHRASE_SHA256 = '76a796208b71779c0331e79e8ac17df979c7d2c5bd10b491c94bd1e16d422088';

export async function sha256Hex(text: string): Promise<string> {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

export async function matchesDevPhrase(input: string): Promise<boolean> {
    // crypto.subtle exists only in secure contexts (HTTPS, localhost)
    if (!globalThis.crypto?.subtle) return false;
    return (await sha256Hex(input.trim().toLowerCase())) === DEV_PHRASE_SHA256;
}

/**
 * Developer mode toggle.
 *
 * Press Shift+Alt+D anywhere in the app to toggle dev mode. Turning it on asks
 * for a pass-phrase, so students don't open it by accident or by a passed-on
 * shortcut; turning it off doesn't. This is a gate, not security: setting
 * sessionStorage.devMode = 'true' by hand still works (screenshots use it).
 * State persists in sessionStorage across SPA navigation.
 * When active, a small badge appears in the bottom-right corner and
 * gated back-navigation buttons become visible.
 */
@Injectable({ providedIn: 'root' })
export class DevModeService {
    private readonly KEY = 'devMode';
    private badge: HTMLElement | null = null;

    isEnabled: boolean;

    constructor(
        @Inject(DOCUMENT) private doc: Document
    ) {
        const win = this.doc.defaultView;
        this.isEnabled = win?.sessionStorage?.getItem(this.KEY) === 'true';

        if (!win) return;

        if (this.isEnabled) this.addBadge();

        win.addEventListener('keydown', (e: KeyboardEvent) => {
            if (!(e.shiftKey && e.altKey && e.key === 'D')) return;
            if (this.isEnabled) {
                this.setAndReload(win, false);
                return;
            }
            const input = win.prompt('Passphrase für den Entwicklermodus:');
            if (input === null) return;
            matchesDevPhrase(input).then(ok => {
                if (ok) this.setAndReload(win, true);
                else win.alert('Falsche Passphrase.');
            });
        });
    }

    private setAndReload(win: Window, enabled: boolean) {
        win.sessionStorage.setItem(this.KEY, enabled ? 'true' : 'false');
        win.location.reload();
    }

    private addBadge() {
        if (this.badge) return;
        this.badge = this.doc.createElement('div');
        this.badge.textContent = '🛠 DEV MODE';
        this.badge.style.cssText = [
            'position:fixed', 'bottom:10px', 'right:10px', 'z-index:9999',
            'background:#f59e0b', 'color:#000', 'font-size:11px', 'font-weight:700',
            'padding:3px 10px', 'border-radius:4px', 'pointer-events:none',
            'font-family:monospace', 'letter-spacing:0.05em', 'opacity:0.85'
        ].join(';');
        this.doc.body.appendChild(this.badge);
    }
}
