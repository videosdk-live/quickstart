import { Text, View, FlatList, StyleSheet } from 'react-native';
import { useParticipant, VideoView } from '@videosdk.live/react-native-sdk';

// Step 4: Show the participants
export function ParticipantView({ participant }) {
  const { camera } = useParticipant(participant);
  return (
    <View style={{ height: 300, marginVertical: 8, marginHorizontal: 8 }}>
      <VideoView participant={participant} style={{ flex: 1 }} />
      {/* Paused or frozen video stays up; only an off or muted camera shows NO MEDIA */}
      {camera === 'off' || camera === 'muted' ? (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: 'grey',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 16 }}>NO MEDIA</Text>
        </View>
      ) : null}
    </View>
  );
}

export function ParticipantList({ participants }) {
  return participants.length > 0 ? (
    <FlatList
      data={participants}
      renderItem={({ item }) => {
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
      }}
    >
      <Text style={{ fontSize: 20 }}>Press Join button to enter room.</Text>
    </View>
  );
}
