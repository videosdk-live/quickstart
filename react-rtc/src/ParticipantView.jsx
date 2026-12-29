import { VideoView, useParticipant } from "@videosdk.live/react-sdk";

// Step 4: Show the participants
export function ParticipantView({ participant }) {
  const { name, cameras, microphones } = useParticipant(participant);
  const cameraOn = cameras.some((camera) => camera.on);
  const micOn = microphones.some((microphone) => microphone.on);

  return (
    <div>
      <p>
        Participant: {name} | Webcam: {cameraOn ? "ON" : "OFF"} | Mic:{" "}
        {micOn ? "ON" : "OFF"}
      </p>
      {/* Hidden only while the camera is off: hiding stops the video. The call's sound plays by itself. */}
      <VideoView
        participant={participant}
        style={{
          height: "200px",
          width: "300px",
          display: cameraOn ? undefined : "none",
        }}
      />
    </div>
  );
}
