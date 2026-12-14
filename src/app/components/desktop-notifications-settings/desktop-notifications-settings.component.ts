import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';

import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';

import { merge } from 'rxjs';
import { filter, tap } from 'rxjs/operators';

import { BrowserNames } from '../../consts';
import { currentBrowser } from '../../helpers';
import { FsProcessDesktopNotifications } from '../../services/desktop-notifications.service';
import { DesktopNotificationsDialogComponent } from '../desktop-notifications-dialog';
import { DesktopNotificationsHelpDialogComponent } from '../desktop-notifications-help-dialog';


/**
 * Desktop notifications on or off, sliding open under the dock's header from
 * its bell. Open on its own until the person has decided, and closed by
 * whatever decides it.
 */
@Component({
  selector: 'fs-process-desktop-notifications-settings',
  templateUrl: './desktop-notifications-settings.component.html',
  styleUrls: ['./desktop-notifications-settings.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    MatButton,
  ],
})
export class DesktopNotificationsSettingsComponent {

  public readonly browserName = BrowserNames[currentBrowser()];
  public readonly desktopNotifications = inject(FsProcessDesktopNotifications);
  public readonly open = signal(this.desktopNotifications.undecided());

  private _dialog = inject(MatDialog);

  constructor() {
    merge(
      toObservable(this.desktopNotifications.enabled),
      toObservable(this.desktopNotifications.undecided),
    )
      .pipe(
        tap(() => this.open.set(this.desktopNotifications.undecided())),
        takeUntilDestroyed(),
      )
      .subscribe();

    // Blocked, by the person or by the browser without asking them: the steps,
    // or Turn on would look like it did nothing
    this.desktopNotifications.answer$
      .pipe(
        filter((permission) => permission === 'denied'),
        tap(() => this._openSteps()),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  public toggle(): void {
    this.open.update((open) => !open);
  }

  /** Only the browser's own settings undo a block, so that gets the steps instead of a request. */
  public turnOn(): void {
    if (this.desktopNotifications.permission() === 'denied') {
      this._openSteps();
    } else {
      this.desktopNotifications.enable();
    }
  }

  public openHelp(): void {
    this._dialog.open(DesktopNotificationsHelpDialogComponent, { width: '450px' });
  }

  private _openSteps(): void {
    this._dialog.open(DesktopNotificationsDialogComponent, { width: '450px' });
  }
}
