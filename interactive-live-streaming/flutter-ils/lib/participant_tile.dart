import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';

class ParticipantTile extends StatelessWidget {
  final Participant participant;
  const ParticipantTile({super.key, required this.participant});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        color: Colors.black12,
      ),
      child: VideoSDKBuilder<List<Camera>>(
        participant.cameras,
        (context, cameras) => cameras.any((camera) => camera.on)
            ? ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: VideoView(participant: participant),
              )
            : Center(
                child: Container(
                  padding: const EdgeInsets.all(15),
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    color: Colors.black12,
                  ),
                  child: VideoSDKBuilder<String>(
                    participant.name,
                    (context, name) => Text(
                      name.isEmpty ? '?' : name.characters.first.toUpperCase(),
                      style: const TextStyle(fontSize: 30),
                    ),
                  ),
                ),
              ),
      ),
    );
  }
}
