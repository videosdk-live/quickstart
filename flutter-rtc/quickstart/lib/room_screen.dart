import 'dart:async' show StreamSubscription, unawaited;
import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';
import './room_controls.dart';
import './participant_tile.dart';

class RoomScreen extends StatefulWidget {
  final String roomId;
  final String token;

  const RoomScreen(
      {super.key, required this.roomId, required this.token});

  @override
  State<RoomScreen> createState() => _RoomScreenState();
}

class _RoomScreenState extends State<RoomScreen> {
  // You, from app start: your camera, mic and joining are on VideoSDK.me
  final LocalParticipant _me = VideoSDK.me;
  StreamSubscription<RoomLeftEvent>? _roomLeft;
  Room? _room;

  @override
  void initState() {
    super.initState();
    unawaited(startCall());
  }

  Future<void> startCall() async {
    await turnOnCameraAndMic();
    // Closed while the camera and mic were starting: turn them off, don't join
    if (!mounted) return leaveRoom();
    await joinRoom();
  }

  // Step 2: Turn on the camera and mic
  Future<void> turnOnCameraAndMic() async {
    // Ask for the camera, mic and other permissions a call uses
    await VideoSDK.requestPermissions();

    // Each has its own try, so a failure never blocks the join
    try {
      await _me.setCamera(true);
    } on VideoSDKException catch (error) {
      showMessage("Could not turn on the camera: ${error.code}");
    }
    try {
      await _me.setMic(true);
    } on VideoSDKException catch (error) {
      showMessage("Could not turn on the mic: ${error.code}");
    }
  }

  // Step 3: Join the room
  Future<void> joinRoom() async {
    final Room room;
    try {
      await _me.setName("John Doe");
      room = await _me.join(
        widget.roomId,
        widget.token,
        // Receive everyone's audio and video without subscribing to each
        options: const RoomOptions(autoSubscribe: true),
      );
    } on VideoSDKException catch (error) {
      if (!mounted) return leaveRoom();
      showMessage("Could not join the room: ${error.code}");
      unawaited(Navigator.maybePop(context));
      return;
    }
    _room = room;
    // The screen closed while joining: leave right away
    if (!mounted) return leaveRoom();

    // In the room now, so build the grid of Step 4
    setState(() {});
    // The room ended for you, such as a host removing you: close the screen, which leaves
    _roomLeft = _me.roomLeft.listen((_) {
      if (mounted) Navigator.maybePop(context);
    });
  }

  // Step 4: Show the participants
  Widget showParticipants() {
    final room = _room;
    if (room == null) return const SizedBox();
    // room.participants is everyone but you, kept current; this rebuilds on each join and leave
    return VideoSDKBuilder<List<RemoteParticipant>>(
      room.participants,
      (context, others) {
        final participants = <Participant>[_me, ...others];
        return GridView.builder(
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            crossAxisSpacing: 10,
            mainAxisSpacing: 10,
            mainAxisExtent: 300,
          ),
          itemBuilder: (context, index) {
            final participant = participants[index];
            // A new object for someone who rejoins gets a new tile
            return ParticipantTile(
                key: ObjectKey(participant), participant: participant);
          },
          itemCount: participants.length,
        );
      },
    );
  }

  // Step 5: Toggle the mic and camera
  // Your lists hold every mic and camera on the phone, so look for one that is on
  bool get _micOn => _me.microphones.value.any((mic) => mic.on);
  bool get _cameraOn => _me.cameras.value.any((camera) => camera.on);

  Future<void> toggleMic() async {
    try {
      await _me.setMic(!_micOn);
    } on VideoSDKException catch (error) {
      showMessage("Could not toggle the mic: ${error.code}");
    }
  }

  Future<void> toggleCamera() async {
    try {
      await _me.setCamera(!_cameraOn);
    } on VideoSDKException catch (error) {
      showMessage("Could not toggle the camera: ${error.code}");
    }
  }

  // Step 6: Leave the room
  // leave() also turns off the camera, mic and everything else the call opened.
  Future<void> leaveRoom() async {
    final room = _room;
    if (room != null) return room.leave();
    // No room yet: turn off what Step 2 turned on. Either can fail while still
    // joining; the join runs this again once it ends.
    try {
      await _me.setCamera(false);
    } on VideoSDKException catch (_) {}
    try {
      await _me.setMic(false);
    } on VideoSDKException catch (_) {}
  }

  void showMessage(String text) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  @override
  void dispose() {
    // Streams on VideoSDK.me outlive the room, so cancel it
    unawaited(_roomLeft?.cancel());
    // Closing the screen, by Leave, back or the room ending, leaves the room
    unawaited(leaveRoom());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('VideoSDK QuickStart'),
      ),
      body: Padding(
        padding: const EdgeInsets.all(8.0),
        child: Column(
          children: [
            Text(widget.roomId),
            //render all participant
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(8.0),
                child: showParticipants(),
              ),
            ),
            RoomControls(
              onToggleMicButtonPressed: toggleMic,
              onToggleCameraButtonPressed: toggleCamera,
              // maybePop, so a second tap cannot pop the join screen
              onLeaveButtonPressed: () => Navigator.maybePop(context),
            ),
          ],
        ),
      ),
    );
  }
}
