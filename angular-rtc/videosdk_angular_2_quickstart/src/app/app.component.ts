import { Component, ElementRef, NgZone, ViewChild } from "@angular/core";
import { VideoSDK, VideoSDKError, type Participant, type Room } from "@videosdk.live/js-sdk";
import { environment } from "../enviroments/enviroment";
import { RoomService } from "./room.service";

@Component({
  selector: "app-root",
  templateUrl: "./app.component.html",
})
export class AppComponent {
  @ViewChild("participantGrid", { static: true }) participantGrid!: ElementRef<HTMLDivElement>;
  @ViewChild("screenShare", { static: true }) screenShare!: ElementRef<HTMLDivElement>;

  private me = VideoSDK.me;
  private room: Room | null = null;
  private watches: (() => void)[] = [];
  private tiles = new Map<string, () => void>();

  roomId = "";
  message = "";
  showRoomScreen = false;

  constructor(private roomService: RoomService, private zone: NgZone) {}

  createRoom() {
    this.roomService.createRoom().subscribe({
      next: (roomId) => this.joinRoom(roomId),
      error: () => (this.message = "Unable to create the room. Check your token."),
    });
  }

  validateRoom(roomId: string) {
    this.roomService.validateRoom(roomId).subscribe({
      next: (isValid) => {
        if (isValid) this.joinRoom(roomId);
      },
      error: () => (this.message = "Invalid room id"),
    });
  }

  async joinRoom(roomId: string) {
    this.message = "Joining the room...";
    // Each has its own try: if one fails, such as access refused, you still join.
    try {
      await this.me.setCamera(true);
    } catch (error) {
      console.error("Could not turn on the camera", error);
    }
    try {
      await this.me.setMic(true);
    } catch (error) {
      console.error("Could not turn on the mic", error);
    }

    try {
      await this.me.setName("Homi J. Bhabha");
      this.room = await this.me.join(roomId, environment.token, { autoSubscribe: true });
    } catch (error) {
      this.message = this.errorText("Could not join", error);
      await this.turnOffMedia();
      return;
    }

    this.roomId = roomId;
    this.message = "";
    this.showRoomScreen = true;
    this.watchRoom(this.room);
  }

  // A failed join has no room to leave, so turn the camera and mic off here
  private async turnOffMedia() {
    try {
      await this.me.setCamera(false);
    } catch (error) {
      console.error("Could not turn off the camera", error);
    }
    try {
      await this.me.setMic(false);
    } catch (error) {
      console.error("Could not turn off the mic", error);
    }
  }

  private errorText(text: string, error: unknown): string {
    console.error(text, error);
    return error instanceof VideoSDKError ? `${text}: ${error.code}` : text;
  }

  private watchRoom(room: Room) {
    this.watches = [
      this.me.roomLeft.subscribe(() => this.zone.run(() => this.closeRoom())),
      room.participants.subscribe((others) => this.showTiles(others)),
    ];
    this.showTiles(room.participants.value);
  }

  // a tile for each new participant; the tiles of those who left go, with their watch
  private showTiles(others: readonly Participant[]) {
    const shown = [this.me, ...others];
    for (const [id, stop] of this.tiles) {
      if (shown.some((participant) => participant.id === id)) continue;
      stop();
      this.tiles.delete(id);
    }
    for (const participant of shown) {
      if (!this.tiles.has(participant.id)) this.tiles.set(participant.id, this.addTile(participant));
    }
  }

  // Adds a participant's tile and returns what removes it
  private addTile(participant: Participant): () => void {
    const tile = document.createElement("div");
    tile.id = `f-${participant.id}`;
    const video = document.createElement("video");
    video.width = 360;
    const name = document.createElement("div");
    name.textContent = `Name : ${participant.name.value}`;
    tile.append(video, name);
    this.participantGrid.nativeElement.append(tile);

    participant.attach(video).catch((error) => console.error("Could not show the video", error));

    const updateVideo = () => {
      video.hidden = !participant.cameras.value.some((camera) => camera.on);
    };
    const stopCamera = participant.cameras.subscribe(updateVideo);
    updateVideo();
    const stopScreen = this.watchScreen(participant);
    return () => {
      stopCamera();
      stopScreen();
      tile.remove();
    };
  }

  // Shows a participant's screen share while it is on
  private watchScreen(participant: Participant): () => void {
    let video: HTMLVideoElement | null = null;
    const update = () => {
      if (participant.screen.value.on && !video) {
        video = document.createElement("video");
        video.width = 360;
        this.screenShare.nativeElement.append(video);
        participant.attach(video, "screen").catch((error) => console.error("Could not show the screen share", error));
      } else if (!participant.screen.value.on && video) {
        video.remove();
        video = null;
      }
    };
    const stop = participant.screen.subscribe(update);
    update();
    return () => {
      stop();
      video?.remove();
    };
  }

  async toggleWebcam() {
    const cameraOn = this.me.cameras.value.some((camera) => camera.on);
    try {
      await this.me.setCamera(!cameraOn);
    } catch (error) {
      this.message = this.errorText("Webcam failed", error);
    }
  }

  async toggleMic() {
    const micOn = this.me.microphones.value.some((microphone) => microphone.on);
    try {
      await this.me.setMic(!micOn);
    } catch (error) {
      this.message = this.errorText("Mic failed", error);
    }
  }

  async toggleScreenShare() {
    try {
      await this.me.setScreen(this.me.screen.value.on ? null : {});
    } catch (error) {
      this.message = this.errorText("Screen share failed", error);
    }
  }

  async leaveRoom() {
    await this.room?.leave();
  }

  private closeRoom() {
    for (const stop of [...this.watches, ...this.tiles.values()]) stop();
    this.tiles.clear();
    this.room = null;
    this.showRoomScreen = false;
  }
}
