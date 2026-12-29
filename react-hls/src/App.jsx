import "./App.css";
import React, { useEffect, useRef, useState } from "react";
import {
  RoomProvider,
  useRoom,
  useParticipant,
  useMe,
  useMessages,
  VideoView,
  VideoSDK,
} from "@videosdk.live/react-sdk";
import Hls from "hls.js";

import {
  authToken,
  audienceToken,
  captureHLSThumbnail,
  createRoom,
  tokenAllowsPublishing,
} from "./API";
import FlyingEmojisOverlay from "./FlyingEmojisOverlay";

function JoinScreen({ getRoomAndToken }) {
  const [roomId, setRoomId] = useState("");
  const canHost = tokenAllowsPublishing(authToken);

  return (
    <div className="container">
      <button disabled={!canHost} onClick={() => getRoomAndToken(null, "host")}>
        Create Room
      </button>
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
      <button
        disabled={!canHost}
        onClick={() => getRoomAndToken(roomId, "host")}
      >
        Join as Host
      </button>
      {" | "}
      <button onClick={() => getRoomAndToken(roomId, "audience")}>
        Join as Audience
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

function Controls() {
  const { cameras, microphones, setCamera, setMic } = useMe();
  const { id, grant, hls, startHls, stopHls } = useRoom();
  const [hlsThumbnailImage, setHlsThumbnailImage] = useState(null);

  // Log why HLS failed after it was accepted
  useEffect(() => {
    if (hls?.type === "failed") {
      console.error("HLS failed", hls.error.code);
    }
  }, [hls]);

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
    try {
      await startHls({
        layout: {
          type: "spotlight",
          priority: "pin",
          gridSize: 20,
        },
        theme: "dark",
        quality: "high",
        orientation: "landscape",
      });
    } catch (error) {
      console.error("Failed to start HLS", error.code);
    }
  };

  const handleStopHls = async () => {
    try {
      await stopHls();
    } catch (error) {
      console.error("Failed to stop HLS", error.code);
    }
  };

  const handleCaptureThumbnail = async () => {
    try {
      const { filePath, message } = await captureHLSThumbnail({
        roomId: id,
        token: authToken,
      });
      setHlsThumbnailImage({
        imageLink: filePath,
        message: message,
      });
    } catch (error) {
      console.error("Failed to capture HLS thumbnail", error);
      setHlsThumbnailImage({ imageLink: null, message: error.message });
    }
  };

  return (
    <>
      <div>
        {grant?.canPublish && (
          <>
            <button onClick={handleToggleMic}>toggleMic</button>
            <button onClick={handleToggleWebcam}>toggleWebcam</button>
          </>
        )}
        {grant?.canToggleHls && (
          <>
            &emsp;|&emsp;
            <button onClick={handleStartHls}>Start HLS</button>
            <button onClick={handleStopHls}>Stop HLS</button>
            {hls?.type === "live" && hls.playable && (
              <>
                &emsp;|&emsp;
                <button onClick={handleCaptureThumbnail}>
                  Capture HLS Thumbnail
                </button>
              </>
            )}
          </>
        )}
      </div>
      {hlsThumbnailImage && hlsThumbnailImage?.imageLink ? (
        <>
          <p>Captured HLS Thumbnail</p>
          <img
            src={hlsThumbnailImage?.imageLink}
            alt={"capture_image"}
            height={200}
            width={300}
          />
        </>
      ) : (
        hlsThumbnailImage && (
          <>
            <p>Error In Capture HLS Thumbnail</p>
            <p>{hlsThumbnailImage?.message}</p>
          </>
        )
      )}
    </>
  );
}

function SpeakerView() {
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
  }, [participants]);

  const hosts = participants.filter((person) =>
    publisherIds.includes(person.id)
  );
  const audience = participants.filter(
    (person) => !publisherIds.includes(person.id)
  );

  return (
    <div>
      <p>Current HLS State: {hls?.type}</p>
      <Controls />
      {[me, ...hosts].map((participant) => (
        <ParticipantView participant={participant} key={participant.id} />
      ))}
      <AudienceList audience={audience} />
    </div>
  );
}

