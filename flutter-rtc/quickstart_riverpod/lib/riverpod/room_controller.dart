import 'dart:async' show StreamSubscription, unawaited;
import 'dart:developer';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:videosdk/videosdk.dart';
import 'room_view_state.dart';

// One controller per room screen, disposed with it
final roomControllerProvider = NotifierProvider.autoDispose
    .family<
      RoomController,
      RoomViewState,
      (String token, String roomId, BuildContext context)
    >(RoomController.new);

class RoomController extends Notifier<RoomViewState> {
  RoomController(this.args);

  final (String token, String roomId, BuildContext context) args;

  // You, from app start: your camera, mic and joining are on VideoSDK.me
  final LocalParticipant _me = VideoSDK.me;
  // Every LiveValue this controller is watching
  final Set<Listenable> _watched = {};
  StreamSubscription<RoomLeftEvent>? _roomLeft;
  Room? _room;
  bool _left = false;

  @override
  RoomViewState build() {
    ref.onDispose(() {
      for (final value in _watched) {
        value.removeListener(_update);
      }
      unawaited(_roomLeft?.cancel());
      if (!_left) unawaited(leaveRoom());
    });
    unawaited(_start(args.$1, args.$2, args.$3));
    return const RoomViewState();
  }

  Future<void> _start(String token, String roomId, BuildContext context) async {
    _watch(_me.microphones);
    _watch(_me.cameras);
    await _turnOnCameraAndMic();
    // Left while the camera and mic were starting: turn them off, don't join
    if (_left) return leaveRoom();
    _update();
    if (context.mounted) await _joinRoom(token, roomId, context);
  }

  Future<void> _turnOnCameraAndMic() async {
    // Ask for the camera, mic and other permissions a call uses
    await VideoSDK.requestPermissions();

    // Each has its own try, so a failure never blocks the join
    try {
      await _me.setCamera(true);
    } on VideoSDKException catch (error) {
      log("Could not turn on the camera: ${error.code}");
    }
    try {
      await _me.setMic(true);
    } on VideoSDKException catch (error) {
      log("Could not turn on the mic: ${error.code}");
    }
  }

  Future<void> _joinRoom(
    String token,
    String roomId,
    BuildContext context,
  ) async {
    final Room room;
    try {
      await _me.setName("John Doe");
      room = await _me.join(
        roomId,
        token,
        // Receive everyone's audio and video without subscribing to each
        options: const RoomOptions(autoSubscribe: true),
      );
    } on VideoSDKException catch (error) {
      log("Could not join the room: ${error.code}");
      if (_left) await leaveRoom();
      return;
    }
    _room = room;
    // Left while joining: leave right away
    if (_left) return leaveRoom();

    // The room ended for you, such as a host removing you
    _roomLeft = _me.roomLeft.listen((_) {
      if (context.mounted) {
        Navigator.popUntil(context, ModalRoute.withName('/'));
      }
    });
    // room.participants is everyone but you, kept current
    _watch(room.participants);
    _update();
  }

  // Calls _update on every change of a LiveValue, such as who is in the room
  void _watch(Listenable value) {
    if (_watched.add(value)) value.addListener(_update);
  }

  // Rebuilds the state from what the SDK holds now
  void _update() {
    if (!ref.mounted) return;
    final room = _room;
    final participants = <Participant>[
      if (room != null) ...[_me, ...room.participants.value],
    ];
    for (final participant in participants) {
      _watch(participant.cameras);
    }
    state = RoomViewState(
      // Your lists hold every mic and camera on the phone, so look for one that is on
      isMicOff: !_me.microphones.value.any((mic) => mic.on),
      isVideoOff: !_me.cameras.value.any((camera) => camera.on),
      participants: participants,
      participantsWithVideo: {
        for (final participant in participants)
          if (participant.cameras.value.any((camera) => camera.on)) participant,
      },
    );
  }

  /// Toggles the local participant's mic
  Future<void> toggleMic() async {
    try {
      await _me.setMic(state.isMicOff);
    } on VideoSDKException catch (error) {
      log("Could not toggle the mic: ${error.code}");
    }
  }

  /// Toggles the local participant's camera
  Future<void> toggleCam() async {
    try {
      await _me.setCamera(state.isVideoOff);
    } on VideoSDKException catch (error) {
      log("Could not toggle the camera: ${error.code}");
    }
  }

  /// Leaves the current room
  // leave() also turns off the camera, mic and everything else the call opened.
  Future<void> leaveRoom() async {
    _left = true;
    final room = _room;
    if (room != null) return room.leave();
    // No room yet: turn off what was turned on. Either can fail while still
    // joining; the join runs this again once it ends.
    try {
      await _me.setCamera(false);
    } on VideoSDKException catch (_) {}
    try {
      await _me.setMic(false);
    } on VideoSDKException catch (_) {}
  }
}
