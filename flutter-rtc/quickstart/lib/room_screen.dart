import 'dart:async' show unawaited;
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
  final List<EventListener> _listeners = [];
  Room? _room;

  Map<String, Participant> participants = {};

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
    } on DeviceException catch (error) {
      showMessage("Could not turn on the camera: ${error.code}");
    }
    try {
      await _me.setMic(true);
    } on DeviceException catch (error) {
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

    setState(() => participants[_me.id] = _me);
    showParticipants(room);
    // The room ended for you, such as a host removing you: close the screen, which leaves
    _listeners.add(_me.on<RoomLeftEvent>((_) => Navigator.maybePop(context)));
  }

  // Step 4: Show the participants
  void showParticipants(Room room) {
    _listeners.addAll([
      // Added after join, this also gets everyone already in the room
      room.on<ParticipantJoinedEvent>((event) {
        final participant = event.participant;
        setState(() => participants[participant.id] = participant);
      }),
      room.on<ParticipantLeftEvent>((event) {
        setState(() => participants.remove(event.participant.id));
      }),
    ]);
  }

  // Step 5: Toggle the mic and camera
  // A mic turned off reads muted or off, so only live counts as on
  bool get _micOn =>
      _me.getMediaState(source: TrackSource.microphone) == MediaState.live;
  bool get _cameraOn =>
      _me.getMediaState(source: TrackSource.camera) == MediaState.live;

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
      // releaseOnMute closes the mic instead of only muting it
      await _me.setMic(
        false,
        options: const MicrophoneOptions(releaseOnMute: true),
      );
    } on VideoSDKException catch (_) {}
  }

  void showMessage(String text) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  @override
  void dispose() {
    // Listeners on VideoSDK.me outlive the room, so remove them all
    for (final listener in _listeners) {
      listener.remove();
    }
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
                child: GridView.builder(
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    crossAxisSpacing: 10,
                    mainAxisSpacing: 10,
                    mainAxisExtent: 300,
                  ),
                  itemBuilder: (context, index) {
                    final participant = participants.values.elementAt(index);
                    // A new object for someone who rejoins gets a new tile
                    return ParticipantTile(
                        key: ObjectKey(participant), participant: participant);
                  },
                  itemCount: participants.length,
                ),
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
