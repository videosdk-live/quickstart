import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';

class ParticipantTile extends StatelessWidget {
  final Participant participant;
  const ParticipantTile({super.key, required this.participant});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(8.0),
      child: Stack(
        fit: StackFit.expand,
        children: [
          // Built once and stays attached while the camera goes off and on
          VideoView(participant: participant),
          // Only this cover redraws when their camera turns on or off
          VideoSDKBuilder<List<Camera>>(
            participant.cameras,
            (context, cameras) {
              if (cameras.any((camera) => camera.on)) {
                return const SizedBox.shrink();
              }
              return Container(
                color: Colors.grey.shade800,
                child: const Center(
                  child: Icon(
                    Icons.person,
                    size: 100,
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
