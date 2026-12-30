import 'dart:convert';
import 'dart:developer';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:videosdk/videosdk.dart';
import './api_call.dart';
import './room_controls.dart';
import './participant_tile.dart';
import './setting_dialog_widget.dart';

class HLSSpeakerView extends StatelessWidget {
  final Room room;
  final bool canToggleHls;
  const HLSSpeakerView(
      {super.key, required this.room, required this.canToggleHls});

  // Stops HLS first if you may, then closes the screen, which leaves the room
  Future<void> leave(BuildContext context) async {
    final hls = room.hls.value;
    if (canToggleHls && (hls is ServiceStarting || hls is ServiceLive)) {
      try {
        await room.stopHls();
      } on VideoSDKException catch (error) {
        log("Could not stop HLS: ${error.code}");
      }
    }
    if (context.mounted) await Navigator.maybePop(context);
  }

  Future<void> toggleMic() async {
    final on = VideoSDK.me.microphones.value.any((mic) => mic.on);
    try {
      await VideoSDK.me.setMic(!on);
    } on VideoSDKException catch (error) {
      log("Could not toggle the mic: ${error.code}");
    }
  }

  Future<void> toggleCamera() async {
    final on = VideoSDK.me.cameras.value.any((camera) => camera.on);
    try {
      await VideoSDK.me.setCamera(!on);
    } on VideoSDKException catch (error) {
      log("Could not toggle the camera: ${error.code}");
    }
  }

  //HLS handler which will start HLS with the custom template and stop HLS
  Future<void> toggleHls() async {
    final hls = room.hls.value;
    try {
      if (hls is ServiceLive) {
        await room.stopHls();
      } else if (hls is! ServiceStarting && hls is! ServiceStopping) {
        await startHls();
      }
    } on VideoSDKException catch (error) {
      log("Could not start or stop HLS: ${error.code}");
    }
  }

  // Starts HLS with the Start HLS API, so the livestream uses the custom template.
  Future<void> startHls() async {
    //Update your Custom Template URL here if you have deployed your own, if not deployed you can use this template from our URL.
    String templateUrl =
        'https://lab.videosdk.live/react-custom-template-demo?meetingId=${room.id}&token=$token';

    final body = utf8.encode(
      json.encode(
        <String, dynamic>{
          "roomId": room.id,
          "templateUrl": templateUrl,
          "config": {
            "orientation": "portrait",
          },
        },
      ),
    );

    final http.Response httpResponse = await http.post(
      Uri.parse('https://api.videosdk.live/v2/hls/start'),
      headers: {
        'Authorization': token,
        'Content-Type': "application/json",
      },
      body: body,
    );

    log("response ${json.decode(httpResponse.body)}"); // result will have playbackHlsUrl and livestreamUrl
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(8.0),
      child: VideoSDKBuilder<ServiceState?>(
        room.hls,
        (context, hls) => Column(
          children: [
            Row(
              children: [
                Expanded(
                    child: Text(
                  room.id,
                  style: const TextStyle(color: Colors.white),
                )),
                ElevatedButton(
                  onPressed: () => {
                    Clipboard.setData(ClipboardData(text: room.id)),
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                      content: Text("Room Id Copied"),
                    ))
                  },
                  child: const Text("Copy Room Id"),
                ),
                const SizedBox(width: 10),
                ElevatedButton(
                  onPressed: () => leave(context),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.red,
                  ),
                  child: const Text("Leave"),
                ),
                //Opens the settings to change the livestream background and notify viewers
                IconButton(
                  onPressed: () => showDialog(
                    context: context,
                    builder: (BuildContext context) => const SettingDialog(),
                  ),
                  icon: const Icon(
                    Icons.settings,
                    color: Colors.white,
                  ),
                )
              ],
            ),
            const SizedBox(
              height: 20,
            ),
            //Showing the current HLS state
            Text(
              "Current HLS State: ${switch (hls) {
                ServiceStarting() => "Livestream is starting",
                ServiceLive() => "Livestream is Started",
                ServiceStopping() => "Livestream is stopping",
                ServiceFailed(:final error) =>
                  "Livestream failed (${error.code})",
                _ => "Livestream is stopped",
              }}",
              style: const TextStyle(color: Colors.white),
            ),
            //render you and everyone else who can publish
            Expanded(
              child: VideoSDKBuilder<List<RemoteParticipant>>(
                room.participants,
                (context, others) {
                  final participants = <Participant>[VideoSDK.me, ...others];
                  return GridView.builder(
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 1,
                    ),
                    itemBuilder: (context, index) => ParticipantTile(
                        key: ObjectKey(participants[index]),
                        participant: participants[index]),
                    itemCount: participants.length,
                  );
                },
              ),
            ),
            //Rending the room Controls
            RoomControls(
              hls: hls,
              onToggleMicButtonPressed: toggleMic,
              onToggleCameraButtonPressed: toggleCamera,
              onHLSButtonPressed: canToggleHls ? toggleHls : null,
            ),
          ],
        ),
      ),
    );
  }
}
