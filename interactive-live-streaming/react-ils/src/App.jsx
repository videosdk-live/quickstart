import "./App.css";
import React, { useEffect, useRef, useState } from "react";
import {
  RoomProvider,
  useRoom,
  useParticipant,
  useMe,
  VideoView,
  VideoSDK,
} from "@videosdk.live/react-sdk";
import {
  authToken,
  audienceToken,
  createRoom,
  tokenAllowsPublishing,
} from "./API";

// Join Screen - Handles joining or creating a room
function JoinView({ initializeRoom }) {
  const [roomId, setRoomId] = useState("");
  const canHost = tokenAllowsPublishing(authToken);

  return (
    <div className="container">
      {/* Button to create a new room */}
      <button disabled={!canHost} onClick={() => initializeRoom("", "host")}>
        Create Live Stream as Host
      </button>
      {/* Input field for entering an existing Room Id */}
      <input
        type="text"
        placeholder="Enter Room Id"
        onChange={(e) => setRoomId(e.target.value)}
      />
      {/* Button to join as a host */}
      <button disabled={!canHost} onClick={() => initializeRoom(roomId, "host")}>
        Join as Host
      </button>
      {/* Button to join as an audience member */}
      <button onClick={() => initializeRoom(roomId, "audience")}>
        Join as Audience
      </button>
    </div>
  );
}

// Component to manage live stream container and session joining
function LSContainer({ roomId, role, setRole, onLeave }) {
  // `grant` is set once you are in the room
  const { id, grant, join, leave } = useRoom();
  // True while "Switch to Host" / "Switch to Audience" leaves and rejoins
  const switching = useRef(false);
  const { setId } = useMe({
    onRoomLeft: () => {
      if (!switching.current) onLeave();
    },
  });

  const handleJoin = async () => {
    try {
      await join();
    } catch (error) {
      console.error("Failed to join room", error.code);
    }
  };

  // Leaves, then the effect below rejoins with the other role's token
  const handleSwitchRole = async () => {
    const nextRole = grant?.canPublish ? "audience" : "host";
    if (!(nextRole === "host" ? authToken : audienceToken)) {
      console.error("PLEASE PROVIDE TOKEN IN API.js FROM app.videosdk.live");
      return;
    }
    switching.current = true;
    setRole(nextRole);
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
      await handleJoin();
    };
    rejoin();
  }, [id, role]);

  return (
    <div className="container">
      <h3>Room Id: {roomId}</h3>
      {/* Show the stream view if joined, otherwise display the "Join Stream" button */}
      {grant ? (
        <StreamView onSwitchRole={handleSwitchRole} />
      ) : (
        <button onClick={handleJoin}>Join Stream</button>
      )}
    </div>
  );
}

// Component to display the live stream view
function StreamView({ onSwitchRole }) {
  const { me } = useMe();
  // Only the people who can publish are listed, because of `eventsFrom`
  const { participants, grant } = useRoom();
  const hosts = grant?.canPublish ? [me, ...participants] : participants;

  return (
    <div>
      <LSControls onSwitchRole={onSwitchRole} />
      {hosts.map((participant) => (
        <Participant participant={participant} key={participant.id} />
      ))}
    </div>
  );
}

// Component to render a participant's video; the call's sound plays by itself
function Participant({ participant }) {
  const { name, cameras, microphones } = useParticipant(participant);
  const cameraOn = cameras.some((camera) => camera.on);
  const micOn = microphones.some((microphone) => microphone.on);

  return (
    <div>
      <p>
        {name} | Webcam: {cameraOn ? "ON" : "OFF"} | Mic:{" "}
        {micOn ? "ON" : "OFF"}
      </p>
      {cameraOn && (
        <VideoView
          participant={participant}
          style={{ height: "200px", width: "300px" }}
        />
      )}
    </div>
  );
}

// Component for managing stream controls
function LSControls({ onSwitchRole }) {
  const { leave, grant } = useRoom();
  const { cameras, microphones, setCamera, setMic } = useMe();
  const canPublish = grant?.canPublish;
  const canSwitch = canPublish || tokenAllowsPublishing(authToken);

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

  return (
    <div className="controls">
      {/* Button to leave the room */}
      <button onClick={() => leave()}>Leave</button>

      {/* Show mic and webcam toggles if the token can publish */}
      {canPublish && (
        <>
          <button onClick={handleToggleMic}>Toggle Mic</button>
          <button onClick={handleToggleWebcam}>Toggle Camera</button>
        </>
      )}

      {/* Button to switch between Host and Audience */}
      <button disabled={!canSwitch} onClick={onSwitchRole}>
        {canPublish ? "Switch to Audience" : "Switch to Host"}
      </button>
    </div>
  );
}

// Main App Component - Handles the app flow and live stream lifecycle
function App() {
  const [roomId, setRoomId] = useState(null); // Holds the current room ID
  const [role, setRole] = useState("host"); // The role picks the token (host or audience)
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

  const initializeRoom = async (id, nextRole) => {
    if (!(nextRole === "host" ? authToken : audienceToken)) {
      console.error("PLEASE PROVIDE TOKEN IN API.js FROM app.videosdk.live");
      return;
    }
    try {
      // Creates a new room if no ID is provided or uses the given room ID
      const newRoomId = id || (await createRoom({ token: authToken }));
      setRole(nextRole);
      setRoomId(newRoomId);
    } catch (error) {
      console.error("Failed to create room", error.message);
    }
  };

  const onRoomLeave = () => setRoomId(null); // Resets the room state on leave

  return token && roomId ? (
    // Provides the room context to the application
    <RoomProvider
      roomId={roomId}
      token={token}
      name="John Doe" // Default participant name
      micEnabled={role === "host"}
      cameraEnabled={role === "host"}
      roomOptions={{
        autoSubscribe: true,
        defaultReceiveQuality: "high",
        eventsFrom: ["who_can_publish"], // only the people who can publish are listed
      }}
    >
      {/* Renders the live stream container if a room is active */}
      <LSContainer
        roomId={roomId}
        role={role}
        setRole={setRole}
        onLeave={onRoomLeave}
      />
    </RoomProvider>
  ) : (
    // Renders the join view if no room is active
    <JoinView initializeRoom={initializeRoom} />
  );
}

export default App;
