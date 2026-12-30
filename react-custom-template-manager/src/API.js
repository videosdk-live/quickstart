// Generate your tokens at https://app.videosdk.live/api-keys and paste them below.
// The host token needs canPublish, canSubscribe and canToggleHls.
// Add canModerateMedia to pin the host in the live stream's layout.
export const authToken = "";
// The viewer token needs canSubscribe only.
export const viewerToken = "";

// API call to create room
export const createRoom = async ({ token }) => {
  try {
    const res = await fetch(`https://api.videosdk.live/v2/rooms`, {
      method: "POST",
      headers: {
        authorization: `${token}`,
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
