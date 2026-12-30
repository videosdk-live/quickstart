import 'package:flutter/material.dart';
import 'api_call.dart';
import 'hls_screen.dart';

class JoinScreen extends StatelessWidget {
  final _roomIdController = TextEditingController();

  JoinScreen({super.key});

  //Creates new Room Id and joins it as the host.
  void onCreateButtonPressed(BuildContext context) async {
    // call api to create room and navigate to HLSScreen with roomId and token
    final String roomId;
    try {
      roomId = await createRoomId();
    } catch (error) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text("Could not create a room: $error")));
      return;
    }
    if (!context.mounted) return;
    openRoom(context, roomId, isHost: true);
  }

  //Join the provided room as host or audience
  void onJoinButtonPressed(BuildContext context, {required bool isHost}) {
    // check room id is not null or invalid
    // if room id is valid then navigate to HLSScreen with roomId and token
    String roomId = _roomIdController.text;
    var re = RegExp("\\w{4}\\-\\w{4}\\-\\w{4}");
    if (roomId.isNotEmpty && re.hasMatch(roomId)) {
      _roomIdController.clear();
      openRoom(context, roomId, isHost: isHost);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text("Please enter valid room id"),
      ));
    }
  }

  // The role picks the token, and the token's grant decides what you may do
  void openRoom(BuildContext context, String roomId, {required bool isHost}) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (context) => HLSScreen(
          roomId: roomId,
          token: isHost ? token : audienceToken,
          isHost: isHost,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final canHost = tokenAllowsPublishing(token);
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        title: const Text('VideoSDK HLS QuickStart'),
      ),
      body: Padding(
        padding: const EdgeInsets.all(12.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            //Creating a new room
            ElevatedButton(
              onPressed: canHost ? () => onCreateButtonPressed(context) : null,
              child: const Text('Create Room'),
            ),
            const SizedBox(height: 40),
            TextField(
              style: const TextStyle(color: Colors.white),
              decoration: const InputDecoration(
                hintText: 'Enter Room Id',
                border: OutlineInputBorder(),
                hintStyle: TextStyle(color: Colors.white),
              ),
              controller: _roomIdController,
            ),
            //Joining the room as host
            ElevatedButton(
              onPressed: canHost
                  ? () => onJoinButtonPressed(context, isHost: true)
                  : null,
              child: const Text('Join Room as Host'),
            ),
            //Joining the room as audience
            ElevatedButton(
              onPressed: () => onJoinButtonPressed(context, isHost: false),
              child: const Text('Join Room as Audience'),
            ),
          ],
        ),
      ),
    );
  }
}
