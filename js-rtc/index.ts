import {
  MediaState,
  VideoSDK,
  VideoSDKError,
  type Participant,
  type Room,
} from "@videosdk.live/js-sdk";
import { createRoom } from "./apiservice";
import { TOKEN } from "./config";

// getting Elements from Dom
const joinScreen = document.getElementById("join-screen") as HTMLDivElement;
const gridScreen = document.getElementById("grid-screen") as HTMLDivElement;
const createButton = document.getElementById("createRoomBtn") as HTMLButtonElement;
const joinButton = document.getElementById("joinBtn") as HTMLButtonElement;
const roomIdInput = document.getElementById("roomIdTxt") as HTMLInputElement;
const roomIdHeading = document.getElementById("roomIdHeading") as HTMLHeadingElement;
const leaveButton = document.getElementById("leaveBtn") as HTMLButtonElement;
const toggleMicButton = document.getElementById("toggleMicBtn") as HTMLButtonElement;
const toggleWebCamButton = document.getElementById("toggleWebCamBtn") as HTMLButtonElement;
const videoContainer = document.getElementById("videoContainer") as HTMLDivElement;
const textDiv = document.getElementById("textDiv") as HTMLDivElement;

// you, from page load and across every room
const me = VideoSDK.me;
let room: Room | null = null;
// watches on you outlive the room, so they are stopped when the room closes
let myWatches: (() => void)[] = [];
// each tile's camera watch, by participant id
const tiles = new Map<string, () => void>();

// SDK calls reject with a VideoSDKError, whose code says what went wrong
function errorText(text: string, error: unknown): string {
  return error instanceof VideoSDKError ? `${text}: ${error.code}` : text;
}

function showJoinScreen(): void {
  joinScreen.style.display = "block";
  gridScreen.style.display = "none";
}

function setControlsEnabled(enabled: boolean): void {
  for (const button of [leaveButton, toggleMicButton, toggleWebCamButton]) {
    button.disabled = !enabled;
  }
}

// Join Room Button Event Listener
joinButton.addEventListener("click", async () => {
  joinScreen.style.display = "none";
  textDiv.textContent = "Joining the room...";
  await joinRoom(roomIdInput.value);
});

// Create Room Button Event Listener
createButton.addEventListener("click", async () => {
  joinScreen.style.display = "none";
  textDiv.textContent = "Please wait, we are joining the room";

  try {
    const roomId = await createRoom(TOKEN);
    await joinRoom(roomId);
  } catch {
    textDiv.textContent = "Unable to create the room. Check your token and try again.";
    showJoinScreen();
  }
});

async function joinRoom(roomId: string): Promise<void> {
  // Step 2: Turn on the camera and mic
  // Before the join, so they go out with it; the browser asks for access the first time.
  // Each has its own try: if one fails, such as access refused, you still join.
  const mediaErrors: string[] = [];
  try {
    await me.setCamera(true);
  } catch (error) {
    mediaErrors.push(errorText("Could not turn on the camera", error));
  }
  try {
    await me.setMic(true);
  } catch (error) {
    mediaErrors.push(errorText("Could not turn on the mic", error));
  }

  // Step 3: Join the room
  // autoSubscribe receives everyone's audio and video
  try {
    await me.setName("Thomas Edison");
    room = await me.join(roomId, TOKEN, { autoSubscribe: true });
  } catch (error) {
    await turnOffMedia();
    textDiv.textContent = errorText("Could not join", error);
    showJoinScreen();
    return;
  }

  textDiv.textContent = mediaErrors.join(" ");
  roomIdHeading.textContent = `Room Id: ${roomId}`;
  gridScreen.style.display = "block";
  setControlsEnabled(true);

  // Your leave, a host removing you, or the room ending: close the room once you are out
  myWatches = [me.roomLeft.subscribe(() => closeRoom())];

  // Step 4: Show the participants
  // You first, then room.participants: everyone else, the whole list again on each join or leave
  showTiles(room.participants.value);
  myWatches.push(room.participants.subscribe(showTiles));
}

// a tile for each new participant; the tiles of those who left go, with their watch
function showTiles(others: readonly Participant[]): void {
  const shown = [me, ...others];
  for (const [id, stop] of tiles) {
    if (shown.some((participant) => participant.id === id)) continue;
    stop();
    tiles.delete(id);
    document.getElementById(`f-${id}`)?.remove();
  }
  for (const participant of shown) {
    if (!tiles.has(participant.id)) tiles.set(participant.id, addTile(participant));
  }
}

// creating a tile: the participant's camera, with their name below
function addTile(participant: Participant): () => void {
  const tile = document.createElement("div");
  tile.id = `f-${participant.id}`;
  const video = document.createElement("video");
  video.width = 300;
  const name = document.createElement("div");
  name.textContent = `Name : ${participant.name.value}`;
  tile.append(video, name);
  videoContainer.append(tile);

  // shows their camera now and whenever it turns on again; the SDK plays their audio itself
  participant.attach(video);

  // hide the video only while the camera is off or muted; paused or frozen keep it showing, as
  // hiding their video stops it
  const updateVideo = (camera: MediaState) => {
    video.hidden = camera === MediaState.OFF || camera === MediaState.MUTED;
  };
  updateVideo(participant.camera.value);
  return participant.camera.subscribe(updateVideo);
}

// Step 5: Toggle the mic and camera
// Only live counts as on, so a muted or frozen mic or camera turns back on
toggleMicButton.addEventListener("click", async () => {
  const micOn = me.mic.value === MediaState.LIVE;
  try {
    await me.setMic(!micOn);
  } catch (error) {
    textDiv.textContent = errorText("Mic failed", error);
  }
});

toggleWebCamButton.addEventListener("click", async () => {
  const cameraOn = me.camera.value === MediaState.LIVE;
  try {
    await me.setCamera(!cameraOn);
  } catch (error) {
    textDiv.textContent = errorText("Webcam failed", error);
  }
});

// Step 6: Leave the room
// leave() also turns off the camera, mic and everything else the call opened; me.roomLeft then
// closes the room
leaveButton.addEventListener("click", async () => {
  setControlsEnabled(false);
  await room?.leave();
});

function closeRoom(): void {
  setControlsEnabled(false);
  for (const stop of [...myWatches, ...tiles.values()]) stop();
  tiles.clear();
  textDiv.textContent = "";
  videoContainer.replaceChildren();
  showJoinScreen();
}

// A failed join has no room to leave, so turn off what Step 2 turned on;
// each has its own try so a camera failure cannot keep the mic on
async function turnOffMedia(): Promise<void> {
  try {
    await me.setCamera(false);
  } catch (error) {
    textDiv.textContent = errorText("Could not turn off the camera", error);
  }
  try {
    await me.setMic(false);
  } catch (error) {
    textDiv.textContent = errorText("Could not turn off the mic", error);
  }
}