function AudienceList({ audience }) {
  const { send } = useMessages("JOIN_REQUEST", {}, { oldMessageLimit: 0 });

  const requestToJoin = async (participantId) => {
    try {
      await send("join-as-host", { sendOnly: [participantId] });
    } catch (error) {
      console.error("Failed to send livestream request", error.code);
    }
  };

  return (
    <div>
      <p>Audience list: </p>
      {audience.map((participant) => (
        <AudienceListItem
          participant={participant}
          onRequest={requestToJoin}
          key={participant.id}
        />
      ))}
    </div>
  );
}

function AudienceListItem({ participant, onRequest }) {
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
  const { grant, hls } = useRoom();
  const [request, setRequest] = useState(null);
  const { send } = useMessages("REACTION", {}, { oldMessageLimit: 0 });
  useMessages(
    "JOIN_REQUEST",
    { onDataReceived: ({ message }) => setRequest(message) },
    { oldMessageLimit: 0 }
  );
  const playbackUrl =
    hls?.type === "live" && hls.playable ? hls.urls?.playbackUrl : null;

  async function sendEmoji(emoji) {
    // Show your own reaction at once, before the send finishes
    window.dispatchEvent(
      new CustomEvent("reaction_added", { detail: { emoji } })
    );
    try {
      await send(emoji);
    } catch (error) {
      console.error("Failed to send reaction", error.code);
    }
  }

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
          <button
            disabled={!tokenAllowsPublishing(authToken)}
            onClick={onAcceptRequest}
          >
            Accept
          </button>
          <button onClick={() => setRequest(null)}>Reject</button>
        </div>
      )}
      <div>
        <button onClick={() => sendEmoji("confetti")}>Send 🎉 Reaction</button>

        <button onClick={() => sendEmoji("clap")}>Send 👏 Reaction</button>
      </div>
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
      {/* A token that can toggle HLS gets the HLS controls */}
      {grant?.canToggleHls && <Controls />}
    </div>
  );
}

function Container({ setRole, onLeave }) {
  const { id, grant, hls, join, leave, stopHls } = useRoom();
  const [joining, setJoining] = useState(false);
  // True while accepting a request leaves and rejoins as a host
  const switching = useRef(false);
  const { pin, setId } = useMe({
    onRoomLeft: () => {
      if (!switching.current) onLeave();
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

  // A host stops the live stream before leaving
  const handleLeave = async () => {
    if (
      grant?.canToggleHls &&
      (hls?.type === "starting" || hls?.type === "live")
    ) {
      try {
        await stopHls();
      } catch (error) {
        console.error("Failed to stop HLS", error.code);
      }
    }
    await leave();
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
      <FlyingEmojisOverlay />
      {grant ? (
        <>
          <h3>Room Id: {id}</h3>
          <button onClick={handleLeave}>Leave</button>
          {grant.canPublish ? (
            <SpeakerView />
          ) : (
            <ViewerView onAcceptRequest={becomeHost} />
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
  const token = role === "host" ? authToken : audienceToken;

  // Failures with no call to reject, such as a camera that would not start
  useEffect(
    () =>
      VideoSDK.errors.subscribe(({ error }) => {
        console.error("VideoSDK error", error.code);
        alert(error.code);
      }),
    []
  );

  const getRoomAndToken = async (id, nextRole) => {
    if (!(nextRole === "host" ? authToken : audienceToken)) {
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
        // A host sees everyone, for the audience list. The audience watches
        // the HLS stream, so it subscribes to nobody.
        role === "host"
          ? { autoSubscribe: true }
          : { autoSubscribe: false, eventsFrom: ["who_can_publish"] }
      }
    >
      <Container setRole={setRole} onLeave={onRoomLeave} />
    </RoomProvider>
  ) : (
    <JoinScreen getRoomAndToken={getRoomAndToken} />
  );
}

export default App;
