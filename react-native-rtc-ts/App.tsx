import React, {useState} from 'react';
import {
  TouchableOpacity,
  Text,
  TextInput,
  View,
  FlatList,
  StyleSheet,
  type ListRenderItemInfo,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {
  RoomProvider,
  useRoom,
  useParticipant,
  useMe,
  useDevices,
  VideoView,
  Constants,
  type AgentParticipant,
  type LocalParticipant,
  type RemoteParticipant,
} from '@videosdk.live/react-native-sdk';
import {createMeeting, token} from './api';

type Participant = LocalParticipant | RemoteParticipant | AgentParticipant;

const showError = (message: string, error: unknown) =>
  console.error(message, error);

function JoinScreen({
  getMeetingId,
}: {
  getMeetingId: (meetingId?: string) => void;
}) {
  const [meetingVal, setMeetingVal] = useState('');
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: '#F6F6FF',
        justifyContent: 'center',
        paddingHorizontal: 6 * 10,
      }}>
      <TouchableOpacity
        onPress={() => {
          getMeetingId();
        }}
        style={{backgroundColor: '#1178F8', padding: 12, borderRadius: 6}}>
        <Text style={{color: 'white', alignSelf: 'center', fontSize: 18}}>
          Create Meeting
        </Text>
      </TouchableOpacity>

      <Text
        style={{
          alignSelf: 'center',
          fontSize: 22,
          marginVertical: 16,
          fontStyle: 'italic',
          color: 'grey',
        }}>
        ---------- OR ----------
      </Text>
      <TextInput
        value={meetingVal}
        onChangeText={setMeetingVal}
        placeholder={'XXXX-XXXX-XXXX'}
        style={{
          padding: 12,
          borderWidth: 1,
          borderRadius: 6,
          fontStyle: 'italic',
        }}
      />
      <TouchableOpacity
        style={{
          backgroundColor: '#1178F8',
          padding: 12,
          marginTop: 14,
          borderRadius: 6,
        }}
        onPress={() => {
          getMeetingId(meetingVal);
        }}>
        <Text style={{color: 'white', alignSelf: 'center', fontSize: 18}}>
          Join Meeting
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const Button = ({
  onPress,
  buttonText,
  backgroundColor,
  disabled,
}: {
  onPress: () => void;
  buttonText: string;
  backgroundColor: string;
  disabled?: boolean;
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={{
        backgroundColor: backgroundColor,
        opacity: disabled ? 0.4 : 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 12,
        borderRadius: 4,
      }}>
      <Text style={{color: 'white', fontSize: 12}}>{buttonText}</Text>
    </TouchableOpacity>
  );
};

function ControlsContainer() {
  const {requestPermissions} = useDevices();
  const {cameras, microphones, setCamera, setMic} = useMe();
  const {room, join, leave} = useRoom();

  const handleJoin = async () => {
    try {
      await requestPermissions([
        Constants.Permission.CAMERA,
        Constants.Permission.MICROPHONE,
      ]);
      await join();
    } catch (error) {
      showError('Failed to join meeting', error);
    }
  };

  const handleToggleWebcam = async () => {
    try {
      await setCamera(!cameras.some(camera => camera.on));
    } catch (error) {
      showError('Failed to toggle webcam', error);
    }
  };

  const handleToggleMic = async () => {
    try {
      await setMic(!microphones.some(microphone => microphone.on));
    } catch (error) {
      showError('Failed to toggle mic', error);
    }
  };

  const handleLeave = () => leave();

  return (
    <View
      style={{
        padding: 24,
        flexDirection: 'row',
        justifyContent: 'space-between',
      }}>
      <Button
        onPress={handleJoin}
        buttonText={'Join'}
        backgroundColor={'#1178F8'}
        disabled={!!room}
      />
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
      <Button
        onPress={handleLeave}
        buttonText={'Leave'}
        backgroundColor={'#FF0000'}
        disabled={!room}
      />
    </View>
  );
}

function ParticipantView({participant}: {participant: Participant}) {
  const {cameras} = useParticipant(participant);
  return (
    <View style={{height: 300, marginVertical: 8, marginHorizontal: 8}}>
      <VideoView participant={participant} style={{flex: 1}} />
      {!cameras.some(camera => camera.on) ? (
        <View
          style={{
            ...StyleSheet.absoluteFill,
            backgroundColor: 'grey',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          <Text style={{fontSize: 16}}>NO MEDIA</Text>
        </View>
      ) : null}
    </View>
  );
}

function ParticipantList({participants}: {participants: Participant[]}) {
  return participants.length > 0 ? (
    <FlatList
      data={participants}
      renderItem={({item}: ListRenderItemInfo<Participant>) => {
        return <ParticipantView participant={item} />;
      }}
    />
  ) : (
    <View
      style={{
        flex: 1,
        backgroundColor: '#F6F6FF',
        justifyContent: 'center',
        alignItems: 'center',
      }}>
      <Text style={{fontSize: 20}}>Press Join button to enter meeting.</Text>
    </View>
  );
}

function MeetingView() {
  const {me} = useMe();
  const {id, room, participants} = useRoom();
  const everyone = room ? [me, ...participants] : [];

  return (
    <View style={{flex: 1}}>
      {id ? (
        <Text style={{fontSize: 18, padding: 12}}>Meeting Id :{id}</Text>
      ) : null}
      <ParticipantList participants={everyone} />
      <ControlsContainer />
    </View>
  );
}

function AppContent() {
  const [meetingId, setMeetingId] = useState<string | null>(null);

  const getMeetingId = async (id?: string) => {
    if (!token) {
      console.error('PLEASE PROVIDE TOKEN IN api.tsx FROM app.videosdk.live');
      return;
    }
    const meetingId = id == null ? await createMeeting({token}) : id;
    setMeetingId(meetingId);
  };

  return meetingId ? (
    <SafeAreaView style={{flex: 1, backgroundColor: '#F6F6FF'}}>
      <RoomProvider
        roomId={meetingId}
        token={token}
        name="Test User"
        cameraEnabled
        micEnabled={false}
        roomOptions={{autoSubscribe: true}}>
        <MeetingView />
      </RoomProvider>
    </SafeAreaView>
  ) : (
    <JoinScreen getMeetingId={getMeetingId} />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}
