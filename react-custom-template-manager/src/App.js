import "./App.css";
import React, { useEffect, useRef, useState } from "react";
import {
  RoomProvider,
  VideoSDK,
  VideoView,
  useMe,
  useMessages,
  useParticipant,
  useRoom,
} from "@videosdk.live/react-sdk";
import Hls from "hls.js";

import { authToken, viewerToken, createRoom } from "./API";

function JoinScreen({ getRoomAndToken }) {
  const [roomId, setRoomId] = useState("");
  return (
    <div className="container">
      <button onClick={() => getRoomAndToken(null, "host")}>Create Room</button>
      <br />
      <br />
      {" or "}
      <br />
      <br />
      <input
        type="text"
        placeholder="Enter Room Id"
        onChange={(e) => {
          setRoomId(e.target.value);
        }}
      />
      <br />
      <br />
      <button onClick={() => getRoomAndToken(roomId, "host")}>
        Join as Host
      </button>
      {" | "}
      <button onClick={() => getRoomAndToken(roomId, "viewer")}>
        Join as Viewer
      </button>
    </div>
  );
}

function ParticipantView({ participant }) {
  const { name, cameras, microphones } = useParticipant(participant);
  const cameraOn = cameras.some((camera) => camera.on);
  const micOn = microphones.some((microphone) => microphone.on);

  return (
    <div>
      <p>
        Participant: {name} | Webcam: {cameraOn ? "ON" : "OFF"} | Mic:{" "}
        {micOn ? "ON" : "OFF"}
      </p>
      {/* The call's sound plays by itself */}
      {cameraOn && (
        <VideoView
          participant={participant}
          style={{ height: "200px", width: "300px" }}
        />
      )}
    </div>
  );
}

function TemplateManager() {
  const [bgColor, setBgColor] = useState("");
  const [viewerMessage, setViewerMessage] = useState("");

  const { send: sendBgColor } = useMessages("CHANGE_BACKGROUND");
  const { send: sendViewerMessage } = useMessages("VIEWER_MESSAGE");

  async function handleChangeLivestreamBackground() {
    try {
      await sendBgColor(bgColor, { persist: true });
      setBgColor("");
    } catch (error) {
      console.error("Failed to publish background change", error.code);
    }
  }

  async function handleViewerMessage() {
    try {
      await sendViewerMessage(viewerMessage, { persist: true });
      setViewerMessage("");
    } catch (error) {
      console.error("Failed to publish viewer message", error.code);
    }
  }

  return (
    <div>
      <div>
        <input
          type="text"
          placeholder="Enter Background Color"
          onChange={(e) => {
            setBgColor(e.target.value);
          }}
          value={bgColor}
        />
        <button onClick={handleChangeLivestreamBackground}>
          Change Livestream Background
        </button>
      </div>
      <div>
        <input
          type="text"
          placeholder="Enter Message for Viewers"
          onChange={(e) => {
            setViewerMessage(e.target.value);
          }}
          value={viewerMessage}
        />
        <button onClick={handleViewerMessage}>Notify Viewers</button>
      </div>
    </div>
  );
}

function Controls({ onLeave }) {
  const { cameras, microphones, setCamera, setMic } = useMe();
  const { id, stopHls } = useRoom();

  const handleToggleMic = async () => {
    try {
      await setMic(!microphones.some((microphone) => microphone.on));
    } catch (error) {
      console.error("Failed to toggle mic", error.code);
    }
  };

  const handleToggleWebcam = async () => {
    try {
      await setCamera(!cameras.some((camera) => camera.on));
    } catch (error) {
      console.error("Failed to toggle webcam", error.code);
    }
  };

  const handleStartHls = async () => {
    const url = `https://api.videosdk.live/v2/hls/start`;
    const templateUrl = `https://lab.videosdk.live/react-custom-template-demo?meetingId=${id}&token=${authToken}`;
    const options = {
      method: "POST",
      headers: {
        Authorization: authToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        roomId: id,
        templateUrl: templateUrl,
      }),
    };

    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`Failed to start HLS: ${response.status}`);
      }
      await response.json();
    } catch (error) {
      console.error("Failed to start HLS", error);
    }
  };

  const handleStopHls = async () => {
    try {
      await stopHls();
    } catch (error) {
      console.error("Failed to stop HLS", error.code);
    }
  };

  return (
    <div>
      <button onClick={onLeave}>Leave</button>
      &emsp;|&emsp;
      <button onClick={handleToggleMic}>toggleMic</button>
      <button onClick={handleToggleWebcam}>toggleWebcam</button>
      &emsp;|&emsp;
      <button onClick={handleStartHls}>Start HLS</button>
      <button onClick={handleStopHls}>Stop HLS</button>
    </div>
  );
}

