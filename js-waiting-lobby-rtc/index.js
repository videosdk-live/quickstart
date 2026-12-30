const { VideoSDK, VideoSDKError } = window.VideoSDK;

// getting Elements from Dom
const joinScreen = document.getElementById("join-screen");
const gridScreen = document.getElementById("grid-screen");
const createButton = document.getElementById("createRoomBtn");
const joinButton = document.getElementById("joinBtn");
const joinGuestButton = document.getElementById("joinGuestBtn");
const roomIdInput = document.getElementById("roomIdTxt");
const roomIdHeading = document.getElementById("roomIdHeading");
const leaveButton = document.getElementById("leaveBtn");
const toggleMicButton = document.getElementById("toggleMicBtn");
const toggleWebCamButton = document.getElementById("toggleWebCamBtn");
const requestedEntries = document.getElementById("requestedEntries");
const videoContainer = document.getElementById("videoContainer");
const textDiv = document.getElementById("textDiv");

// you, from page load and across every room
const me = VideoSDK.me;
let room = null;
let watches = [];
// each tile's camera watch, by participant id
const tiles = new Map();

// SDK calls reject with a VideoSDKError, whose code says what went wrong
function errorText(text, error) {
  console.error(text, error);
  return error instanceof VideoSDKError ? `${text}: ${error.code}` : text;
}

function showJoinScreen() {
  joinScreen.style.display = "block";
  gridScreen.style.display = "none";
}

// Join Host Room Button Event Listener
joinButton.addEventListener("click", () => joinRoom(roomIdInput.value, HOST_TOKEN));

// Join Guest Room Button Event Listener
joinGuestButton.addEventListener("click", () => joinRoom(roomIdInput.value, GUEST_TOKEN));

// Create Room Button Event Listener
createButton.addEventListener("click", async () => {
  joinScreen.style.display = "none";
  textDiv.textContent = "Please wait, we are joining the room";

  try {
    const response = await fetch("https://api.videosdk.live/v2/rooms", {
      method: "POST",
      headers: { Authorization: HOST_TOKEN, "Content-Type": "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Failed to create room: ${response.status}`);
    }
    const { roomId } = await response.json();
    await joinRoom(roomId, HOST_TOKEN);
  } catch (error) {
    console.error("Failed to create room", error);
    textDiv.textContent = "Unable to create the room. Check your token and try again.";
    showJoinScreen();
  }
});

async function joinRoom(roomId, token) {
  joinScreen.style.display = "none";
  textDiv.textContent = "Joining the room...";

  // Turn on the camera and mic before the join, so they go out with it.
  // Each has its own try: if one fails, such as access refused, you still join.
  try {
    await me.setCamera(true);
  } catch (error) {
    console.error("Could not turn on the camera", error);
  }
  try {
    await me.setMic(true);
  } catch (error) {
    console.error("Could not turn on the mic", error);
  }

  // A guest waits here until a host answers; subscribe before joining
  const stopLobby = me.lobbyEntered.subscribe(() => {
    textDiv.textContent = "Waiting for the host to let you in...";
  });
  try {
    await me.setName("Homi J. Bhabha");
    room = await me.join(roomId, token, { autoSubscribe: true });
  } catch (error) {
    // ENTRY_DENIED: the host turned you away
    textDiv.textContent = errorText("Could not join", error);
    await turnOffMedia();
    showJoinScreen();
    return;
  } finally {
    stopLobby();
  }

  textDiv.textContent = "";
  roomIdHeading.textContent = `Room Id: ${roomId}`;
  gridScreen.style.display = "block";

  watches = [
    me.roomLeft.subscribe(closeRoom),
    // You first, then everyone else
    room.participants.subscribe(showTiles),
    // Stays empty unless your token has canModerateLobby
    room.lobby.subscribe(showRequests),
  ];
  showTiles(room.participants.value);
  showRequests(room.lobby.value);
}

// an Allow and a Deny button for each person waiting
function showRequests(waiting) {
  requestedEntries.replaceChildren(
    ...waiting.map((participant) => {
      const entry = document.createElement("div");
      const text = document.createElement("p");
      text.textContent = `${participant.name.value} wants to join the room.`;
      const allow = document.createElement("button");
      allow.textContent = "Allow";
      allow.addEventListener("click", () =>
        room.moderation
          .admit(participant)
          .catch((error) => (textDiv.textContent = errorText("Could not allow", error)))
      );
      const deny = document.createElement("button");
      deny.textContent = "Deny";
      deny.addEventListener("click", () =>
        room.moderation
          .deny(participant)
          .catch((error) => (textDiv.textContent = errorText("Could not deny", error)))
      );
      entry.append(text, allow, deny);
      return entry;
    })
  );
}

// a tile for each new participant; the tiles of those who left go, with their watch
function showTiles(others) {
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
function addTile(participant) {
  const tile = document.createElement("div");
  tile.id = `f-${participant.id}`;
  const video = document.createElement("video");
  video.width = 300;
  const name = document.createElement("div");
  name.textContent = `Name : ${participant.name.value}`;
  tile.append(video, name);
  videoContainer.append(tile);

  // shows their camera; the SDK plays their audio itself
  participant.attach(video).catch((error) => errorText("Could not show the video", error));

  const updateVideo = () => {
    video.hidden = !participant.cameras.value.some((camera) => camera.on);
  };
  const stop = participant.cameras.subscribe(updateVideo);
  updateVideo();
  return stop;
}

toggleMicButton.addEventListener("click", async () => {
  const micOn = me.microphones.value.some((microphone) => microphone.on);
  try {
    await me.setMic(!micOn);
  } catch (error) {
    textDiv.textContent = errorText("Mic failed", error);
  }
});

toggleWebCamButton.addEventListener("click", async () => {
  const cameraOn = me.cameras.value.some((camera) => camera.on);
  try {
    await me.setCamera(!cameraOn);
  } catch (error) {
    textDiv.textContent = errorText("Webcam failed", error);
  }
});

// leave() also turns off the camera and mic; me.roomLeft then closes the room
leaveButton.addEventListener("click", () => room?.leave());

function closeRoom() {
  for (const stop of [...watches, ...tiles.values()]) stop();
  tiles.clear();
  room = null;
  textDiv.textContent = "";
  videoContainer.replaceChildren();
  requestedEntries.replaceChildren();
  showJoinScreen();
}

// A failed join has no room to leave, so turn the camera and mic off here
async function turnOffMedia() {
  try {
    await me.setCamera(false);
  } catch (error) {
    console.error("Could not turn off the camera", error);
  }
  try {
    await me.setMic(false);
  } catch (error) {
    console.error("Could not turn off the mic", error);
  }
}
