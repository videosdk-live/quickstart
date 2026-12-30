import { VideoSDK, type Participant, type Room } from '@videosdk.live/js-sdk';
import { ChangeDetectorRef, Component, ElementRef, NgZone, ViewChild } from '@angular/core';
import { environment } from 'src/environments/environment';
import { MeetingService } from 'src/meetingservices';
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html', // Single template file
  styleUrls: ['app.component.scss'] // Multiple style files
})


export class AppComponent {
  @ViewChild('participantGridContainer') participantGridContainer: ElementRef;

  title = 'videosdk-Ionic-demo';
  private me = VideoSDK.me;
  private room: Room | null = null;
  private watches: (() => void)[] = [];
  private tiles = new Map<string, () => void>();
  participantName: string = '';
  meetingId: string = '';
  isCreatedMeetingClicked: boolean = false;
  isJoinedMeetingClicked: boolean = false;
  showMeetingIdError: boolean = false;
  showParticipantNameError: boolean = false;
  showJoinScreen: boolean = true;
  showMeetingScreen: boolean = false;
  showTopBar: boolean = false;

  enableWebcamBtn: boolean = false;
  enableMicBtn: boolean = false;
  disableWebcamBtn: boolean = true;
  disableMicBtn: boolean = true;

  constructor(
    private meetingService: MeetingService,
    private zone: NgZone,
    private changeDetector: ChangeDetectorRef
  ) {
    this.participantGridContainer = new ElementRef(null);
  }

  public handleNameValidation() {
    if (this.participantName.length < 3) {
      return false;
    } else {
      return true;
    }
  }

  createMeeting() {
    this.isCreatedMeetingClicked = true;
    this.meetingService.createMeeting().subscribe(
      (roomId) => {
        this.meetingId = roomId;
      },
      (error) => {
        console.error('Failed to create meeting:', error);
      }
    );
  }

  validateMeeting(meetingId: any) {
    this.meetingService.validateMeeting(meetingId).subscribe(
      (isValid) => {
        if (isValid) {
          this.showMeetingIdError = false;
          this.meetingId = meetingId;
          this.startMeeting();
        } else {
          this.showMeetingIdError = true;
        }
      },
      (error) => {
        console.error('Failed to validate meeting:', error);
        // Handle the error
      }
    );
  }
  public changeName(name: any): void {
    this.participantName = name;
  }

  joinMeeting() {
    this.isJoinedMeetingClicked = true;
  }

  async startMeeting() {
    if (!this.handleNameValidation()) {
      this.showParticipantNameError = true;
      return;
    }
    this.showParticipantNameError = false;

    // Each has its own try: if one fails, such as access refused, you still join.
    try {
      await this.me.setCamera(true);
    } catch (error) {
      console.error('Could not turn on the camera:', error);
    }
    try {
      await this.me.setMic(true);
    } catch (error) {
      console.error('Could not turn on the mic:', error);
    }

    try {
      await this.me.setName(this.participantName);
      this.room = await this.me.join(this.meetingId, environment.token, { autoSubscribe: true });
    } catch (error) {
      console.error('Failed to join:', error);
      await this.me.setCamera(false).catch(() => {});
      await this.me.setMic(false).catch(() => {});
      return;
    }

    this.zone.run(() => this.watchRoom(this.room!));
  }

  private watchRoom(room: Room) {
    this.showJoinScreen = false;
    this.showMeetingScreen = true;
    this.showTopBar = true;
    this.enableWebcamBtn = false;
    this.disableWebcamBtn = true;
    this.enableMicBtn = false;
    this.disableMicBtn = true;
    // renders the grid container before the tiles go into it
    this.changeDetector.detectChanges();

    this.watches = [
      this.me.roomLeft.subscribe(() => this.zone.run(() => this.closeRoom())),
      room.participants.subscribe((others) => this.showTiles(others)),
    ];
    this.showTiles(room.participants.value);
  }

  // A tile for each new participant; the tiles of those who left go
  private showTiles(others: readonly Participant[]) {
    const shown = [this.me, ...others];
    for (const [id, stop] of this.tiles) {
      if (shown.some((participant) => participant.id === id)) continue;
      stop();
      this.tiles.delete(id);
    }
    for (const participant of shown) {
      if (!this.tiles.has(participant.id)) {
        this.tiles.set(participant.id, this.addTile(participant));
      }
    }
  }

  // Adds a participant's tile and returns what removes it
  private addTile(participant: Participant): () => void {
    const tile = document.createElement('div');
    tile.id = `participant-grid-item-${participant.id}`;
    tile.className = 'col-4';
    Object.assign(tile.style, {
      backgroundColor: 'lightgrey',
      borderRadius: '10px',
      aspectRatio: '1.23',
      width: '250px',
      marginTop: '8px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden',
    });

    const video = document.createElement('video');
    video.style.cssText = 'width: 100%; height: 100%; position: absolute; object-fit: cover;';

    // the first letter of the name, shown while the camera is off
    const initial = document.createElement('div');
    initial.textContent = participant.name.value.charAt(0).toUpperCase();
    Object.assign(initial.style, {
      backgroundColor: 'black',
      color: 'white',
      padding: '32px',
      borderRadius: '100%',
      fontSize: '20px',
    });

    const displayName = document.createElement('div');
    const name = participant.name.value;
    displayName.textContent = name.length > 15 ? name.substring(0, 15) + '...' : name;
    Object.assign(displayName.style, {
      position: 'absolute',
      bottom: '16px',
      left: '16px',
      color: 'white',
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      borderRadius: '2px',
      fontSize: '12px',
      fontWeight: 'bold',
      padding: '4px',
      zIndex: '1',
    });

    tile.append(video, initial, displayName);
    this.participantGridContainer.nativeElement.appendChild(tile);

    // shows their camera; the SDK plays their audio itself
    participant.attach(video).catch((error) => console.error('Could not show the video:', error));

    const updateVideo = () => {
      const cameraOn = participant.cameras.value.some((camera) => camera.on);
      video.hidden = !cameraOn;
      initial.hidden = cameraOn;
    };
    const stop = participant.cameras.subscribe(updateVideo);
    updateVideo();
    return () => {
      stop();
      tile.remove();
    };
  }

  async enableWebcam() {
    try {
      await this.me.setCamera(true);
      this.enableWebcamBtn = false;
      this.disableWebcamBtn = true;
    } catch (error) {
      console.error('Failed to turn on the camera:', error);
    }
  }

  async muteMic() {
    try {
      await this.me.setMic(false);
      this.enableMicBtn = true;
      this.disableMicBtn = false;
    } catch (error) {
      console.error('Failed to mute the mic:', error);
    }
  }

  async unmuteMic() {
    try {
      await this.me.setMic(true);
      this.enableMicBtn = false;
      this.disableMicBtn = true;
    } catch (error) {
      console.error('Failed to unmute the mic:', error);
    }
  }

  async leaveMeeting() {
    await this.room?.leave();
  }

  async disableWebcam() {
    try {
      await this.me.setCamera(false);
      this.enableWebcamBtn = true;
      this.disableWebcamBtn = false;
    } catch (error) {
      console.error('Failed to turn off the camera:', error);
    }
  }

  private closeRoom() {
    for (const stop of [...this.watches, ...this.tiles.values()]) stop();
    this.tiles.clear();
    this.room = null;
    this.showTopBar = false;
    this.showMeetingScreen = false;
    this.showJoinScreen = true;
  }
}
