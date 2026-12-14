import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatButton } from '@angular/material/button';
import { MatDialogActions, MatDialogClose, MatDialogContent } from '@angular/material/dialog';

import { FsDialogComponent, FsDialogTitleComponent } from '@firestitch/dialog';
import { FsFormDialogActionsComponent } from '@firestitch/form';

import { BrowserAppNames } from '../../consts';
import { OperatingSystem } from '../../enums/operating-system';
import { currentBrowser, currentOperatingSystem } from '../../helpers';
import { FsProcessDesktopNotifications } from '../../services/desktop-notifications.service';


/**
 * Where the computer itself holds desktop notifications back. It does so
 * without telling the browser, so they look on here and never show.
 */
@Component({
  templateUrl: './desktop-notifications-help-dialog.component.html',
  styleUrls: ['./desktop-notifications-help-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CdkScrollable,
    // Not FsDialogModule, for the reason in DesktopNotificationsDialogComponent
    FsDialogComponent,
    FsDialogTitleComponent,
    FsFormDialogActionsComponent,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
  ],
})
export class DesktopNotificationsHelpDialogComponent {

  public readonly OperatingSystem = OperatingSystem;
  public readonly operatingSystem = currentOperatingSystem();
  public readonly browserName = BrowserAppNames[currentBrowser()];
  public readonly desktopNotifications = inject(FsProcessDesktopNotifications);
}