function SpeakerView({ onLeave }) {
  const { me } = useMe();
  const { hls, participants, getParticipants } = useRoom();
  const [publisherIds, setPublisherIds] = useState([]);

  // A host hears about everyone, so ask which of them can publish
  useEffect(() => {
    let isCurrent = true;
    const readPublishers = async () => {
      try {
        const result = await getParticipants({
          from: ["who_can_publish"],
          limit: 100,
        });
        if (isCurrent) {
          setPublisherIds(result.participants.map((person) => person.id));
        }
      } catch (error) {
        console.error("Failed to read the hosts", error.code);
      }
    };
    readPublishers();
    return () => {
      isCurrent = false;
    };
  }, [participants, getParticipants]);

  const hosts = participants.filter((person) =>
    publisherIds.includes(person.id),
  );
  const viewers = participants.filter(
    (person) => !publisherIds.includes(person.id),
  );

  return (
    <div>
      <p>Current HLS State: {hls?.type}</p>
      <Controls onLeave={onLeave} />
      <br />
      <TemplateManager />
      {[me, ...hosts].map((participant) => (
        <ParticipantView participant={participant} key={participant.id} />
      ))}
      <ViewerList viewers={viewers} />
    </div>
  );
}

function ViewerList({ viewers }) {
  const { send } = useMessages("CHANGE_MODE", {}, { oldMessageLimit: 0 });

  const requestToJoin = async (participantId) => {
    try {
      await send("join-as-host", { sendOnly: [participantId] });
    } catch (error) {
      console.error("Failed to publish livestream request", error.code);
    }
  };

  return (
    <div>
      <p>Viewer list: </p>
      {viewers.map((participant) => (
        <ViewerListItem
          participant={participant}
          onRequest={requestToJoin}
          key={participant.id}
        />
      ))}
    </div>
  );
}

function ViewerListItem({ participant, onRequest }) {
  const { name } = useParticipant(participant);
  return (
    <div>
      {name}{" "}
      <button onClick={() => onRequest(participant.id)}>
        Request to join Livestream
      </button>
    </div>
  );
}

function ViewerView({ onAcceptRequest }) {
  const playerRef = useRef(null);
  const { hls: hlsState } = useRoom();
  const [request, setRequest] = useState(null);
  useMessages(
    "CHANGE_MODE",
    { onDataReceived: ({ message }) => setRequest(message) },
    { oldMessageLimit: 0 },
  );
  const playbackUrl =
    hlsState?.type === "live" && hlsState.playable
      ? hlsState.urls?.playbackUrl
      : null;

  useEffect(() => {
    const video = playerRef.current;
    if (!playbackUrl || !video) return;
    if (!Hls.isSupported()) {
      video.src = playbackUrl;
      return;
    }
    const player = new Hls({
      maxLoadingDelay: 1, // max video loading delay used in automatic start level selection
      defaultAudioCodec: "mp4a.40.2", // default audio codec
      maxBufferLength: 0, // If buffer length is/become less than this value, a new fragment will be loaded
      maxMaxBufferLength: 1, // Hls.js will never exceed this value
      startLevel: 0, // Start playback at the lowest quality level
      startPosition: -1, // set -1 playback will start from intialtime = 0
      maxBufferHole: 0.001, // 'Maximum' inter-fragment buffer hole tolerance that hls.js can cope with when searching for the next fragment to load.
      highBufferWatchdogPeriod: 0, // if media element is expected to play and if currentTime has not moved for more than highBufferWatchdogPeriod and if there are more than maxBufferHole seconds buffered upfront, hls.js will jump buffer gaps, or try to nudge playhead to recover playback.
      nudgeOffset: 0.05, // In case playback continues to stall after first playhead nudging, currentTime will be nudged evenmore following nudgeOffset to try to restore playback. media.currentTime += (nb nudge retry -1)*nudgeOffset
      nudgeMaxRetry: 1, // Max nb of nudge retries before hls.js raise a fatal BUFFER_STALLED_ERROR
      maxFragLookUpTolerance: 0.1, // This tolerance factor is used during fragment lookup.
      liveSyncDurationCount: 1, // if set to 3, playback will start from fragment N-3, N being the last fragment of the live playlist
      abrEwmaFastLive: 1, // Fast bitrate Exponential moving average half-life, used to compute average bitrate for Live streams.
      abrEwmaSlowLive: 3, // Slow bitrate Exponential moving average half-life, used to compute average bitrate for Live streams.
      abrEwmaFastVoD: 1, // Fast bitrate Exponential moving average half-life, used to compute average bitrate for VoD streams
      abrEwmaSlowVoD: 3, // Slow bitrate Exponential moving average half-life, used to compute average bitrate for VoD streams
      maxStarvationDelay: 1, // ABR algorithm will always try to choose a quality level that should avoid rebuffering
    });

    player.loadSource(playbackUrl);
    player.attachMedia(video);
    return () => player.destroy();
  }, [playbackUrl]);

  return (
    <div>
      {request && (
        <div>
          {request.senderName} requested you to join Livestream
          <button onClick={onAcceptRequest}>Accept</button>
          <button onClick={() => setRequest(null)}>Reject</button>
        </div>
      )}
      {playbackUrl ? (
        <div>
          <video
            ref={playerRef}
            autoPlay
            controls
            style={{ width: "100%", height: "100%" }}
            playsInline
            muted
            onError={(err) => {
              console.log(err, "hls video error");
            }}
          ></video>
        </div>
      ) : (
        <div>
          <p>HLS has not started yet or is stopped</p>
        </div>
      )}
    </div>
  );
}

