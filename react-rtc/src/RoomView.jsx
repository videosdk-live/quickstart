import { useRef, useState } from "react";
import { useMe, useRoom } from "@videosdk.live/react-sdk";
import { ParticipantView } from "./ParticipantView";

export function RoomView(props) {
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

    // Step 2: Turn on the camera and mic
    // Each on its own, so a blocked camera or mic never stops the join.
    await setCamera(true).catch((error) =>
      console.error("Failed to turn on webcam", error.code)
    );
    await setMic(true).catch((error) =>
      console.error("Failed to turn on mic", error.code)
    );

    // Step 3: Join the room
    try {
      await join();
    } catch (error) {
      console.error("Failed to join room", error.code);
      await turnOffCameraAndMic();
    }
    setJoining(false);
  };

  // A failed join has no room to leave, so turn off what Step 2 turned on.
  const turnOffCameraAndMic = async () => {
    await setCamera(false).catch((error) =>
      console.error("Failed to turn off webcam", error.code)
    );
    await setMic(false).catch((error) =>
      console.error("Failed to turn off mic", error.code)
    );
  };

  // Step 6: Leave the room
  // leave() also turns off the camera, mic and everything else the call opened.
  const leaveRoom = async () => {
    // The Leave button and onRoomLeft both get here; run once.
    if (leaving.current) return;
    leaving.current = true;
    await leave();
    props.onRoomLeave();
  };

  return (
    <div className="container">
      <h3>Room Id: {props.roomId}</h3>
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

function Controls({ onLeave }) {
  const { cameras, microphones, setCamera, setMic } = useMe();
  // The token's grant decides which controls you get
  const { grant } = useRoom();

  // Step 5: Toggle the mic and camera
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
      {grant?.canPublish && (
        <>
          <button onClick={handleToggleMic}>toggleMic</button>
          <button onClick={handleToggleWebcam}>toggleWebcam</button>
        </>
      )}
    </div>
  );
}
