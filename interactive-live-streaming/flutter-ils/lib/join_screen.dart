import 'package:flutter/material.dart';
import 'api_call.dart';
import 'ils_screen.dart';

class JoinScreen extends StatelessWidget {
  final _livestreamIdController = TextEditingController();

  JoinScreen({super.key});

  //Creates new room Id and joins it as the host.
  void onCreateButtonPressed(BuildContext context) async {
    // call api to create a room and navigate to ILSScreen with its id
    final String liveStreamId;
    try {
      liveStreamId = await createLivestream();
    } catch (error) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text("Could not create a room: $error")));
      return;
    }
    if (!context.mounted) return;
    openRoom(context, liveStreamId, isHost: true);
  }

  //Join the provided room as host or audience
  void onJoinButtonPressed(BuildContext context, {required bool isHost}) {
    // check room id is not null or invaild
    // if room id is vaild then navigate to ILSScreen with the id and role
    String liveStreamId = _livestreamIdController.text;
    var re = RegExp("\\w{4}\\-\\w{4}\\-\\w{4}");
    if (liveStreamId.isNotEmpty && re.hasMatch(liveStreamId)) {
      _livestreamIdController.clear();
      openRoom(context, liveStreamId, isHost: isHost);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text("Please enter valid room id"),
      ));
    }
  }

  void openRoom(BuildContext context, String liveStreamId,
      {required bool isHost}) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (context) =>
            ILSScreen(liveStreamId: liveStreamId, isHost: isHost),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final canHost = tokenAllowsPublishing(token);
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        title: const Text('VideoSDK ILS QuickStart'),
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
              controller: _livestreamIdController,
            ),
            //Joining the room as host
            ElevatedButton(
              onPressed: canHost
                  ? () => onJoinButtonPressed(context, isHost: true)
                  : null,
              child: const Text('Join Room as Host'),
            ),
            //Joining the room as Audience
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
