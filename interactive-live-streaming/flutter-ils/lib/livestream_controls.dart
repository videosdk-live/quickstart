import 'package:flutter/material.dart';

class LivestreamControls extends StatelessWidget {
  final bool isHost;
  final void Function() onToggleMicButtonPressed;
  final void Function() onToggleCameraButtonPressed;
  final void Function()? onSwitchRoleButtonPressed;

  const LivestreamControls({
    super.key,
    required this.isHost,
    required this.onToggleMicButtonPressed,
    required this.onToggleCameraButtonPressed,
    this.onSwitchRoleButtonPressed,
  });

  @override
  Widget build(BuildContext context) {
    return Wrap(
      alignment: WrapAlignment.center,
      spacing: 10,
      children: [
        if (isHost) ...[
          ElevatedButton(
            onPressed: onToggleMicButtonPressed,
            child: const Text('Toggle Mic'),
          ),
          ElevatedButton(
            onPressed: onToggleCameraButtonPressed,
            child: const Text('Toggle Cam'),
          ),
        ],
        ElevatedButton(
          onPressed: onSwitchRoleButtonPressed,
          child: Text(isHost ? 'Switch to Audience' : 'Switch to Host'),
        ),
      ],
    );
  }
}
