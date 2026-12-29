import 'dart:async' show StreamSubscription, unawaited;
import 'dart:developer';
import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';
import 'api_call.dart';
import 'ils_view.dart';

class ILSScreen extends StatefulWidget {
  final String liveStreamId;
  final bool isHost;

  const ILSScreen(
      {super.key, required this.liveStreamId, required this.isHost});

  @override
  State<ILSScreen> createState() => _ILSScreenState();
}

class _ILSScreenState extends State<ILSScreen> {
  // You, from app start: your camera, mic and joining are on VideoSDK.me
  final LocalParticipant _me = VideoSDK.me;
  StreamSubscription<RoomLeftEvent>? _roomLeft;
  Room? _room;

  @override
  void initState() {
    super.initState();
    //Handling navigation when the room is left. switchRole() clears _room
    //before it leaves, so switching keeps the screen open
    _roomLeft = _me.roomLeft.listen((event) {
      if (event.room == _room && mounted) {
        Navigator.popUntil(context, ModalRoute.withName('/'));
      }
    });

    // Joining room
    unawaited(joinRoom(isHost: widget.isHost));
  }

  // The role picks the token, and the token's grant decides what you may do
  Future<void> joinRoom({required bool isHost}) async {
    final Room room;
    try {
      await _me.setName("John Doe");
      room = await _me.join(
        widget.liveStreamId,
        isHost ? token : audienceToken,
        options: const RoomOptions(
          autoSubscribe: true,
          // Only the people who can publish are listed
          eventsFrom: {EventsFrom.whoCanPublish},
        ),
      );
    } on VideoSDKException catch (error) {
      log("Could not join the room: ${error.code}");
      if (!mounted) return;
      showMessage("Could not join the room: ${error.code}");
      unawaited(Navigator.maybePop(context));
      return;
    }
    // The screen closed while joining: leave right away
    if (!mounted) return room.leave();
    setState(() => _room = room);

    if (room.grant.value.canPublish) await startPublishing(room);
  }

  // The host goes live with the camera and mic on
  Future<void> startPublishing(Room room) async {
    await VideoSDK.requestPermissions();
    if (_room != room) return;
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
    // The screen closed while they were starting: turn them off again
    if (_room != room) {
      try {
        await _me.setCamera(false);
        await _me.setMic(false);
      } on VideoSDKException catch (error) {
        log("Could not turn off the camera and mic: ${error.code}");
      }
      return;
    }
    if (!room.grant.value.canModerateMedia) return;
    try {
      await _me.pin();
    } on VideoSDKException catch (error) {
      log("Could not pin: ${error.code}");
    }
  }

  // Leaves, then rejoins the same room with the other token
  Future<void> switchRole() async {
    final room = _room;
    if (room == null) return;
    final isHost = !room.grant.value.canPublish;
    setState(() => _room = null);
    await room.leave();
    if (!mounted) return;
    try {
      // A new id, so the rejoin takes the new token's grant
      await _me.setId(DateTime.now().microsecondsSinceEpoch.toString());
    } on VideoSDKException catch (error) {
      log("Could not set the id: ${error.code}");
    }
    if (!mounted) return;
    await joinRoom(isHost: isHost);
  }

  void showMessage(String text) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  @override
  void dispose() {
    unawaited(_roomLeft?.cancel());
    // Closing the screen, by Leave, back or the room ending, leaves the room
    final room = _room;
    _room = null;
    unawaited(room?.leave());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final room = _room;
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        title: const Text('VideoSDK ILS QuickStart'),
      ),
      //Showing the Host or Audience View based on your grant
      body: room == null
          ? const Center(
              child: Text(
                "Joining...",
                style: TextStyle(color: Colors.white),
              ),
            )
          : ILSView(room: room, onSwitchRole: switchRole),
    );
  }
}
