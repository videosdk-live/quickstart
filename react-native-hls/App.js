import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  Text,
  TextInput,
  View,
  FlatList,
} from 'react-native';
import {
  RoomProvider,
  useRoom,
  useParticipant,
  useMe,
  useDevices,
  VideoView,
  VideoSDK,
} from '@videosdk.live/react-native-sdk';
import Clipboard from '@react-native-clipboard/clipboard';
import {
  createMeeting,
  authToken,
  audienceToken,
  tokenAllowsPublishing,
} from './api';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Video from 'react-native-video';

// Responsible for either schedule new meeting or to join existing meeting as a host or as a viewer.
function JoinScreen({ getMeetingAndToken }) {
  const [meetingVal, setMeetingVal] = useState('');

  const canHost = tokenAllowsPublishing(authToken);

  const JoinButton = ({ value, onPress, disabled }) => {
    return (
      <TouchableOpacity
        disabled={disabled}
        style={{
          opacity: disabled ? 0.4 : 1,
          backgroundColor: '#1178F8',
          padding: 12,
          marginVertical: 8,
          borderRadius: 6,
        }}
        onPress={onPress}
      >
        <Text style={{ color: 'white', alignSelf: 'center', fontSize: 18 }}>
          {value}
        </Text>
      </TouchableOpacity>
    );
  };
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: 'black',
        justifyContent: 'center',
        paddingHorizontal: 6 * 10,
      }}
    >
      <TextInput
        value={meetingVal}
        onChangeText={setMeetingVal}
        placeholder={'XXXX-XXXX-XXXX'}
        placeholderTextColor={'grey'}
        style={{
          padding: 12,
          borderWidth: 1,
          borderColor: 'white',
          borderRadius: 6,
          color: 'white',
          marginBottom: 16,
        }}
      />
      <JoinButton
        onPress={() => {
          getMeetingAndToken(meetingVal, 'host');
        }}
        value={'Join as Host'}
        disabled={!canHost}
      />
      <JoinButton
        onPress={() => {
          getMeetingAndToken(meetingVal, 'viewer');
        }}
        value={'Join as Viewer'}
      />
      <Text
        style={{
          alignSelf: 'center',
          fontSize: 22,
          marginVertical: 16,
          fontStyle: 'italic',
          color: 'grey',
        }}
      >
        ---------- OR ----------
      </Text>

      <JoinButton
        onPress={() => {
          getMeetingAndToken(null, 'host');
        }}
        value={'Create Studio Room'}
        disabled={!canHost}
      />
    </SafeAreaView>
  );
}

// Responsible for managing participant video stream
function ParticipantView({ participant }) {
  const { cameras } = useParticipant(participant);
  return cameras.some(camera => camera.on) ? (
    <VideoView
      participant={participant}
      scaleType={'fill'}
      style={{
        height: 300,
        marginVertical: 8,
        marginHorizontal: 8,
      }}
    />
  ) : (
    <View
      style={{
        backgroundColor: 'grey',
        height: 300,
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 8,
        marginHorizontal: 8,
      }}
    >
      <Text style={{ fontSize: 16 }}>NO MEDIA</Text>
    </View>
  );
}

