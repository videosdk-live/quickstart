export const authToken = "VIDEOSDK_TOKEN";

// API call to create room
export const createRoom = async () => {
  const res = await fetch(`https://api.videosdk.live/v2/rooms`, {
    method: "POST",
    headers: {
      authorization: `${authToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });

  if (!res.ok) {
    throw new Error(`Failed to create room: ${res.status}`);
  }

  const { roomId } = await res.json();
  return roomId;
};
