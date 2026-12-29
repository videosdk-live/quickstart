import 'dart:developer';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:videosdk/videosdk.dart';
import 'api_call.dart';
import 'livestream_controls.dart';
import 'participant_grid.dart';

class ILSView extends StatelessWidget {
  final Room room;
  final void Function() onSwitchRole;

  const ILSView({super.key, required this.room, required this.onSwitchRole});

  Future<void> toggleMic() async {
    final on = VideoSDK.me.microphones.value.any((mic) => mic.on);
    try {
      await VideoSDK.me.setMic(!on);
    } on VideoSDKException catch (error) {
      log("Could not toggle the mic: ${error.code}");
    }
  }

  Future<void> toggleCam() async {
    final on = VideoSDK.me.cameras.value.any((camera) => camera.on);
    try {
      await VideoSDK.me.setCamera(!on);
    } on VideoSDKException catch (error) {
      log("Could not toggle the camera: ${error.code}");
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(8.0),
      // canPublish in your grant makes you a host, otherwise the audience
      child: VideoSDKBuilder<Grant>(
        room.grant,
        (context, grant) => Column(
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    room.id,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 15,
                    ),
                  ),
                ),
                ElevatedButton(
                  onPressed: () => {
                    Clipboard.setData(ClipboardData(text: room.id)),
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text("Room Id Copied")),
                    ),
                  },
                  child: const Text("Copy Room Id"),
                ),
                const SizedBox(width: 10),
                ElevatedButton(
                  // Closing the screen leaves the room
                  onPressed: () => Navigator.maybePop(context),
                  style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
                  child: const Text("Leave"),
                ),
              ],
            ),
            Expanded(
              child:
                  ParticipantGrid(room: room, includeMe: grant.canPublish),
            ),
            LivestreamControls(
              isHost: grant.canPublish,
              onToggleMicButtonPressed: toggleMic,
              onToggleCameraButtonPressed: toggleCam,
              onSwitchRoleButtonPressed:
                  grant.canPublish || tokenAllowsPublishing(token)
                      ? onSwitchRole
                      : null,
            ),
          ],
        ),
      ),
    );
  }
}
