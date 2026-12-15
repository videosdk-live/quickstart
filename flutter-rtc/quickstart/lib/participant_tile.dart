import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';

class ParticipantTile extends StatelessWidget {
  final Participant participant;
  const ParticipantTile({super.key, required this.participant});

  @override
  Widget build(BuildContext context) {
    // Redraw when their camera turns on or off
    return ValueListenableBuilder<MediaState>(
      valueListenable: participant.camera,
      builder: (context, camera, _) {
        // Paused and frozen video come back by themselves, so keep it on screen
        final cameraOff =
            camera == MediaState.off || camera == MediaState.muted;

        return Padding(
          padding: const EdgeInsets.all(8.0),
          child: Stack(
            fit: StackFit.expand,
            children: [
              // Stays attached while the camera goes off and on
              VideoView(participant: participant),
              if (cameraOff)
                Container(
                  color: Colors.grey.shade800,
                  child: const Center(
                    child: Icon(
                      Icons.person,
                      size: 100,
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}
