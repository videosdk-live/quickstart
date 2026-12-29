import { ServiceState, VideoSDK, VideoSDKError } from "@videosdk.live/js-sdk";
import Hls from "hls.js";
import { createRoom, tokenAllowsPublishing } from "./api.js";
import { AUDIENCE_TOKEN, HOST_TOKEN } from "./config.js";

// getting Elements from Dom
const joinScreen = document.getElementById("join-screen");
const gridScreen = document.getElementById("grid-screen");
const createButton = document.getElementById("createRoomBtn");
const joinHostButton = document.getElementById("joinHostBtn");
const joinAudienceButton = document.getElementById("joinAudienceBtn");
const roomIdInput = document.getElementById("roomIdTxt");
const roomIdHeading = document.getElementById("roomIdHeading");
const hlsStatusHeading = document.getElementById("hlsStatusHeading");
const leaveButton = document.getElementById("leaveBtn");
const toggleMicButton = document.getElementById("toggleMicBtn");
const toggleWebCamButton = document.getElementById("toggleWebCamBtn");
const startHlsButton = document.getElementById("startHlsBtn");
const stopHlsButton = document.getElementById("stopHlsBtn");
const videoContainer = document.getElementById("videoContainer");
const textDiv = document.getElementById("textDiv");

// you, from page load and across every room
const me = VideoSDK.me;
let room = null;
// watches of the current room, stopped when it closes
let watches = [];
// each tile's camera watch, by participant id
const tiles = new Map();
// the audience's HLS player
let player = null;

// only a token with canPublish can join as a host
createButton.disabled = !tokenAllowsPublishing(HOST_TOKEN);
joinHostButton.disabled = !tokenAllowsPublishing(HOST_TOKEN);

// failures with no call to reject, such as a camera that stopped working
VideoSDK.errors.subscribe(({ error }) => logError("VideoSDK error", error));

// SDK calls reject with a VideoSDKError, whose code says what went wrong
function logError(text, error) {
  const message = error instanceof VideoSDKError ? `${text}: ${error.code}` : text;
  console.error(message, error);
  textDiv.textContent = message;
}

function showJoinScreen() {
  joinScreen.style.display = "block";
  gridScreen.style.display = "none";
}

createButton.addEventListener("click", async () => {
  joinScreen.style.display = "none";
  textDiv.textContent = "Creating the room...";
  try {
    await joinRoom(await createRoom(HOST_TOKEN), "host");
  } catch (error) {
    logError("Unable to create the room. Check your token and try again", error);
    showJoinScreen();
  }
});

joinHostButton.addEventListener("click", () => joinRoom(roomIdInput.value, "host"));
joinAudienceButton.addEventListener("click", () => joinRoom(roomIdInput.value, "audience"));

// the role picks the token, and the token's grant decides what you may do
async function joinRoom(roomId, role) {
  if (!roomId) return alert("Please enter Room Id");
  const asHost = role === "host";
  const token = asHost ? HOST_TOKEN : AUDIENCE_TOKEN;
  if (!token) return logError("Please provide the token in config.js");
  joinScreen.style.display = "none";
  textDiv.textContent = "Joining the room...";

  // turned on before the join so they go out with it; if one fails you still join
  let mediaError = "";
  if (asHost) {
    try {
      await me.setCamera(true);
    } catch (error) {
      logError("Could not turn on the camera", error);
      mediaError = textDiv.textContent;
    }
    try {
      await me.setMic(true);
    } catch (error) {
      logError("Could not turn on the mic", error);
      mediaError = textDiv.textContent;
    }
  }

  try {
    await me.setName("Thomas Edison");
    // the audience watches the HLS stream, so it subscribes to nobody;
    // eventsFrom lists only the people who can publish
    room = await me.join(roomId, token, {
      autoSubscribe: asHost,
      eventsFrom: ["who_can_publish"],
    });
  } catch (error) {
    await turnOffMedia();
    logError("Could not join", error);
    showJoinScreen();
    return;
  }

  textDiv.textContent = mediaError;
  roomIdHeading.textContent = `Room Id: ${roomId}`;
  gridScreen.style.display = "block";
  leaveButton.disabled = false;

  // subscribe first: a room's lists and states are filled only while something subscribes
  watches = [
    me.roomLeft.subscribe(() => closeRoom()),
    room.participants.subscribe(showRoom),
    room.grant.subscribe(showRoom),
    room.grant.subscribe(showHls),
    room.hls.subscribe(showHls),
  ];
  showRoom();
  showHls();
  await pinMe();
}

