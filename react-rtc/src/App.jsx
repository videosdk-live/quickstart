import "./App.css";
import { useState } from "react";
import { RoomProvider } from "@videosdk.live/react-sdk";
import { authToken, createRoom } from "./APIService";
import { JoinScreen } from "./JoinScreen";
import { RoomView } from "./RoomView";

function App() {
  const [roomId, setRoomId] = useState(null);

  const getRoomAndToken = async (id) => {
    if (!authToken) {
      console.error("PLEASE PROVIDE TOKEN IN APIService.js FROM app.videosdk.live");
      return;
    }
    // Step 1: Create a room
    // No Room Id entered: create a new room.
    const roomId = id ? id : await createRoom({ token: authToken });
    setRoomId(roomId);
  };

  const onRoomLeave = () => {
    setRoomId(null);
  };

  return authToken && roomId ? (
    // join() from useRoom sets this name, then joins this room with these options.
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
