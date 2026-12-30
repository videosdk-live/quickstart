import 'dart:developer';
import 'package:flutter/material.dart';
import 'package:videosdk/videosdk.dart';

class SettingDialog extends StatelessWidget {
  const SettingDialog({super.key});

  // Sends the text on the tag, then closes the dialog.
  Future<void> publish(BuildContext context, String tag,
      TextEditingController controller) async {
    try {
      await VideoSDK.me.send(controller.text, tag);
      controller.clear();
      if (context.mounted) Navigator.pop(context);
    } on VideoSDKException catch (error) {
      log("Could not publish on $tag: ${error.code}");
    }
  }

  @override
  Widget build(BuildContext context) {
    final backgroundColorController = TextEditingController();
    final messageController = TextEditingController();
    return Dialog(
      backgroundColor: Colors.grey.shade800,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.0)),
      child: SizedBox(
        height: 200.0,
        width: 330.0,
        child: Padding(
          padding: const EdgeInsets.all(8.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: <Widget>[
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      style: const TextStyle(color: Colors.white),
                      decoration: const InputDecoration(
                        hintText: 'Enter Color',
                      ),
                      controller: backgroundColorController,
                    ),
                  ),
                  const SizedBox(
                    width: 5.0,
                  ),
                  ElevatedButton(
                    onPressed: () =>
                        publish(context, "CHANGE_BACKGROUND", backgroundColorController),
                    child: const Padding(
                      padding: EdgeInsets.all(8.0),
                      child: Text('Change Livestream \n       Background'),
                    ),
                  ),
                ],
              ),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      style: const TextStyle(color: Colors.white),
                      decoration: const InputDecoration(
                        hintText: 'Enter Message',
                      ),
                      controller: messageController,
                    ),
                  ),
                  const SizedBox(
                    width: 5.0,
                  ),
                  ElevatedButton(
                    onPressed: () =>
                        publish(context, "VIEWER_MESSAGE", messageController),
                    child: const Padding(
                      padding: EdgeInsets.all(14.0),
                      child: Text('Notify User'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
