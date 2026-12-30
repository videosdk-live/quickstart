import "./App.css";
import React, { useEffect, useRef, useState } from "react";
import {
  RoomProvider,
  VideoView,
  useMe,
  useParticipant,
  useRoom,
} from "@videosdk.live/react-sdk";
import { createRoom, hostToken, guestToken } from "./API";

function JoinScreen({ getRoomAndToken }) {
  const [roomId, setRoomId] = useState("");
  const onClick = async () => {
    await getRoomAndToken(roomId);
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
      {/* The call's sound plays by itself. */}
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

function Controls({ onLeave }) {
  const { cameras, microphones, setCamera, setMic } = useMe();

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
    <div>
      <button onClick={onLeave}>Leave</button>
      <button onClick={handleToggleMic}>toggleMic</button>
      <button onClick={handleToggleWebcam}>toggleWebcam</button>
    </div>
  );
}

// Someone waiting in the lobby, with the host's two answers
function LobbyRequest({ participant }) {
  const { name } = useParticipant(participant);
  const { moderation } = useRoom();

  const handleAllow = async () => {
    try {
      await moderation.admit(participant);
    } catch (error) {
      console.error("Failed to allow participant", error.code);
    }
  };
  const handleDeny = async () => {
    try {
      await moderation.deny(participant);
    } catch (error) {
      console.error("Failed to deny participant", error.code);
    }
  };

  return (
    <div>
      <p>{name} wants to join the room</p>
      <button onClick={handleAllow}>Allow</button>
      <button onClick={handleDeny} style={{ marginLeft: 8 }}>
        Deny
      </button>
    </div>
  );
}

function RoomView({ roomId, onRoomLeave }) {
  const [waiting, setWaiting] = useState(false);
  const started = useRef(false);
  const { me, setCamera, setMic } = useMe({
    onLobbyEntered: () => setWaiting(true),
    onRoomLeft: () => onRoomLeave(),
  });
  const { room, participants, lobby, join, leave } = useRoom();

  // Joins once, as soon as the role is picked
  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const joinRoom = async () => {
      // Each on its own, so a blocked camera or mic never stops the join.
      await setCamera(true).catch((error) =>
        console.error("Failed to turn on webcam", error.code)
      );
      await setMic(true).catch((error) =>
        console.error("Failed to turn on mic", error.code)
      );
      try {
        // A guest's join waits here until a host answers
        await join();
      } catch (error) {
        // ENTRY_DENIED: the host turned you away
        console.error("Failed to join room", error.code);
        await setCamera(false).catch(() => {});
        await setMic(false).catch(() => {});
        onRoomLeave();
      }
    };
    joinRoom();
  }, [join, onRoomLeave, setCamera, setMic]);

  return (
    <div className="container">
      <h3>Room Id: {roomId}</h3>
      {room ? (
        <div>
          <Controls onLeave={leave} />
          {lobby.map((participant) => (
            <LobbyRequest participant={participant} key={participant.id} />
          ))}
          {[me, ...participants].map((participant) => (
            <ParticipantView participant={participant} key={participant.id} />
          ))}
        </div>
      ) : (
        <p>
          {waiting ? "Waiting for the host to let you in..." : "Joining the room..."}
        </p>
      )}
    </div>
  );
}

function App() {
  const [roomId, setRoomId] = useState(null);
  // The token you join with: the host's or the guest's
  const [token, setToken] = useState(null);

  const getRoomAndToken = async (id) => {
    try {
      setRoomId(id ? id : await createRoom({ token: hostToken }));
    } catch (error) {
      console.error("Failed to create room", error.message);
    }
  };

  const onRoomLeave = () => {
    setToken(null);
    setRoomId(null);
  };

  if (!roomId) return <JoinScreen getRoomAndToken={getRoomAndToken} />;

  if (!token) {
    return (
      <div className="container">
        <h3>Room Id: {roomId}</h3>
        <button onClick={() => setToken(hostToken)}>Join As a Host</button>
        <button onClick={() => setToken(guestToken)} style={{ marginLeft: 8 }}>
          Join As a Guest
        </button>
      </div>
    );
  }

  return (
    <RoomProvider
      roomId={roomId}
      token={token}
      name="C.V. Raman"
      roomOptions={{ autoSubscribe: true }}
    >
      <RoomView roomId={roomId} onRoomLeave={onRoomLeave} />
    </RoomProvider>
  );
}

export default App;
