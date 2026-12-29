// Reads canPublish from the token's grant before joining; a token that cannot be read is left for join() to refuse.
export function tokenAllowsPublishing(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).grant.canPublish === true;
  } catch {
    return token !== "";
  }
}

// Calls the VideoSDK REST API with your token and returns the new room's ID.
export async function createRoom(token) {
  const response = await fetch("https://api.videosdk.live/v2/rooms", {
    method: "POST",
    headers: { Authorization: token, "Content-Type": "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Failed to create room: ${response.status}`);
  }
  const { roomId } = await response.json();
  return roomId;
}
