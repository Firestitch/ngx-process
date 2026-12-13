import { Injectable, computed, signal } from '@angular/core';


/**
 * The browser's own notifications, for a process that ends while the person
 * is in another window: the dock says the same thing, but only to somebody
 * looking at it, and a deploy or an upgrade is long enough to go and do
 * something else while it runs.
 *
 * Never asked for on its own. The dock offers them (prompt) while a process
 * runs, and FsProcessDesktopNotificationsToggleComponent, kept by the app
 * where it can always be reached, turns them on and off at any time after, a
 * "Not now" included. The browser
 * keeps its permission; turning them off here is kept in local storage, so a
 * person who said no is not offered them again on the next process.
 */
@Injectable({
  providedIn: 'root',
})
export class FsProcessDesktopNotifications {

  private static readonly _offKey = 'fs-process-desktop-notifications-off';

  /** False in a browser with none: an old one, a native app's web view. */
  public readonly supported = typeof window !== 'undefined' && 'Notification' in window;

  /** The browser's answer: default until asked, then granted or denied (only its settings undo denied). */
  public readonly permission = signal<NotificationPermission>(
    this.supported ? Notification.permission : 'denied',
  );

  public readonly off = signal(this._readOff());

  public readonly enabled = computed(() => this.permission() === 'granted' && !this.off());

  /**
   * Turn on was pressed and the browser still has no answer: its prompt was
   * closed, or it showed none (Chrome's quieter prompts leave only an icon in
   * the address bar). The dock says where to answer it.
   */
  public readonly unanswered = signal(false);

  /** Offered in the dock until answered: on, or Not now. */
  public readonly prompt = computed(() => this.supported
    && this.permission() === 'default'
    && !this.off());

  /** Read again as the dock opens: the person may have changed it in the browser's site settings since. */
  public refresh(): void {
    if (this.supported) {
      this.permission.set(Notification.permission);
    }
  }

  /**
   * Called from a click: some browsers (Firefox, Safari) answer a request
   * only from one. Turning them on shows one at once, focus or not, so the
   * person sees what they look like and that the computer lets them through:
   * Windows' Do Not Disturb, or notifications off for the browser in the
   * system's settings, swallows them without a word.
   */
  public enable(): Promise<void> {
    this._setOff(false);

    if (this.permission() !== 'default') {
      this._showConfirmation();

      return Promise.resolve();
    }

    return Notification.requestPermission()
      .then((permission) => {
        this.permission.set(permission);
        this.unanswered.set(permission === 'default');
        this._showConfirmation();
      })
      .catch(() => null);
  }

  public disable(): void {
    this._setOff(true);
  }

  public setEnabled(enabled: boolean): Promise<void> {
    if (enabled) {
      return this.enable();
    }

    this.disable();

    return Promise.resolve();
  }

  public toggle(): Promise<void> {
    return this.setEnabled(!this.enabled());
  }

  /**
   * Shown only while the page's window does not have the focus. One that has
   * it shows the dock, and a notification would only repeat it. Clicking it
   * brings the window forward.
   */
  public show(title: string, body: string): void {
    if (!this.enabled() || document.hasFocus()) {
      return;
    }

    this._notify(title, body);
  }

  private _showConfirmation(): void {
    if (this.enabled()) {
      this._notify(
        'Desktop notifications are on',
        'One shows here when a process finishes while you are in another window.',
      );
    }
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
