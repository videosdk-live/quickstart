import { useState } from 'react';
import { TouchableOpacity, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function JoinScreen(props) {
  const [roomVal, setRoomVal] = useState('');
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: '#F6F6FF',
        justifyContent: 'center',
        paddingHorizontal: 6 * 10,
      }}
    >
      <TouchableOpacity
        onPress={() => {
          props.getRoomId();
        }}
        style={{ backgroundColor: '#1178F8', padding: 12, borderRadius: 6 }}
      >
        <Text style={{ color: 'white', alignSelf: 'center', fontSize: 18 }}>
          Create Room
        </Text>
      </TouchableOpacity>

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
      <TextInput
        value={roomVal}
        onChangeText={setRoomVal}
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
          props.getRoomId(roomVal);
        }}
      >
        <Text style={{ color: 'white', alignSelf: 'center', fontSize: 18 }}>
          Join Room
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
