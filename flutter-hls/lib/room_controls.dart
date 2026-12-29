import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';

class RoomControls extends StatelessWidget {
  final ServiceState? hls;
  final void Function() onToggleMicButtonPressed;
  final void Function() onToggleCameraButtonPressed;
  // null hides the HLS button, for a token that may not toggle HLS
  final void Function()? onHLSButtonPressed;

  const RoomControls(
      {super.key,
      required this.hls,
      required this.onToggleMicButtonPressed,
      required this.onToggleCameraButtonPressed,
      required this.onHLSButtonPressed});

  @override
  Widget build(BuildContext context) {
    return Wrap(
      children: [
        ElevatedButton(
            onPressed: onToggleMicButtonPressed,
            child: const Text('Toggle Mic')),
        const SizedBox(width: 10),
        ElevatedButton(
            onPressed: onToggleCameraButtonPressed,
            child: const Text('Toggle WebCam')),
        if (onHLSButtonPressed != null) ...[
          const SizedBox(width: 10),
          ElevatedButton(
              onPressed: onHLSButtonPressed,
              child: Text(switch (hls) {
                ServiceStarting() => "Starting HLS",
                ServiceLive() => "Stop HLS",
                ServiceStopping() => "Stopping HLS",
                _ => "Start HLS",
              })),
        ],
      ],
    );
  }
}
