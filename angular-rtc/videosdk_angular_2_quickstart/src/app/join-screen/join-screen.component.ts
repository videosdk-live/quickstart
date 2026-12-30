import { Component, EventEmitter, Output } from "@angular/core";

@Component({
  selector: "app-join-screen",
  templateUrl: "./join-screen.component.html",
})
export class JoinScreenComponent {
  roomId = "";
  @Output() createRoom = new EventEmitter<void>();
  @Output() validateRoom = new EventEmitter<string>();
}
