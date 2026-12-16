import { Text, TouchableOpacity, View } from 'react-native';
import {
  useRoom,
  useMe,
  useDevices,
  Permission,
} from '@videosdk.live/react-native-sdk';
import { ParticipantList } from './ParticipantView';

const showError = (message, error) => console.error(message, error.code);

const Button = ({ onPress, buttonText, backgroundColor, disabled }) => {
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
      }}
    >
      <Text style={{ color: 'white', fontSize: 12 }}>{buttonText}</Text>
    </TouchableOpacity>
  );
};

function Controls() {
  const { requestPermissions } = useDevices();
  const { cameras, microphones, setCamera, setMic } = useMe();
  const { room, join, leave } = useRoom();

  const handleJoin = async () => {
    // Step 2: Turn on the camera and mic
    await requestPermissions([Permission.CAMERA, Permission.MICROPHONE]);
    try {
      await setCamera(true);
    } catch (error) {
      showError('Failed to turn on the camera', error);
    }
    try {
      await setMic(true);
    } catch (error) {
      showError('Failed to turn on the mic', error);
    }

    // Step 3: Join the room
    try {
      await join();
    } catch (error) {
      showError('Failed to join room', error);
      await turnOffCameraAndMic();
    }
  };

  // Step 5: Toggle the mic and camera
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

  // Step 6: Leave the room
  const handleLeave = () => leave();

  const turnOffCameraAndMic = async () => {
    try {
      await setCamera(false);
    } catch (error) {
      showError('Failed to turn off the camera', error);
    }
    try {
      await setMic(false);
    } catch (error) {
      showError('Failed to turn off the mic', error);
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

export function RoomView() {
  const { me } = useMe();
  const { id, room, participants } = useRoom();
  const everyone = room ? [me, ...participants] : [];

  return (
    <View style={{ flex: 1 }}>
      {id ? (
        <Text style={{ fontSize: 18, padding: 12 }}>Room Id :{id}</Text>
      ) : null}
      <ParticipantList participants={everyone} />
      <Controls />
    </View>
  );
}
