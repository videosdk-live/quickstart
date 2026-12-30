import "./App.css";
import { useEffect, useRef, useState } from "react";
import {
  RoomProvider,
  VideoSDK,
  VideoView,
  useMe,
  useParticipant,
  useRoom,
  type Participant,
  type VideoSDKError,
} from "@videosdk.live/react-sdk";
import { authToken, createRoom } from "./API";

// SDK calls reject with a VideoSDKError, whose code says what went wrong
const logError = (text: string) => (error: VideoSDKError) =>
  console.error(text, error.code);

function JoinScreen({
  getRoomAndToken,
}: {
  getRoomAndToken: (roomId?: string) => void;
}) {
  const [roomId, setRoomId] = useState<string | undefined>();
  const onClick = () => {
    getRoomAndToken(roomId);
  };
  return (
    <div>
      <input
        type="text"
        placeholder="Enter Room Id"
        onChange={(e) => {
          setRoomId(e.target.value);
        }}
      />
      <button onClick={onClick}>Join</button>
      {" or "}
      <button onClick={onClick}>Create Room</button>
    </div>
  );
}

function ParticipantView({ participant }: { participant: Participant }) {
  const { name, cameras, microphones } = useParticipant(participant);
  const cameraOn = cameras.some((camera) => camera.on);
  const micOn = microphones.some((microphone) => microphone.on);

  return (
    <div>
      <p>
        Participant: {name} | Webcam: {cameraOn ? "ON" : "OFF"} | Mic:{" "}
        {micOn ? "ON" : "OFF"}
      </p>
      {/* Hidden only while the camera is off: hiding stops the video. The call's sound plays by itself. */}
      <VideoView
        participant={participant}
        style={{
          height: "200px",
          width: "300px",
          display: cameraOn ? undefined : "none",
        }}
      />
    </div>
  );
}

function Controls({ onLeave }: { onLeave: () => void }) {
  const { cameras, microphones, setCamera, setMic } = useMe();
  // The token's grant decides which controls you get
  const { grant } = useRoom();

  const handleToggleMic = async () => {
    await setMic(!microphones.some((microphone) => microphone.on)).catch(
      logError("Failed to toggle mic")
    );
  };

  const handleToggleWebcam = async () => {
    await setCamera(!cameras.some((camera) => camera.on)).catch(
      logError("Failed to toggle webcam")
    );
  };

  return (
    <div>
      <button onClick={onLeave}>Leave</button>
      {grant?.canPublish && (
        <>
          <button onClick={handleToggleMic}>toggleMic</button>
          <button onClick={handleToggleWebcam}>toggleWebcam</button>
        </>
      )}
    </div>
  );
}

function RoomView({
  roomId,
  onRoomLeave,
}: {
  roomId: string;
  onRoomLeave: () => void;
}) {
  const [joining, setJoining] = useState(false);
  const leaving = useRef(false);
  // A host removing you ends the call the same way as the Leave button.
  const { me, setCamera, setMic } = useMe({
    onRoomLeft: () => leaveRoom(),
  });
  const { room, grant, participants, join, leave } = useRoom();
  // participants is everyone else; if you can publish, you get the first tile.
  const tiles = grant?.canPublish ? [me, ...participants] : participants;

  const joinRoom = async () => {
    setJoining(true);
    // Each on its own, so a blocked camera or mic never stops the join.
    await setCamera(true).catch(logError("Failed to turn on webcam"));
    await setMic(true).catch(logError("Failed to turn on mic"));

    try {
      await join();
    } catch (error) {
      logError("Failed to join room")(error as VideoSDKError);
      // A failed join has no room to leave, so turn the camera and mic off here.
      await setCamera(false).catch(logError("Failed to turn off webcam"));
      await setMic(false).catch(logError("Failed to turn off mic"));
    }
    setJoining(false);
  };

  // leave() also turns off the camera, mic and everything else the call opened.
  const leaveRoom = async () => {
    // The Leave button and onRoomLeft both get here; run once.
    if (leaving.current) return;
    leaving.current = true;
    await leave();
    onRoomLeave();
  };

  return (
    <div className="container">
      <h3>Room Id: {roomId}</h3>
      {room ? (
        <div>
          <Controls onLeave={leaveRoom} />
          {tiles.map((participant) => (
            <ParticipantView participant={participant} key={participant.id} />
          ))}
        </div>
      ) : joining ? (
        <p>Joining the room...</p>
      ) : (
        <button onClick={joinRoom}>Join</button>
      )}
    </div>
  );
}

function App() {
  const [roomId, setRoomId] = useState<string | null>(null);

  // Failures with no call to reject, such as a camera that would not start
  useEffect(
    () =>
      VideoSDK.errors.subscribe(({ error }) => {
        console.error("VideoSDK error", error.code);
      }),
    []
  );

  const getRoomAndToken = async (id?: string) => {
    if (!authToken) {
      console.error("PLEASE PROVIDE TOKEN IN API.tsx FROM app.videosdk.live");
      return;
    }
    try {
      setRoomId(id ? id : await createRoom({ token: authToken }));
    } catch (error) {
      console.error("Failed to create room", error);
    }
  };

  const onRoomLeave = () => {
    setRoomId(null);
  };

  return authToken && roomId ? (
    <RoomProvider
      roomId={roomId}
      token={authToken}
      name="C.V. Raman"
      // Receive everyone's audio and video as soon as they publish it.
      roomOptions={{ autoSubscribe: true }}
    >
      <RoomView roomId={roomId} onRoomLeave={onRoomLeave} />
    </RoomProvider>
  ) : (
    <JoinScreen getRoomAndToken={getRoomAndToken} />
  );
}

export default App;
