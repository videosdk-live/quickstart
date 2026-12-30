import { Component, EventEmitter, Input, Output } from "@angular/core";

@Component({
  selector: "app-top-bar",
  templateUrl: "./top-bar.component.html",
})
export class TopBarComponent {
  @Input() roomId = "";
  @Output() toggleWebcam = new EventEmitter<void>();
  @Output() toggleMic = new EventEmitter<void>();
  @Output() toggleScreenShare = new EventEmitter<void>();
  @Output() leaveRoom = new EventEmitter<void>();
}