// Responsible for managing meeting controls such as toggle mic / webcam and leave
function Controls() {
  const { cameras, microphones, setCamera, setMic } = useMe();
  const { grant, hls, startHls, stopHls } = useRoom();

  // Log why HLS failed after it was accepted
  useEffect(() => {
    if (hls?.type === 'failed') {
      console.error('HLS failed', hls.error.code);
    }
  }, [hls]);

  const _handleHLS = async () => {
    try {
      if (!hls || hls.type === 'idle' || hls.type === 'failed') {
        await startHls({
          layout: {
            type: 'grid',
            priority: 'pin',
            gridSize: 4,
          },
          theme: 'dark',
          orientation: 'portrait',
        });
      } else if (hls.type === 'live') {
        await stopHls();
      }
    } catch (error) {
      console.error('Failed to toggle HLS', error.code);
    }
  };

  const handleToggleWebcam = async () => {
    try {
      await setCamera(!cameras.some(camera => camera.on));
    } catch (error) {
      console.error('Failed to toggle webcam', error.code);
    }
  };

  const handleToggleMic = async () => {
    try {
      await setMic(!microphones.some(microphone => microphone.on));
    } catch (error) {
      console.error('Failed to toggle mic', error.code);
    }
  };

  return (
    <View
      style={{
        padding: 24,
        flexDirection: 'row',
        justifyContent: 'space-between',
      }}
    >
      {grant?.canPublish && (
        <>
          <Button
            onPress={handleToggleWebcam}
            buttonText={'Toggle Webcam'}
            backgroundColor={'#1178F8'}
          />
          <Button
            onPress={handleToggleMic}
            buttonText={'Toggle Mic'}
            backgroundColor={'#1178F8'}
          />
        </>
      )}
      {!grant?.canToggleHls ? null : hls?.type === 'starting' ||
        hls?.type === 'live' ||
        hls?.type === 'stopping' ? (
        <Button
          onPress={_handleHLS}
          buttonText={
            hls.type === 'stopping'
              ? `Live Stopping`
              : hls.type === 'starting'
              ? `Loading...`
              : hls.playable
              ? `Stop Live`
              : `Live Starting`
          }
          backgroundColor={'#FF5D5D'}
        />
      ) : (
        <Button
          onPress={_handleHLS}
          buttonText={`Go Live`}
          backgroundColor={'#1178F8'}
        />
      )}
    </View>
  );
}

// Responsible for Speaker side view, which contains Meeting Controls(toggle mic/webcam & leave) and Participant list
function SpeakerView() {
  const { me } = useMe();
  // Only the people who can publish are listed, because of `eventsFrom`
  const { participants } = useRoom();
  const speakers = [me, ...participants];

  return (
    <SafeAreaView style={{ backgroundColor: 'black', flex: 1 }}>
      {/* Render Header for copy room id and leave room*/}
      <HeaderView />

      {/* Render Participant List */}
      <FlatList
        data={speakers}
        renderItem={({ item }) => {
          return <ParticipantView participant={item} />;
        }}
      />

      {/* Render Controls */}
      <Controls />
    </SafeAreaView>
  );
}

function HeaderView() {
  const { id, grant, hls, stopHls, leave } = useRoom();

  // A host stops the live stream before leaving
  const handleLeave = async () => {
    if (
      grant?.canToggleHls &&
      (hls?.type === 'starting' || hls?.type === 'live')
    ) {
      try {
        await stopHls();
      } catch (error) {
        console.error('Failed to stop HLS', error.code);
      }
    }
    await leave();
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        marginTop: 12,
        justifyContent: 'space-evenly',
        alignItems: 'center',
      }}
    >
      <Text style={{ fontSize: 24, color: 'white' }}>{id}</Text>
      <Button
        btnStyle={{
          borderWidth: 1,
          borderColor: 'white',
        }}
        onPress={() => {
          Clipboard.setString(id);
          alert('Room Id copied successfully');
        }}
        buttonText={'Copy Room Id'}
        backgroundColor={'transparent'}
      />
      <Button
        onPress={handleLeave}
        buttonText={'Leave'}
        backgroundColor={'#FF0000'}
      />
    </View>
  );
}

