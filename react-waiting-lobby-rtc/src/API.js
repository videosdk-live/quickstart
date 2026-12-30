// Generate two tokens at https://app.videosdk.live/api-keys and paste them below.
// hostToken joins at once and lets guests in: it needs canJoinDirectly, canModerateLobby,
// canPublish and canSubscribe.
export const hostToken = "";
// guestToken waits in the lobby: it needs canPublish and canSubscribe, without canJoinDirectly.
export const guestToken = "";

// API call to create room
export const createRoom = async ({ token }) => {
  try {
    const res = await fetch(`https://api.videosdk.live/v2/rooms`, {
      method: "POST",
      headers: {
        authorization: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });

    if (!res.ok) {
      throw new Error(`Failed to create room: ${res.status}`);
    }

    const { roomId } = await res.json();
    return roomId;
  } catch (error) {
    console.error("createRoom failed", error);
    throw error;
  }
};
