import { useState } from 'react';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { RoomProvider } from '@videosdk.live/react-native-sdk';
import { createRoom, token } from './APIService';
import { JoinScreen } from './JoinScreen';
import { RoomView } from './RoomView';

function AppContent() {
  const [roomId, setRoomId] = useState(null);

  const getRoomId = async id => {
    if (!token) {
      console.error('PLEASE PROVIDE TOKEN IN APIService.js FROM app.videosdk.live');
      return;
    }
    const roomId = id == null ? await createRoom({ token }) : id;
    setRoomId(roomId);
  };

  return roomId ? (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F6F6FF' }}>
      {/* join() in Controls sets this name, then joins this room with these options. */}
      <RoomProvider
        roomId={roomId}
        token={token}
        name="Test User"
        roomOptions={{ autoSubscribe: true }}
      >
        <RoomView />
      </RoomProvider>
    </SafeAreaView>
  ) : (
    <JoinScreen getRoomId={getRoomId} />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}
