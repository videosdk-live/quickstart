import { VideoView, useParticipant } from "@videosdk.live/react-sdk";

// Step 4: Show the participants
export function ParticipantView({ participant }) {
  const { name, camera, mic } = useParticipant(participant);

  return (
    <div>
      <p>
        Participant: {name} | Webcam: {camera === "live" ? "ON" : "OFF"} | Mic:{" "}
        {mic === "live" ? "ON" : "OFF"}
      </p>
      {/* Hidden only while the camera is off or muted: hiding stops the video, and paused or frozen video comes back by itself */}
      <VideoView
        participant={participant}
        style={{
          height: "200px",
          width: "300px",
          display: camera === "off" || camera === "muted" ? "none" : undefined,
        }}
      />
    </div>
  );
}