// draws what your grant allows: a host sees the speakers, the audience sees the HLS stream
function showRoom() {
  const grant = room.grant.value;
  toggleMicButton.hidden = !grant.canPublish;
  toggleWebCamButton.hidden = !grant.canPublish;
  startHlsButton.hidden = !grant.canToggleHls;
  stopHlsButton.hidden = !grant.canToggleHls;
  showTiles(grant.canPublish ? [me, ...room.participants.value] : []);
}

// puts you in the live stream's layout, which needs canModerateMedia
async function pinMe() {
  const grant = room?.grant.value;
  if (!grant?.canPublish || !grant.canModerateMedia) return;
  try {
    await me.pin();
  } catch (error) {
    logError("Failed to pin yourself", error);
  }
}

// shows the HLS state, and for the audience plays the stream once it is playable
function showHls() {
  const hls = room.hls.value;
  const state = hls?.type ?? "idle";
  hlsStatusHeading.textContent = `HLS Status: ${state}`;
  startHlsButton.disabled = state !== "idle" && state !== "failed";
  stopHlsButton.disabled = state !== "live";
  if (hls instanceof ServiceState.Failed) logError("HLS failed", hls.error);

  const url = hls instanceof ServiceState.Live && hls.playable ? hls.urls?.playbackUrl : null;
  if (url && !room.grant.value.canPublish) startPlayer(url);
  else stopPlayer();
}

function startPlayer(url) {
  if (player?.url === url) return;
  stopPlayer();
  const video = document.createElement("video");
  video.width = 640;
  video.autoplay = true;
  video.controls = true;
  video.playsInline = true;

  let hls = null;
  if (Hls.isSupported()) {
    hls = new Hls();
    hls.loadSource(url);
    hls.attachMedia(video);
  } else {
    video.src = url;
  }
  player = { url, video, hls };
  videoContainer.append(video);
}

function stopPlayer() {
  player?.hls?.destroy();
  player?.video.remove();
  player = null;
}

// a tile for each new participant; the tiles of those who left go, with their watch
function showTiles(shown) {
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
function addTile(participant) {
  const tile = document.createElement("div");
  tile.id = `f-${participant.id}`;
  const video = document.createElement("video");
  video.width = 300;
  const name = document.createElement("div");
  name.textContent = `Name : ${participant.name.value}`;
  tile.append(video, name);
  videoContainer.append(tile);

  // shows their camera now and whenever it turns on again; the SDK plays their audio itself
  participant.attach(video).catch((error) => logError("Could not show the video", error));

  const updateVideo = () => {
    video.hidden = !participant.cameras.value.some((camera) => camera.on);
  };
  const stop = participant.cameras.subscribe(updateVideo);
  updateVideo();
  return stop;
}

toggleMicButton.addEventListener("click", async () => {
  try {
    await me.setMic(!me.microphones.value.some((microphone) => microphone.on));
  } catch (error) {
    logError("Failed to toggle mic", error);
  }
});

toggleWebCamButton.addEventListener("click", async () => {
  try {
    await me.setCamera(!me.cameras.value.some((camera) => camera.on));
  } catch (error) {
    logError("Failed to toggle webcam", error);
  }
});

startHlsButton.addEventListener("click", async () => {
  try {
    await room?.startHls({
      layout: { type: "spotlight", priority: "pin", gridSize: 4 },
      theme: "light",
      quality: "high",
      orientation: "landscape",
    });
  } catch (error) {
    logError("Failed to start HLS", error);
  }
});

stopHlsButton.addEventListener("click", () => stopHls());

async function stopHls() {
  try {
    await room?.stopHls();
  } catch (error) {
    logError("Failed to stop HLS", error);
  }
}

// a host stops the live stream before leaving
leaveButton.addEventListener("click", async () => {
  leaveButton.disabled = true;
  const state = room?.hls.value?.type;
  if (room?.grant.value.canToggleHls && (state === "starting" || state === "live")) {
    await stopHls();
  }
  await room?.leave();
});

// Your leave, a host removing you, or the room ending
function closeRoom() {
  for (const stop of [...watches, ...tiles.values()]) stop();
  watches = [];
  tiles.clear();
  stopPlayer();
  room = null;
  textDiv.textContent = "";
  videoContainer.replaceChildren();
  showJoinScreen();
}

// a failed join has no room to leave, so turn off what was turned on for it
async function turnOffMedia() {
  try {
    await me.setCamera(false);
  } catch (error) {
    logError("Could not turn off the camera", error);
  }
  try {
    await me.setMic(false);
  } catch (error) {
    logError("Could not turn off the mic", error);
  }
}
