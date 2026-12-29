import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';

class ParticipantTile extends StatelessWidget {
  final Participant participant;
  const ParticipantTile({super.key, required this.participant});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(8.0),
      //Rending the Video of the participant while their camera is on
      child: VideoSDKBuilder<List<Camera>>(
        participant.cameras,
        (context, cameras) => cameras.any((camera) => camera.on)
            ? VideoView(participant: participant)
            : Container(
                color: Colors.grey.shade800,
                child: const Center(
                  child: Icon(
                    Icons.person,
                    size: 100,
                  ),
                ),
              ),
      ),
    );
  }
}