// Responsible for Viewer side view, which contains video player for streaming HLS
function ViewerView() {
  const { grant, hls } = useRoom();
  const playbackUrl =
    hls?.type === 'live' && hls.playable ? hls.urls?.playbackUrl : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'black' }}>
      {/* Render Header for copy room id and leave room*/}
      <HeaderView />

      {playbackUrl ? (
        <>
          {/* Render VideoPlayer that will play `playbackUrl`*/}
          <Video
            controls={true}
            source={{ uri: playbackUrl }}
            resizeMode={'contain'}
            style={{ flex: 1, backgroundColor: 'black' }}
            onError={e => console.log('error', e)}
          />
        </>
      ) : (
        <SafeAreaView
          style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
        >
          <Text style={{ fontSize: 20, color: 'white' }}>
            HLS is not started yet or is stopped
          </Text>
        </SafeAreaView>
      )}

      {/* A token that can toggle HLS gets the Go Live control */}
      {grant?.canToggleHls && <Controls />}
    </SafeAreaView>
  );
}

// Responsible for managing two view (Speaker & Viewer) based on the token's grant
function Container({ role, onLeave }) {
  const { join, grant } = useRoom();
  const { requestPermissions } = useDevices();
  const { pin } = useMe({ onRoomLeft: onLeave });
  const canPublish = grant?.canPublish;

  // Pin yourself once you join as a host, if your token lets you pin
  const canPin = canPublish && grant?.canModerateMedia;
  useEffect(() => {
    if (canPin) {
      pin().catch(error => {
        console.error('Failed to pin the local participant', error.code);
      });
    }
  }, [canPin, pin]);

  const handleJoin = async () => {
    try {
      if (role === 'host') {
        await requestPermissions(['camera', 'microphone']);
      }
      await join();
    } catch (error) {
      console.error('Failed to join room', error.code);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {grant?.canPublish ? (
        <SpeakerView />
      ) : grant ? (
        <ViewerView />
      ) : (
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'black',
          }}
        >
          <Text style={{ fontSize: 20, color: 'white' }}>
            Press Join button to enter studio.
          </Text>
          <Button
            btnStyle={{
              marginTop: 8,
              paddingHorizontal: 22,
              padding: 12,
              borderWidth: 1,
              borderColor: 'white',
              borderRadius: 8,
            }}
            buttonText={'Join'}
            onPress={handleJoin}
          />
        </View>
      )}
    </View>
  );
}

// Common Component which will also be used in Controls Component
const Button = ({ onPress, buttonText, backgroundColor, btnStyle }) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        ...btnStyle,
        backgroundColor: backgroundColor,
        padding: 10,
        borderRadius: 8,
      }}
    >
      <Text style={{ color: 'white', fontSize: 12 }}>{buttonText}</Text>
    </TouchableOpacity>
  );
};

function AppContent() {
  const [meetingId, setMeetingId] = useState(null);

  // The role picks the token, and the token's grant decides what you may do
  const [role, setRole] = useState('host');
  const token = role === 'host' ? authToken : audienceToken;

  // Failures with no call to reject, such as a camera that would not start
  useEffect(
    () =>
      VideoSDK.errors.subscribe(({ error }) => {
        console.error('VideoSDK error', error.code);
      }),
    [],
  );

  //Getting MeetingId from the API we created earlier
  const getMeetingAndToken = async (id, nextRole) => {
    if (!(nextRole === 'host' ? authToken : audienceToken)) {
      console.error('PLEASE PROVIDE TOKEN IN api.js FROM app.videosdk.live');
      return;
    }
    try {
      const newMeetingId =
        id == null ? await createMeeting({ token: authToken }) : id;
      setRole(nextRole);
      setMeetingId(newMeetingId);
    } catch (error) {
      console.error('Failed to create room', error.message);
    }
  };

  return token && meetingId ? (
    <RoomProvider
      roomId={meetingId}
      token={token}
      name="Ahmed"
      micEnabled={role === 'host'}
      cameraEnabled={role === 'host'}
      roomOptions={{
        // A viewer watches the HLS stream, so it subscribes to nobody
        autoSubscribe: role === 'host',
        eventsFrom: ['who_can_publish'],
      }}
    >
      <Container role={role} onLeave={() => setMeetingId(null)} />
    </RoomProvider>
  ) : (
    <JoinScreen getMeetingAndToken={getMeetingAndToken} />
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}
export default App;
