// Generate your tokens at https://app.videosdk.live/api-keys and paste them below.
// The host token needs canPublish and canSubscribe.
export const authToken = "";
// The audience token needs canSubscribe only.
export const audienceToken = "";

// API call to create stream
export const createStream = async ({ token }) => {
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
      throw new Error(`Failed to create stream: ${res.status}`);
    }

    //Destructuring the streamId from the response
    const { roomId: streamId } = await res.json();
    return streamId;
  } catch (error) {
    console.error("createStream failed", error);
    throw error;
  }
};
