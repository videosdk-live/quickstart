import { useRef, useState } from "react";
import { useMe, useRoom } from "@videosdk.live/react-sdk";
import { ParticipantView } from "./ParticipantView";

function Controls({ onLeave }) {
  const { camera, mic, setCamera, setMic } = useMe();

  // Step 5: Toggle the mic and camera
  // Only live counts as on, so a muted or frozen mic or camera turns back on.
  const handleToggleMic = () =>
    setMic(mic !== "live").catch((error) =>
      console.error("Failed to toggle mic", error.code)
    );

  const handleToggleWebcam = () =>
    setCamera(camera !== "live").catch((error) =>
      console.error("Failed to toggle webcam", error.code)
    );

  return (
    <div>
      <button onClick={onLeave}>Leave</button>
      <button onClick={handleToggleMic}>toggleMic</button>
      <button onClick={handleToggleWebcam}>toggleWebcam</button>
    </div>
  );
}

export function RoomView(props) {
  const [joining, setJoining] = useState(false);
  const leaving = useRef(false);
  const { me, setCamera, setMic } = useMe();
  // participants is everyone else; you get the first tile.
  // A host removing you ends the call the same way as the Leave button.
  const { room, participants, join, leave } = useRoom({
    onRoomLeft: () => leaveRoom(),
  });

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
    // releaseOnMute closes the mic instead of only muting it.
    await setMic(false, { releaseOnMute: true }).catch((error) =>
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
          {[me, ...participants].map((participant) => (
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
