const { VideoSDK, VideoSDKError } = window.VideoSDK;

const myApp = angular.module("myApp", ["config"]);

myApp.controller("myController", function ($scope, $http, ENV) {
  const me = VideoSDK.me;
  let room = null;
  let watches = [];
  const tiles = new Map();

  $scope.form = { roomId: "" };
  $scope.roomId = "";
  $scope.message = "";
  $scope.showRoomScreen = false;

  const config = {
    headers: { Authorization: ENV.token, "Content-Type": "application/json" },
  };

  $scope.createRoom = function () {
    $http
      .post("https://api.videosdk.live/v2/rooms", {}, config)
      .then(function (response) {
        joinRoom(response.data.roomId);
      })
      .catch(function () {
        $scope.message = "Unable to create the room. Check your token.";
      });
  };

  $scope.validateRoom = function () {
    const roomId = $scope.form.roomId;
    $http
      .get(`https://api.videosdk.live/v2/rooms/validate/${roomId}`, config)
      .then(function () {
        joinRoom(roomId);
      })
      .catch(function () {
        $scope.message = "Invalid room id";
      });
  };

  function errorText(text, error) {
    console.error(text, error);
    return error instanceof VideoSDKError ? `${text}: ${error.code}` : text;
  }

  async function joinRoom(roomId) {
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

    try {
      await me.setName("Homi J. Bhabha");
      room = await me.join(roomId, ENV.token, { autoSubscribe: true });
    } catch (error) {
      $scope.message = errorText("Could not join", error);
      await turnOffMedia();
      $scope.$applyAsync();
      return;
    }

    $scope.roomId = roomId;
    $scope.message = "";
    $scope.showRoomScreen = true;
    $scope.$applyAsync();
    watchRoom(room);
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

  function watchRoom(joined) {
    watches = [
      me.roomLeft.subscribe(closeRoom),
      joined.participants.subscribe(showTiles),
    ];
    showTiles(joined.participants.value);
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

  function addTile(participant) {
    const tile = document.createElement("div");
    tile.id = `f-${participant.id}`;
    const video = document.createElement("video");
    video.width = 320;
    const name = document.createElement("div");
    name.textContent = `Name : ${participant.name.value}`;
    tile.append(video, name);
    document.getElementById("participant-grid-container").append(tile);

    participant.attach(video).catch((error) => console.error("Could not show the video", error));

    const updateVideo = () => {
      video.hidden = !participant.cameras.value.some((camera) => camera.on);
    };
    const stop = participant.cameras.subscribe(updateVideo);
    updateVideo();
    return stop;
  }

  $scope.toggleWebcam = async function () {
    const cameraOn = me.cameras.value.some((camera) => camera.on);
    try {
      await me.setCamera(!cameraOn);
    } catch (error) {
      $scope.message = errorText("Webcam failed", error);
      $scope.$applyAsync();
    }
  };

  $scope.toggleMic = async function () {
    const micOn = me.microphones.value.some((microphone) => microphone.on);
    try {
      await me.setMic(!micOn);
    } catch (error) {
      $scope.message = errorText("Mic failed", error);
      $scope.$applyAsync();
    }
  };

  $scope.leaveRoom = async function () {
    await room?.leave();
  };

  function closeRoom() {
    for (const stop of [...watches, ...tiles.values()]) stop();
    tiles.clear();
    document.getElementById("participant-grid-container").replaceChildren();
    room = null;
    $scope.showRoomScreen = false;
    $scope.$applyAsync();
  }
});
