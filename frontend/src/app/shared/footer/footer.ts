import { Component, OnInit, Inject, PLATFORM_ID, HostListener, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { BUILD_TIMESTAMP } from '../../../build-info';

/** Where students send remarks and bugs; to be replaced by a dedicated mailbox. */
export const FEEDBACK_MAIL = 'carlo.voncarnap@uni-goettingen.de';
const MODULE_TITLE = 'Kreiselpräzession';



@Component({
    selector: 'app-footer',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './footer.html',
    styleUrl: './footer.css'
})
export class Footer implements OnInit {
    isAtBottom = false;
    readonly feedbackMail = FEEDBACK_MAIL;

    // the page shown, kept on every navigation so the mail link follows it
    private readonly pageUrl = signal('/');

    /**
     * mailto: with module, page and build filled in, so a report says where it
     * happened; the student's text goes above the line.
     */
    readonly feedbackHref = computed(() => {
        const subject = `Lernmodul ${MODULE_TITLE}: Rückmeldung`;
        const body = `\r\n\r\n---\r\nSeite: ${this.pageUrl()}\r\nBuild: ${BUILD_TIMESTAMP}`;
        return `mailto:${FEEDBACK_MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });

	
    constructor(
        @Inject(PLATFORM_ID) private platformId: Object,
        router: Router
    ) {
        this.pageUrl.set(router.url);
        router.events
            .pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed())
            .subscribe(e => this.pageUrl.set((e as NavigationEnd).urlAfterRedirects));
    }


    ngOnInit() {
        if (isPlatformBrowser(this.platformId)) {
            this.checkIfAtBottom();
        }
    }


    @HostListener('window:scroll', [])
    onWindowScroll() {
        this.checkIfAtBottom();
    }


    @HostListener('window:resize', [])
    onWindowResize() {
        this.checkIfAtBottom();
    }


    private checkIfAtBottom() {
        if (isPlatformBrowser(this.platformId)) {
            const scrollTop = window.scrollY || document.documentElement.scrollTop;
            const scrollHeight = document.documentElement.scrollHeight;
            const clientHeight = document.documentElement.clientHeight;
            
            // Check if scrolled to bottom (with 5px tolerance)
            this.isAtBottom = (scrollTop + clientHeight) >= (scrollHeight - 5);
        }
    }
}