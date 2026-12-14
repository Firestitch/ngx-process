import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';

import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatButton } from '@angular/material/button';
import { MatDialogActions, MatDialogClose, MatDialogContent, MatDialogRef } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

import { FsDialogComponent, FsDialogTitleComponent } from '@firestitch/dialog';
import { FsFormDialogActionsComponent } from '@firestitch/form';

import { filter, take, tap } from 'rxjs/operators';

import { BrowserNames } from '../../consts';
import { Browser } from '../../enums/browser';
import { currentBrowser } from '../../helpers';
import { FsProcessDesktopNotifications } from '../../services/desktop-notifications.service';


/**
 * How to allow desktop notifications the browser blocks for this site, which
 * only the person can undo, in the browser's own settings. It waits for that
 * and closes itself the moment it happens, turning them on. Opened apart from
 * the dock, which may close on its own in the meantime.
 */
@Component({
  templateUrl: './desktop-notifications-dialog.component.html',
  styleUrls: ['./desktop-notifications-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CdkScrollable,
    // Not FsDialogModule: a package build ties itself to every part of it the
    // template could use, and an app on an older @firestitch/dialog has not got them all
    FsDialogComponent,
    FsDialogTitleComponent,
    FsFormDialogActionsComponent,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatIcon,
    MatProgressSpinner,
  ],
})
export class DesktopNotificationsDialogComponent {

  public readonly Browser = Browser;
  public readonly browser = currentBrowser();
  public readonly browserName = BrowserNames[this.browser];
  public readonly host = location.host;

  private _desktopNotifications = inject(FsProcessDesktopNotifications);
  private _dialogRef = inject<MatDialogRef<DesktopNotificationsDialogComponent>>(MatDialogRef);

  constructor() {
    this._closeWhenUnblocked();
  }

  private _closeWhenUnblocked(): void {
    toObservable(this._desktopNotifications.permission)
      .pipe(
        filter((permission) => permission !== 'denied'),
        take(1),
        tap((permission) => {
          // Unblocked but not allowed (Firefox, or a permission reset) has the
          // browser ask again, which takes a click: Turn on, once this is out
          // of the way
          if (permission === 'granted') {
            this._desktopNotifications.allowed();
          }

          this._dialogRef.close();
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }
}
