// Generate your token at https://app.videosdk.live/api-keys and paste it below.
export const authToken: string = "";

// API call to create room
export const createRoom = async ({ token }: { token: string }) => {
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

    const { roomId }: { roomId: string } = await res.json();
    return roomId;
  } catch (error) {
    console.error("createRoom failed", error);
    throw error;
  }
};
