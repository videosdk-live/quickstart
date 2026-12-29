import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  FlatList,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  RoomProvider,
  useRoom,
  useParticipant,
  useMe,
  useDevices,
  VideoView,
  VideoSDK,
} from "@videosdk.live/react-native-sdk";
import {
  authToken,
  audienceToken,
  createStream,
  tokenAllowsPublishing,
} from "./api";

// Join Screen - Handles joining or creating a live stream
function JoinView({ initializeStream }) {
  const [streamId, setStreamId] = useState("");

  // Picks the role (host or audience) and initializes the stream
  const handleAction = (role) => initializeStream(streamId, role);
  const canHost = tokenAllowsPublishing(authToken);

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        style={[styles.button, !canHost && styles.disabled]}
        disabled={!canHost}
        onPress={() => handleAction("host")}
      >
        <Text style={styles.buttonText}>Create Live Stream as Host</Text>
      </TouchableOpacity>
      <Text style={styles.separatorText}>---------- OR ----------</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter Stream Id"
        onChangeText={setStreamId}
      />
      <TouchableOpacity
        style={[styles.button, !canHost && styles.disabled]}
        disabled={!canHost}
        onPress={() => handleAction("host")}
      >
        <Text style={styles.buttonText}>Join as Host</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.button}
        onPress={() => handleAction("audience")}
      >
        <Text style={styles.buttonText}>Join as Audience</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

