import 'dart:convert';
import 'package:http/http.dart' as http;

//Auth token we will use to generate a room and connect to it
//Grant: canPublish, canSubscribe, canModerateMedia
String token = "<GENERATED_TOKEN_HERE>";

//Auth token the audience joins with. Grant: canSubscribe only
String audienceToken = "<GENERATED_TOKEN_HERE>";

// API call to create livestream
Future<String> createLivestream() async {
  final Uri getlivestreamIdUrl =
      Uri.parse('https://api.videosdk.live/v2/rooms');
  final http.Response liveStreamIdResponse =
      await http.post(getlivestreamIdUrl, headers: {
    "Authorization": token,
  });

  if (liveStreamIdResponse.statusCode != 200) {
    throw Exception(json.decode(liveStreamIdResponse.body)["error"]);
  }
  var liveStreamID = json.decode(liveStreamIdResponse.body)['roomId'];
  return liveStreamID;
}

// Reads canPublish from the token's grant before joining; a token that cannot
// be read is left for join() to refuse.
bool tokenAllowsPublishing(String token) {
  if (token.isEmpty) return false;
  try {
    final payload = base64Url.normalize(token.split('.')[1]);
    final claims = json.decode(utf8.decode(base64Url.decode(payload)));
    return claims['grant']['canPublish'] == true;
  } catch (_) {
    return true;
  }
}
