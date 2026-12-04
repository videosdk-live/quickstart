import { useState } from "react";

export function JoinScreen({ getRoomAndToken }) {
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
