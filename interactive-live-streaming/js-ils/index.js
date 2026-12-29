import { VideoSDK, VideoSDKError } from "@videosdk.live/js-sdk";
import { createRoom, tokenAllowsPublishing } from "./api.js";
import { AUDIENCE_TOKEN, HOST_TOKEN } from "./config.js";

// getting Elements from Dom
const elements = {
  joinScreen: document.getElementById("join-screen"),
  gridScreen: document.getElementById("grid-screen"),
  heading: document.getElementById("heading"),
  streamIdText: document.getElementById("streamIdText"),
  createLiveStreamBtn: document.getElementById("createLiveStreamBtn"),
  joinHostButton: document.getElementById("joinHostBtn"),
  joinAudienceButton: document.getElementById("joinAudienceBtn"),
  leaveButton: document.getElementById("leaveBtn"),
  toggleMicButton: document.getElementById("toggleMicBtn"),
  toggleWebCamButton: document.getElementById("toggleWebCamBtn"),
  videoContainer: document.getElementById("videoContainer"),
  textDiv: document.getElementById("textDiv"),
  switchModeBtn: document.getElementById("switchModeBtn"),
};

// you, from page load and across every room
const me = VideoSDK.me;
let room = null;
let streamId = "";
// true while "Switch to Host" / "Switch to Audience" leaves and joins again
let switching = false;
// watches of the current room, stopped when it closes
let watches = [];
// each tile's camera watch, by participant id
const tiles = new Map();

// only a token with canPublish can join as a host
const canHost = tokenAllowsPublishing(HOST_TOKEN);
elements.createLiveStreamBtn.disabled = !canHost;
elements.joinHostButton.disabled = !canHost;

// failures with no call to reject, such as a camera that stopped working
VideoSDK.errors.subscribe(({ error }) => logError("VideoSDK error", error));

// Your leave, a host removing you, or the room ending; a role switch stays in the stream
me.roomLeft.subscribe(() => {
  if (switching || me.room.value) return;
  closeRoom();
  showJoinScreen();
});

// SDK calls reject with a VideoSDKError, whose code says what went wrong
function logError(text, error) {
  const message = error instanceof VideoSDKError ? `${text}: ${error.code}` : text;
  console.error(message, error);
  elements.textDiv.textContent = message;
}

function showJoinScreen() {
  elements.joinScreen.style.display = "block";
  elements.gridScreen.style.display = "none";
}

elements.createLiveStreamBtn.addEventListener("click", async () => {
  elements.joinScreen.style.display = "none";
  elements.textDiv.textContent = "Creating new Live Stream...";
  try {
    streamId = await createRoom(HOST_TOKEN);
  } catch (error) {
    logError("Unable to create the live stream. Check your token and try again", error);
    showJoinScreen();
    return;
  }
  await joinStream("host");
});

elements.joinHostButton.addEventListener("click", () => joinEnteredStream("host"));
elements.joinAudienceButton.addEventListener("click", () => joinEnteredStream("audience"));

async function joinEnteredStream(role) {
  const enteredId = elements.streamIdText.value;
  if (!enteredId) return alert("Please enter Stream Id");
  streamId = enteredId;
  await joinStream(role);
}

// the role picks the token, and the token's grant decides what you may do
async function joinStream(role) {
  const asHost = role === "host";
  const token = asHost ? HOST_TOKEN : AUDIENCE_TOKEN;
  if (!token) {
    showJoinScreen();
    return logError("Please provide the token in config.js");
  }
  elements.joinScreen.style.display = "none";
  elements.textDiv.textContent = `Joining the Live Stream as ${asHost ? "host" : "audience"}...`;

  // turned on before the join so they go out with it; if one fails you still join
  let mediaError = "";
  if (asHost) {
    try {
      await me.setCamera(true);
    } catch (error) {
      logError("Could not turn on the camera", error);
      mediaError = elements.textDiv.textContent;
    }
    try {
      await me.setMic(true);
    } catch (error) {
      logError("Could not turn on the mic", error);
      mediaError = elements.textDiv.textContent;
    }
  }

  try {
    await me.setName("Thomas Edison");
    // eventsFrom lists only the people who can publish
    room = await me.join(streamId, token, {
      autoSubscribe: true,
      defaultReceiveQuality: "high",
      eventsFrom: ["who_can_publish"],
    });
  } catch (error) {
    await turnOffMedia();
    logError("Unable to join the live stream", error);
    showJoinScreen();
    return;
  }

  elements.textDiv.textContent = mediaError;
  elements.heading.textContent = `Stream Id: ${streamId}`;
  elements.gridScreen.style.display = "block";
  elements.leaveButton.disabled = false;

  // subscribe first: the list is filled only while something subscribes to it
  watches = [room.participants.subscribe(showRoom), room.grant.subscribe(showRoom)];
  showRoom();
}

// draws the controls your grant allows, and the people who publish
function showRoom() {
  const { canPublish } = room.grant.value;
  elements.toggleMicButton.hidden = !canPublish;
  elements.toggleWebCamButton.hidden = !canPublish;
  elements.switchModeBtn.textContent = canPublish ? "Switch to Audience" : "Switch to Host";
  elements.switchModeBtn.disabled = !canPublish && !canHost;
  showTiles(canPublish ? [me, ...room.participants.value] : room.participants.value);
}

// a role is a token, so switching leaves and joins again with the other one
elements.switchModeBtn.addEventListener("click", async () => {
  const role = room.grant.value.canPublish ? "audience" : "host";
  if (!(role === "host" ? HOST_TOKEN : AUDIENCE_TOKEN)) {
    return logError("Please provide the token in config.js");
  }
  switching = true;
  elements.switchModeBtn.disabled = true;
  elements.leaveButton.disabled = true;
  try {
    await room.leave();
    closeRoom();
    try {
      // a new id, so the join takes the new token's grant
      await me.setId(Math.random().toString(36).slice(2, 10));
    } catch (error) {
      logError("Failed to set the participant id", error);
    }
    await joinStream(role);
  } finally {
    switching = false;
  }
});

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
  elements.videoContainer.append(tile);

  // shows their camera now and whenever it turns on again; the SDK plays their audio itself
  participant.attach(video).catch((error) => logError("Could not show the video", error));

  const updateVideo = () => {
    video.hidden = !participant.cameras.value.some((camera) => camera.on);
  };
  const stop = participant.cameras.subscribe(updateVideo);
  updateVideo();
  return stop;
}

elements.toggleMicButton.addEventListener("click", async () => {
  try {
    await me.setMic(!me.microphones.value.some((microphone) => microphone.on));
  } catch (error) {
    logError("Failed to toggle mic", error);
  }
});

elements.toggleWebCamButton.addEventListener("click", async () => {
  try {
    await me.setCamera(!me.cameras.value.some((camera) => camera.on));
  } catch (error) {
    logError("Failed to toggle webcam", error);
  }
});

elements.leaveButton.addEventListener("click", async () => {
  elements.leaveButton.disabled = true;
  await room?.leave();
});

function closeRoom() {
  for (const stop of [...watches, ...tiles.values()]) stop();
  watches = [];
  tiles.clear();
  room = null;
  elements.textDiv.textContent = "";
  elements.videoContainer.replaceChildren();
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