// Component to manage live stream container and session joining
function LSContainer({ streamId, role, setRole, onLeave }) {
  // `grant` is set once you are in the stream
  const { id, grant, join, leave } = useRoom();
  const { requestPermissions } = useDevices();
  // True while "Switch to Host" / "Switch to Audience" leaves and rejoins
  const switching = useRef(false);
  const { setId } = useMe({
    onRoomLeft: () => {
      if (!switching.current) onLeave();
    },
  });

  const handleJoin = async () => {
    try {
      if (role === "host") {
        await requestPermissions(["camera", "microphone"]);
      }
      await join();
    } catch (error) {
      console.error("Failed to join stream", error.code);
    }
  };

  // Leaves, then the effect below rejoins with the other role's token
  const handleSwitchRole = async () => {
    const nextRole = grant?.canPublish ? "audience" : "host";
    if (!(nextRole === "host" ? authToken : audienceToken)) {
      console.error("PLEASE PROVIDE TOKEN IN api.js FROM app.videosdk.live");
      return;
    }
    switching.current = true;
    setRole(nextRole);
    await leave();
  };

  useEffect(() => {
    if (!switching.current || id !== null) return;
    switching.current = false;
    const rejoin = async () => {
      try {
        // A new id, so the rejoin takes the new token's grant
        await setId(Math.random().toString(36).slice(2, 10));
      } catch (error) {
        console.error("Failed to set the participant id", error.code);
      }
      await handleJoin();
    };
    rejoin();
  }, [id, role]);

  return (
    <SafeAreaView style={styles.container}>
      {streamId ? (
        <Text style={{ fontSize: 18, padding: 12 }}>Stream Id :{streamId}</Text>
      ) : null}
      {/* Show the stream view if joined, otherwise display the "Join Stream" button */}
      {grant ? (
        <StreamView onSwitchRole={handleSwitchRole} />
      ) : (
        <TouchableOpacity style={styles.button} onPress={handleJoin}>
          <Text style={styles.buttonText}>Join Stream</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

// Component to display the live stream view
function StreamView({ onSwitchRole }) {
  const { me } = useMe();
  // Only the people who can publish are listed, because of `eventsFrom`
  const { participants, grant } = useRoom();
  const hosts = grant?.canPublish ? [me, ...participants] : participants;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={hosts}
        renderItem={({ item }) => {
          return <Participant participant={item} />;
        }}
      />
      <LSControls onSwitchRole={onSwitchRole} />
    </View>
  );
}

// Component to render video streams for a participant
function Participant({ participant }) {
  const { cameras } = useParticipant(participant);

  return cameras.some((camera) => camera.on) ? (
    <VideoView
      participant={participant}
      scaleType={"fill"}
      style={{
        height: 300,
        marginVertical: 8,
        marginHorizontal: 8,
      }}
    />
  ) : (
    <View style={styles.noMedia}>
      <Text style={styles.noMediaText}>NO MEDIA</Text>
    </View>
  );
}

// Component for managing stream controls
function LSControls({ onSwitchRole }) {
  const { leave, grant } = useRoom();
  const { cameras, microphones, setCamera, setMic } = useMe();
  const canPublish = grant?.canPublish;
  const canSwitch = canPublish || tokenAllowsPublishing(authToken);

  const handleToggleMic = async () => {
    try {
      await setMic(!microphones.some((microphone) => microphone.on));
    } catch (error) {
      console.error("Failed to toggle mic", error.code);
    }
  };

  const handleToggleWebcam = async () => {
    try {
      await setCamera(!cameras.some((camera) => camera.on));
    } catch (error) {
      console.error("Failed to toggle webcam", error.code);
    }
  };

  return (
    <View style={styles.controls}>
      <TouchableOpacity style={styles.button} onPress={() => leave()}>
        <Text style={styles.buttonText}>Leave</Text>
      </TouchableOpacity>
      {canPublish && (
        <>
          <TouchableOpacity style={styles.button} onPress={handleToggleMic}>
            <Text style={styles.buttonText}>Toggle Mic</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={handleToggleWebcam}>
            <Text style={styles.buttonText}>Toggle Camera</Text>
          </TouchableOpacity>
        </>
      )}
      <TouchableOpacity
        style={[styles.button, !canSwitch && styles.disabled]}
        disabled={!canSwitch}
        onPress={onSwitchRole}
      >
        <Text style={styles.buttonText}>
          {canPublish ? "Switch to Audience" : "Switch to Host"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// Main App Component - Handles the app flow and stream lifecycle
function AppContent() {
  const [streamId, setStreamId] = useState(null); // Holds the current stream ID
  const [role, setRole] = useState("host"); // The role picks the token (host or audience)
  const token = role === "host" ? authToken : audienceToken;

  // Failures with no call to reject, such as a camera that would not start
  useEffect(
    () =>
      VideoSDK.errors.subscribe(({ error }) => {
        Alert.alert("Error", error.code);
      }),
    [],
  );

  const initializeStream = async (id, nextRole) => {
    if (!(nextRole === "host" ? authToken : audienceToken)) {
      console.error("PLEASE PROVIDE TOKEN IN api.js FROM app.videosdk.live");
      return;
    }
    try {
      // Creates a new stream if no ID is provided or uses the given stream ID
      const newStreamId = id || (await createStream({ token: authToken }));
      setRole(nextRole);
      setStreamId(newStreamId);
    } catch (error) {
      console.error("Failed to create stream", error.message);
    }
  };

  const onStreamLeave = () => setStreamId(null); // Resets the stream state on leave

  return token && streamId ? (
    <RoomProvider
      roomId={streamId}
      token={token}
      name="John Doe" // Default participant name
      micEnabled={role === "host"}
      cameraEnabled={role === "host"}
      roomOptions={{
        autoSubscribe: true,
        defaultReceiveQuality: "high",
        eventsFrom: ["who_can_publish"], // only the people who can publish are listed
      }}
    >
      {/* Renders the live stream container if a stream is active */}
      <LSContainer
        streamId={streamId}
        role={role}
        setRole={setRole}
        onLeave={onStreamLeave}
      />
    </RoomProvider>
  ) : (
    // Renders the join view if no stream is active
    <JoinView initializeStream={initializeStream} />
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F6FF",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  button: {
    backgroundColor: "#1178F8",
    padding: 12,
    marginTop: 14,
    borderRadius: 6,
    alignItems: "center",
  },
  disabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "white",
    fontSize: 16,
  },
  input: {
    padding: 12,
    borderWidth: 1,
    borderRadius: 6,
    fontStyle: "italic",
    marginVertical: 10,
  },
  controls: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginVertical: 16,
    flexWrap: "wrap",
  },
  noMedia: {
    backgroundColor: "grey",
    height: 300,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 8,
    marginHorizontal: 8,
  },
  noMediaText: {
    fontSize: 16,
  },
  separatorText: {
    alignSelf: "center",
    fontSize: 22,
    marginVertical: 16,
    fontStyle: "italic",
    color: "grey",
  },
});

export default App;
