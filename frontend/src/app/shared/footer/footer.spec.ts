import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { Footer, FEEDBACK_MAIL } from './footer';

@Component({ standalone: true, template: '' })
class Blank {}

describe('Footer', () => {
  let component: Footer;
  let fixture: ComponentFixture<Footer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [provideRouter([{ path: '**', component: Blank }])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Footer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('links the department to its website, in a new tab', () => {
    const link = fixture.nativeElement.querySelector('.footer-department a') as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe('Physik und ihre Didaktik');
    expect(link.getAttribute('href')).toBe('https://www.uni-goettingen.de/de/110922.html');
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');
  });

  it('shows the feedback address and opens a mail to it with the page filled in', async () => {
    await TestBed.inject(Router).navigateByUrl('/learning/some-page?path=test');
    fixture.detectChanges();
    const link = fixture.nativeElement.querySelector('.footer-feedback a') as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe(FEEDBACK_MAIL);
    const href = link.getAttribute('href')!;
    expect(href.startsWith(`mailto:${FEEDBACK_MAIL}?subject=`)).toBe(true);
    const params = new URLSearchParams(href.split('?')[1]);
    expect(params.get('subject')).toMatch(/^Lernmodul .+: Rückmeldung$/);
    expect(params.get('body')).toContain('Seite: /learning/some-page?path=test');
    expect(params.get('body')).toContain('Build: ');
  });
});
