import { Injectable, Inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

/**
 * SHA-256 of the dev-mode pass-phrase (trimmed, lower case). Only the hash is
 * in the code, so the phrase can't be read from the repo or the bundle.
 * New phrase: printf '%s' 'new phrase in lower case' | sha256sum
 * Keep it the same in the Pohl and the precession module.
 */
const DEV_PHRASE_SHA256 = '76a796208b71779c0331e79e8ac17df979c7d2c5bd10b491c94bd1e16d422088';

const DIALOG_ID = 'dev-phrase-dialog';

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
            this.openPhraseDialog(win);
        });
    }

    private setAndReload(win: Window, enabled: boolean) {
        win.sessionStorage.setItem(this.KEY, enabled ? 'true' : 'false');
        win.location.reload();
    }

    /**
     * A small modal with a password field, so the phrase shows as dots (the
     * browser's prompt() can't hide it). Plain DOM like the badge, to keep this
     * file self-contained. Enter confirms, Esc or a click beside it cancels;
     * a wrong phrase shows a message and clears the field.
     */
    private openPhraseDialog(win: Window) {
        const doc = this.doc;
        if (doc.getElementById(DIALOG_ID)) return;

        const el = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string[], text = '') => {
            const node = doc.createElement(tag);
            node.style.cssText = css.join(';');
            if (text) node.textContent = text;
            return node;
        };
        const font = 'font-family:system-ui,sans-serif';

        const overlay = el('div', [
            'position:fixed', 'inset:0', 'z-index:10000', 'background:rgba(0,0,0,0.45)',
            'display:flex', 'align-items:center', 'justify-content:center',
        ]);
        overlay.id = DIALOG_ID;

        const box = el('div', [
            'background:#fff', 'color:#111', 'padding:20px 22px', 'border-radius:8px',
            'box-shadow:0 8px 30px rgba(0,0,0,0.3)', 'width:min(320px,90vw)', font,
            'text-align:left', 'line-height:1.4', 'letter-spacing:normal', 'hyphens:none',   // not the page's justified text
        ]);
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-labelledby', `${DIALOG_ID}-label`);

        const label = el('label', ['display:block', 'font-weight:600', 'margin-bottom:8px'],
            'Passphrase für den Entwicklermodus');
        label.id = `${DIALOG_ID}-label`;
        label.htmlFor = `${DIALOG_ID}-input`;

        const input = el('input', [
            'box-sizing:border-box', 'width:100%', 'padding:6px 8px', 'font-size:15px',
            'border:1px solid #888', 'border-radius:4px', font,
        ]);
        input.id = `${DIALOG_ID}-input`;
        input.type = 'password';
        input.autocomplete = 'off';
        input.setAttribute('data-lpignore', 'true');   // keep password managers out
        input.setAttribute('data-1p-ignore', '');

        const error = el('p', ['color:#b91c1c', 'font-size:13px', 'margin:6px 0 0', 'min-height:1.4em']);
        error.setAttribute('role', 'alert');

        const buttons = el('div', ['display:flex', 'justify-content:flex-end', 'gap:8px', 'margin-top:12px']);
        const btnCss = ['padding:5px 14px', 'border-radius:4px', 'cursor:pointer', 'font-size:14px', font];
        const cancel = el('button', [...btnCss, 'background:#fff', 'border:1px solid #888', 'color:#111'], 'Abbrechen');
        const ok = el('button', [...btnCss, 'background:#f59e0b', 'border:1px solid #d97706', 'color:#000', 'font-weight:600'], 'OK');
        cancel.type = ok.type = 'button';
        buttons.append(cancel, ok);

        box.append(label, input, error, buttons);
        overlay.append(box);

        const close = () => overlay.remove();
        const submit = () => {
            matchesDevPhrase(input.value).then(matches => {
                if (matches) {
                    this.setAndReload(win, true);
                    return;
                }
                error.textContent = 'Falsche Passphrase.';
                input.value = '';
                input.focus();
            });
        };

        ok.addEventListener('click', submit);
        cancel.addEventListener('click', close);
        overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
        overlay.addEventListener('keydown', e => {
            if (e.key === 'Enter') { e.preventDefault(); submit(); }
            if (e.key === 'Escape') { e.preventDefault(); close(); }
            e.stopPropagation();   // keep the page's own shortcuts out while typing
        });

        doc.body.append(overlay);
        input.focus();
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
