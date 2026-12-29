import 'dart:async' show StreamSubscription, unawaited;
import 'dart:developer';
import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';
import './hls_speaker_view.dart';
import './hls_viewer_view.dart';

class HLSScreen extends StatefulWidget {
  final String roomId;
  final String token;
  final bool isHost;

  const HLSScreen(
      {super.key,
      required this.roomId,
      required this.token,
      required this.isHost});

  @override
  State<HLSScreen> createState() => _HLSScreenState();
}

class _HLSScreenState extends State<HLSScreen> {
  // You, from app start: your camera, mic and joining are on VideoSDK.me
  final LocalParticipant _me = VideoSDK.me;
  StreamSubscription<RoomLeftEvent>? _roomLeft;
  Room? _room;

  @override
  void initState() {
    super.initState();
    //Handling navigation when room is left
    _roomLeft = _me.roomLeft.listen((event) {
      if (event.room == _room && mounted) {
        Navigator.popUntil(context, ModalRoute.withName('/'));
      }
    });

    // Joining room
    unawaited(joinRoom());
  }

  Future<void> joinRoom() async {
    final Room room;
    try {
      await _me.setName("John Doe");
      room = await _me.join(
        widget.roomId,
        widget.token,
        options: RoomOptions(
          // The audience watches the HLS stream, so it receives nobody
          autoSubscribe: widget.isHost,
          // Only the people who can publish are listed
          eventsFrom: const {EventsFrom.whoCanPublish},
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

  // Turns on the camera and mic, and pins you for the HLS layout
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
        title: const Text('VideoSDK HLS QuickStart'),
      ),
      //Showing the Host or Audience View based on your grant
      body: room == null
          ? const Center(
              child: Text(
                "Joining...",
                style: TextStyle(color: Colors.white),
              ),
            )
          : VideoSDKBuilder<Grant>(
              room.grant,
              (context, grant) => grant.canPublish
                  ? HLSSpeakerView(
                      room: room, canToggleHls: grant.canToggleHls)
                  : HLSViewerView(room: room),
            ),
    );
  }
}