function Container({ setRole, onRoomLeave }) {
  const { id, grant, join, leave } = useRoom();
  const [joining, setJoining] = useState(false);
  // True while accepting a request leaves and rejoins as a host
  const switching = useRef(false);
  const { pin, setId } = useMe({
    onRoomLeft: () => {
      if (!switching.current) onRoomLeave();
    },
  });

  // Pin yourself once you join as a host, if your token lets you pin
  const canPin = grant?.canPublish && grant?.canModerateMedia;
  useEffect(() => {
    if (canPin) {
      pin().catch((error) => {
        console.error("Failed to pin the local participant", error.code);
      });
    }
  }, [canPin, pin]);

  const joinRoom = async () => {
    setJoining(true);
    try {
      await join();
    } catch (error) {
      console.error("Failed to join room", error.code);
    }
    setJoining(false);
  };

  // Leaves, then the effect below rejoins with the host token
  const becomeHost = async () => {
    switching.current = true;
    setRole("host");
    await leave();
  };

  useEffect(() => {
    if (!switching.current || id !== null) return;
    switching.current = false;
    const rejoin = async () => {
      try {
        // A new id, so the rejoin takes the new token's grant
        await setId(Math.random().toString(36).slice(2, 10));
      } catch (error) {
        console.error("Failed to set the participant id", error.code);
      }
      await joinRoom();
    };
    rejoin();
  }, [id]);

  return (
    <div className="container">
      {grant ? (
        <>
          <h3>Room Id: {id}</h3>
          {grant.canPublish ? (
            <SpeakerView onLeave={leave} />
          ) : (
            <>
              <button onClick={leave}>Leave</button>
              <ViewerView onAcceptRequest={becomeHost} />
            </>
          )}
        </>
      ) : joining ? (
        <p>Joining the room...</p>
      ) : (
        <button onClick={joinRoom}>Join</button>
      )}
    </div>
  );
}

function App() {
  const [roomId, setRoomId] = useState(null);
  // The role picks the token, and the token's grant decides what you may do
  const [role, setRole] = useState("host");
  const token = role === "host" ? authToken : viewerToken;

  // Failures with no call to reject, such as a camera that would not start
  useEffect(
    () =>
      VideoSDK.errors.subscribe(({ error }) => {
        console.error("VideoSDK error", error.code);
        alert(error.code);
      }),
    [],
  );

  const getRoomAndToken = async (id, nextRole) => {
    if (!(nextRole === "host" ? authToken : viewerToken)) {
      console.error("PLEASE PROVIDE TOKEN IN API.js FROM app.videosdk.live");
      return;
    }
    try {
      const newRoomId = id || (await createRoom({ token: authToken }));
      setRole(nextRole);
      setRoomId(newRoomId);
    } catch (error) {
      console.error("Failed to create room", error.message);
    }
  };

  const onRoomLeave = () => {
    setRoomId(null);
  };

  return token && roomId ? (
    <RoomProvider
      roomId={roomId}
      token={token}
      name="C.V. Raman"
      micEnabled={role === "host"}
      cameraEnabled={role === "host"}
      roomOptions={
        // A host sees everyone, for the viewer list. A viewer watches the HLS
        // stream, so it subscribes to nobody.
        role === "host"
          ? { autoSubscribe: true }
          : { autoSubscribe: false, eventsFrom: ["who_can_publish"] }
      }
    >
      <Container setRole={setRole} onRoomLeave={onRoomLeave} />
    </RoomProvider>
  ) : (
    <JoinScreen getRoomAndToken={getRoomAndToken} />
  );
}

export default App;
