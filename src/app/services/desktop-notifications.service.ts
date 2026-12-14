import { Injectable, computed, signal } from '@angular/core';

import { Subject } from 'rxjs';


/**
 * The browser's own notifications, for a process that ends: the dock says the
 * same thing, but only to somebody looking at it, and a deploy or an upgrade is
 * long enough to go and do something else while it runs.
 *
 * Never asked for on its own: the settings under the bell in the dock's header
 * turn them on and off. The browser keeps its permission; turning them off
 * here is kept in local storage.
 */
@Injectable({
  providedIn: 'root',
})
export class FsProcessDesktopNotifications {

  private static readonly _offKey = 'fs-process-desktop-notifications-off';

  /**
   * False in a browser with none: an old one, a native app's web view. Over
   * plain http (localhost aside) the browser always refuses them and has no
   * setting that allows them, so that is none as well.
   */
  public readonly supported = typeof window !== 'undefined'
    && 'Notification' in window
    && window.isSecureContext;

  /** The browser's answer: default until asked, then granted or denied (only its settings undo denied). */
  public readonly permission = signal<NotificationPermission>(
    this.supported ? Notification.permission : 'denied',
  );

  /** The browser has been asked and has not answered. It may be showing no more than an icon in its address bar. */
  public readonly asking = signal(false);

  public readonly off = signal(this._readOff());

  public readonly enabled = computed(() => this.permission() === 'granted' && !this.off());

  /** Off only because nobody has turned them on or off yet, here or in the browser. */
  public readonly undecided = computed(() => this.permission() === 'default' && !this.off());

  private _answer$ = new Subject<NotificationPermission>();

  /** What the browser said to enable(), asking the person or not. */
  public readonly answer$ = this._answer$.asObservable();

  constructor() {
    if (this.supported) {
      this._watchPermission();
    }
  }

  /**
   * Called from a click: some browsers (Firefox, Safari) answer a request only
   * from one. They are on once the browser allows them. It asks nothing when
   * they are blocked: only the browser's site settings undo that.
   */
  public enable(): void {
    if (this.permission() === 'granted') {
      this.allowed();

      return;
    }

    this.asking.set(true);
    Notification.requestPermission()
      .then((permission) => this._answered(permission))
      .catch(() => this.asking.set(false));
  }

  public disable(): void {
    this.asking.set(false);
    this._setOff(true);
  }

  /**
   * Turned on, with the browser allowing them: one is shown at once, so the
   * person sees what they look like and that the computer lets them through.
   * Windows' Do Not Disturb, or notifications off for the browser in the
   * system's settings, swallows them without a word.
   */
  public allowed(): void {
    this._setOff(false);
    this._notify(
      'Desktop notifications are on',
      'This is a test. Real ones say which process finished.',
    );
  }

  /**
   * Shown whichever window or tab the person is in, this one included. Clicking
   * it brings the page's window forward.
   */
  public show(title: string, body: string): void {
    if (!this.enabled()) {
      return;
    }

    this._notify(title, body);
  }

  /**
   * Kept up with the browser's site settings, where the person can change it
   * at any time. The browser says so itself where it can; coming back to the
   * page reads it again for one that does not.
   */
  private _watchPermission(): void {
    const refresh = () => {
      if (Notification.permission === 'default') {
        this.permission.set('default');
      } else {
        this._answered(Notification.permission);
      }
    };

    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);

    navigator.permissions?.query({ name: 'notifications' })
      .then((status) => status.addEventListener('change', refresh))
      // Not a permission this browser can be asked about: coming back to the page covers it
      .catch(() => null);
  }

  /** The request and the browser's settings can both bring the same answer: only the first one counts. */
  private _answered(permission: NotificationPermission): void {
    this.permission.set(permission);

    if (!this.asking()) {
      return;
    }

    this.asking.set(false);

    if (permission === 'granted') {
      this.allowed();
    }

    this._answer$.next(permission);
  }

  private _notify(title: string, body: string): void {
    try {
      const notification = new Notification(title, { body, icon: this._faviconUrl() });
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch {
      // Chrome on Android has the API but throws on its constructor, wanting a
      // service worker instead. A notification is a courtesy: none is shown
    }
  }

  private _setOff(off: boolean): void {
    this.off.set(off);

    try {
      if (off) {
        localStorage.setItem(FsProcessDesktopNotifications._offKey, '1');
      } else {
        localStorage.removeItem(FsProcessDesktopNotifications._offKey);
      }
    } catch {
      // Storage refused (a private window's quota): the choice lasts the visit
    }
  }

  private _readOff(): boolean {
    try {
      return localStorage.getItem(FsProcessDesktopNotifications._offKey) === '1';
    } catch {
      return false;
    }
  }

  private _faviconUrl(): string {
    return document.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.href;
  }
}
