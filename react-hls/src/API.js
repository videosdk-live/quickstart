// Generate your tokens at https://app.videosdk.live/api-keys and paste them below.
// The host token needs canPublish, canSubscribe and canToggleHls.
// Add canModerateMedia to pin the host in the live stream's layout.
export const authToken = "";
// The audience token needs canSubscribe only.
export const audienceToken = "";

// Reads canPublish from the token's grant before joining; a token that cannot be read is left for join() to refuse.
export const tokenAllowsPublishing = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).grant.canPublish === true;
  } catch {
    return token !== "";
  }
};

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

export const captureHLSThumbnail = async ({ roomId, token }) => {
  try {
    const res = await fetch(`https://api.videosdk.live/v2/hls/capture`, {
      method: "POST",
      headers: {
        authorization: `${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ roomId: roomId }),
    });

    if (!res.ok) {
      throw new Error(`Failed to capture HLS thumbnail: ${res.status}`);
    }

    return await res.json();
  } catch (error) {
    console.error("captureHLSThumbnail failed", error);
    throw error;
  }
};
