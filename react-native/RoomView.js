import { useRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRoom, useMe, useDevices } from '@videosdk.live/react-native-sdk';
import { ParticipantList } from './ParticipantView';

// SDK calls reject with a VideoSDKError; log its code.
const showError = (message, error) => console.error(message, error.code);

const Button = ({ onPress, buttonText, backgroundColor }) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        backgroundColor: backgroundColor,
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
  const { camera, mic, setCamera, setMic } = useMe();
  // A host removing you ends the call the same way as the Leave button.
  const { join, leave } = useRoom({ onRoomLeft: () => handleLeave() });
  // Set from a Join press until the leave, so neither runs twice.
  const inRoom = useRef(false);

  const handleJoin = async () => {
    if (inRoom.current) {
      return;
    }
    inRoom.current = true;

    // Step 2: Turn on the camera and mic
    // setCamera and setMic never ask for permissions, so ask first.
    await requestPermissions(['camera', 'microphone']);
    // Each on its own, so a blocked camera or mic never stops the join.
    await setCamera(true).catch(error =>
      showError('Failed to turn on the camera', error),
    );
    await setMic(true).catch(error =>
      showError('Failed to turn on the mic', error),
    );

    // Step 3: Join the room
    try {
      await join();
    } catch (error) {
      showError('Failed to join room', error);
      inRoom.current = false;
      turnOffCameraAndMic();
      return;
    }
    // Leave was pressed while joining: leave now that there is a room.
    if (!inRoom.current) {
      leave();
    }
  };

  // Step 5: Toggle the mic and camera
  const handleToggleWebcam = () =>
    setCamera(camera !== 'live').catch(error =>
      showError('Failed to toggle webcam', error),
    );

  const handleToggleMic = () =>
    setMic(mic !== 'live').catch(error =>
      showError('Failed to toggle mic', error),
    );

  // Step 6: Leave the room
  // leave() also turns off the camera, mic and everything else the call opened.
  // The Leave button and onRoomLeft both get here; leave only once.
  const handleLeave = () => {
    if (!inRoom.current) {
      return;
    }
    inRoom.current = false;
    leave();
  };

  // A failed join has no room to leave, so turn off what Step 2 turned on.
  const turnOffCameraAndMic = async () => {
    await setCamera(false).catch(error =>
      showError('Failed to turn off the camera', error),
    );
    // releaseOnMute closes the mic instead of only muting it.
    await setMic(false, { releaseOnMute: true }).catch(error =>
      showError('Failed to turn off the mic', error),
    );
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
      />
    </View>
  );
}

export function RoomView() {
  const { me } = useMe();
  // participants is everyone else in the room, so add yourself first.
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
