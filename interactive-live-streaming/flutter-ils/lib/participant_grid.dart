import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';
import 'participant_tile.dart';

class ParticipantGrid extends StatelessWidget {
  static const int maxOnScreen = 6;

  final Room room;
  // The audience has no tile of its own
  final bool includeMe;
  const ParticipantGrid(
      {super.key, required this.room, required this.includeMe});

  @override
  Widget build(BuildContext context) {
    // room.participants is everyone but you, kept current while watched
    return VideoSDKBuilder<List<RemoteParticipant>>(
      room.participants,
      (context, others) {
        final onScreen = <Participant>[if (includeMe) VideoSDK.me, ...others]
            .take(maxOnScreen);
        return Column(
          children: [
            for (final participant in onScreen)
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(4.0),
                  child: ParticipantTile(
                      key: ObjectKey(participant), participant: participant),
                ),
              ),
          ],
        );
      },
    );
  }
}
