import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:videosdk/videosdk.dart';
import 'bloc/room_cubit.dart';

class ParticipantTile extends StatelessWidget {
  final Participant participant;
  const ParticipantTile({super.key, required this.participant});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<RoomCubit, RoomViewState>(
      builder: (context, state) {
        return Padding(
          padding: const EdgeInsets.all(8.0),
          child: Stack(
            fit: StackFit.expand,
            children: [
              // Built once and stays attached while the camera goes off and on
              VideoView(participant: participant),
              // Covers the video while their camera is off
              if (!state.participantsWithVideo.contains(participant))
                Container(
                  color: Colors.grey.shade800,
                  child: const Center(child: Icon(Icons.person, size: 100)),
                ),
            ],
          ),
        );
      },
    );
  }
}
