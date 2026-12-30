import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';

class ParticipantTile extends StatelessWidget {
  final Participant participant;
  final bool hasVideo;

  const ParticipantTile({
    super.key,
    required this.participant,
    required this.hasVideo,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(8.0),
      child: Stack(
        fit: StackFit.expand,
        children: [
          // Built once and stays attached while the camera goes off and on
          VideoView(participant: participant),
          // Covers the video while their camera is off
          if (!hasVideo)
            Container(
              color: Colors.grey.shade800,
              child: const Center(child: Icon(Icons.person, size: 100)),
            ),
        ],
      ),
    );
  }
}
