// Generate your tokens at https://app.videosdk.live/api-keys and paste them below.
// The host token needs canPublish and canSubscribe.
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
