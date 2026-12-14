import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';

import { MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogClose, MatDialogContent } from '@angular/material/dialog';

import { Observable, Subject, combineLatest, of, timer } from 'rxjs';
import {
  map,
  scan,
  switchMap,
  takeWhile,
  tap,
} from 'rxjs/operators';

import { ProcessState } from '../../enums/process-state';
import { Process } from '../../models/process';
import { FsProcessDesktopNotifications } from '../../services/desktop-notifications.service';
import { DesktopNotificationsSettingsComponent } from '../desktop-notifications-settings';
import { LogComponent } from '../log';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { NgClass, AsyncPipe } from '@angular/common';
import { MatProgressSpinner } from '@angular/material/progress-spinner';


@Component({
    templateUrl: './dock.component.html',
    styleUrls: ['./dock.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        MatDialogTitle,
        MatIconButton,
        MatDialogClose,
        MatIcon,
        MatTooltip,
        CdkScrollable,
        MatDialogContent,
        NgClass,
        MatProgressSpinner,
        AsyncPipe,
        DesktopNotificationsSettingsComponent,
    ],
})
export class FsProcessDockComponent implements OnDestroy, OnInit {
  private _dialogData = inject(MAT_DIALOG_DATA);
  private _dialogRef = inject<MatDialogRef<FsProcessDockComponent>>(MatDialogRef);
  private _dialog = inject(MatDialog);

  public desktopNotifications = inject(FsProcessDesktopNotifications);

  public processes$: Observable<Process[]>;
  public failed = 0;
  public uploaded = 0;
  public processing = 0;
  public cancelled = 0;
  public uploading = 0;
  public queued = 0;
  public remainingSeconds: number;
  public closingPercent = 0;
  public timeToClose = 10;
  public ProcessState = ProcessState;
  public wakeLock;
  public readyToClose$: Observable<boolean>;
  public closeIn$ = timer(0, 1000)
    .pipe(
      scan((acc) => --acc, this.timeToClose),
      takeWhile((x) => x > 0),
      tap((x) => {
        if (x <= 1) {
          this._dialogRef.close();
        }
      }),
    );

  private _destroy$ = new Subject<void>();

  public ngOnInit(): void {
    this.processes$ = this._dialogData.activeProcesses$;
    const wakeLockRequest = (navigator as any).wakeLock?.request('screen');

    if(wakeLockRequest) {
      wakeLockRequest
        .then((wakeLock) => {
          this.wakeLock = wakeLock;
        })
        .catch((err) => {
          console.error(err);
        });
    }
    this._listenClose();
  }

  public ngOnDestroy() {
    this._destroy$.next(null);
    this._destroy$.complete();
    this.wakeLock?.release();
  }

  public viewProcess(process: Process): void {
    // Wide, because what lands in the log of a failed process is a stack trace
    this._dialog.open(LogComponent, {
      width: '900px',
      maxWidth: '95vw',
      data: { process },
    });
  }

  private _listenClose(): void {
    this.readyToClose$ = this.processes$
      .pipe(
        map((processes) => {
          return processes.map((process) => process.state$);
        }),
        switchMap((processesState: any[]) => {
          if (processesState.length === 0) {
            return of(true);
          }

          return combineLatest(processesState)
            .pipe(
              tap((states) => {
                const failed = states
                  .some((state) => {
                    return state === ProcessState.Failed;
                  });

                if (failed) {
                  this.timeToClose = 0;
                }
              }),
              map((states) => {
                return states.every((state) => {
                  return state !== ProcessState.Running && state !== ProcessState.Queued;
                });
              }),
            );
        }),
      );
  }

}
