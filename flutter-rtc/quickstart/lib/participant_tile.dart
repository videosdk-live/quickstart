import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';

class ParticipantTile extends StatefulWidget {
  final Participant participant;
  const ParticipantTile({super.key, required this.participant});

  @override
  State<ParticipantTile> createState() => _ParticipantTileState();
}

class _ParticipantTileState extends State<ParticipantTile> {
  late final EventListener _mediaListener;

  @override
  void initState() {
    super.initState();
    // Redraw when their camera turns on or off
    _mediaListener = widget.participant.on<MediaChangedEvent>(
      (_) => setState(() {}),
    );
  }

  @override
  void dispose() {
    // Listeners on VideoSDK.me outlive the room, so remove it
    _mediaListener.remove();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final camera =
        widget.participant.getMediaState(source: TrackSource.camera);
    // Paused and frozen video come back by themselves, so keep it on screen
    final cameraOff = camera == MediaState.off || camera == MediaState.muted;

    return Padding(
      padding: const EdgeInsets.all(8.0),
      child: Stack(
        fit: StackFit.expand,
        children: [
          // Stays attached while the camera goes off and on
          VideoView(participant: widget.participant),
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
  }
}
