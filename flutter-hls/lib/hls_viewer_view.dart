import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:videosdk/videosdk.dart';
import './livestream_player.dart';

class HLSViewerView extends StatelessWidget {
  final Room room;

  const HLSViewerView({super.key, required this.room});

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Padding(
            padding: const EdgeInsets.all(8.0),
            child: Row(
              children: [
                Expanded(
                    child: Text(room.id,
                        style: const TextStyle(color: Colors.white))),
                ElevatedButton(
                  onPressed: () =>
                      {Clipboard.setData(ClipboardData(text: room.id))},
                  child: const Text("Copy Room Id"),
                ),
                const SizedBox(width: 10),
                ElevatedButton(
                  // Closing the screen leaves the room
                  onPressed: () => Navigator.maybePop(context),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.red,
                  ),
                  child: const Text("Leave"),
                )
              ],
            ),
          ),
          //Show the livestream player once the HLS stream is playable
          VideoSDKBuilder<ServiceState?>(
            room.hls,
            (context, hls) => switch (hls) {
              ServiceLive(:final urls?, playable: true) => LivestreamPlayer(
                  key: ValueKey(urls.playbackUrl),
                  playbackHlsUrl: urls.playbackUrl),
              ServiceFailed(:final error) => Text("HLS failed: ${error.code}",
                  style: const TextStyle(color: Colors.white)),
              _ => const Text("Host has not started the HLS",
                  style: TextStyle(color: Colors.white)),
            },
          ),
        ],
      ),
    );
  }
}
