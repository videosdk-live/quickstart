import 'package:videosdk/videosdk.dart';

class RoomViewState {
  final bool isMicOff;
  final bool isVideoOff;
  final List<Participant> participants;
  final Set<Participant> participantsWithVideo;

  // Constructor with default values
  const RoomViewState({
    this.isMicOff = true,
    this.isVideoOff = true,
    this.participants = const [],
    this.participantsWithVideo = const {},
  });
}
