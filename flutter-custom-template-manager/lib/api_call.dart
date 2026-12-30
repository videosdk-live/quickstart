import 'dart:convert';
import 'package:http/http.dart' as http;

//Auth token we will use to generate a room and connect to it
//Grant: canPublish, canSubscribe, canToggleHls, canModerateMedia
//The host also sends it to the custom template and the Start HLS API
String token = "<Generated-from-dashboard>";

//Auth token the audience joins with. Grant: canSubscribe only
String audienceToken = "<Generated-from-dashboard>";

// API call to create room
Future<String> createRoomId() async {
  final http.Response httpResponse = await http.post(
    Uri.parse("https://api.videosdk.live/v2/rooms"),
    headers: {'Authorization': token},
  );

  // A wrong or missing token answers 401 with no roomId
  if (httpResponse.statusCode != 200) {
    throw Exception("HTTP ${httpResponse.statusCode}: ${httpResponse.body}");
  }
//Destructuring the roomId from the response
  return json.decode(httpResponse.body)['roomId'];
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
