import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';

import { MatSlideToggle, MatSlideToggleChange } from '@angular/material/slide-toggle';
import { MatTooltip } from '@angular/material/tooltip';

import { FsProcessDesktopNotifications } from '../../services/desktop-notifications.service';


/**
 * Desktop notifications on or off, for an app to keep where it can always be
 * reached (its side menu): the dock offers them only while a process runs.
 * Blocked in its place while the browser blocks them, saying how to allow
 * them: only the browser's site settings undo a block.
 */
@Component({
  selector: 'fs-process-desktop-notifications-toggle',
  templateUrl: './desktop-notifications-toggle.component.html',
  // At the far end of the row it shares with a label, clear of it. In an
  // fs-sidenav row it also takes the column kept at the row's end for an
  // arrow, which a row with a toggle never has, so it ends where the row does
  styles: [
    ':host { display: flex; margin-left: auto; padding-left: 24px; }',
    ':host-context(.item-content-container) { margin-right: -20px; }',
    '.blocked { opacity: .7; white-space: nowrap; }',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    MatSlideToggle,
    MatTooltip,
  ],
})
export class FsProcessDesktopNotificationsToggleComponent implements OnInit {

  public desktopNotifications = inject(FsProcessDesktopNotifications);

  public ngOnInit(): void {
    this.desktopNotifications.refresh();
  }

  /**
   * The browser may refuse what the toggle was moved to, which leaves the
   * value it is bound to unchanged: put the toggle back to what is true.
   */
  public change(event: MatSlideToggleChange): void {
    this.desktopNotifications.setEnabled(event.checked)
      .then(() => event.source.checked = this.desktopNotifications.enabled());
  }
}
