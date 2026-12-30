part of 'room_cubit.dart';

/// Represents the current state of the room
class RoomViewState extends Equatable {
  final bool isMicOff;
  final bool isVideoOff;
  final List<Participant> participants;
  final Set<Participant> participantsWithVideo;

  /// Creates a new immutable RoomViewState instance
  const RoomViewState({
    this.isMicOff = true,
    this.isVideoOff = true,
    this.participants = const [],
    this.participantsWithVideo = const {},
  });

  /// Used by Equatable to compare state instances efficiently
  @override
  List<Object?> get props => [
    isMicOff,
    isVideoOff,
    participants,
    participantsWithVideo,
  ];
}
