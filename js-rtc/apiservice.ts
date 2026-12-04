// Step 1: Create a room
// Calls the VideoSDK REST API with your token and returns the new room's ID.
export async function createRoom(token: string): Promise<string> {
  const response = await fetch("https://api.videosdk.live/v2/rooms", {
    method: "POST",
    headers: { Authorization: token, "Content-Type": "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Failed to create room: ${response.status}`);
  }
  const { roomId }: { roomId: string } = await response.json();
  return roomId;
}
