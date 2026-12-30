# Video SDK for Flutter (Android and iOS) - Riverpod Quickstart

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/quick-start-riverpod)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.com/invite/f2WsNDN9S5)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs.

This sample uses Flutter SDK **6.0.0-beta.3** with Riverpod for state management. See also [Quick Start in Flutter using Riverpod](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/quick-start-riverpod).

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

- Get familiarized with [Authentication and Tokens](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/authentication-and-token)

<br/>

## Prerequisites

- Flutter 3.41 or later
- Valid Video SDK [Account](https://app.videosdk.live/)
- Android: Android Studio, and an **arm64** Android device (Android 7.0 / API 24 or later) or an emulator with an **arm64-v8a** system image. x86 and x86_64 emulators are not supported.
- iOS: macOS with Xcode, and an iPhone or iPad on **iOS 18.0** or later. The iOS Simulator works only on a Mac with Apple silicon.
- Web, macOS and Windows are not supported by the SDK.

<br/>

## Run the Sample App

### 1. Clone the sample project

Clone the repository to your local environment.

```sh
git clone https://github.com/videosdk-live/quickstart.git
cd quickstart/flutter-rtc/quickstart_riverpod
```

### 2. Install the dependencies

Install all the dependencies to run the project.

```sh
flutter pub get
```

### 3. Update the api_call.dart file

Update `token` in the `lib/api_call.dart` file with your Authentication Token generated from [VideoSDK Dashboard](https://app.videosdk.live/api-keys).

```dart
String token = "<Generated-from-dashboard>";
```

### 4. Run the sample app

Bingo, it's time to push the launch button.

```sh
flutter run
```

<br/>

## How the state works

`RoomController`, a Riverpod `Notifier`, joins the room, watches the SDK's live values (who is in the room, their cameras, your mic and camera) and sets a new `RoomViewState` on each change. The widgets rebuild with `ref.watch`.

The provider is declared by hand, so there is no code to generate. `riverpod_generator` does not resolve together with `videosdk` 6.0.0-beta.3, which pins `analyzer`, `build` and `source_gen` to exact versions.

- `lib/riverpod/room_controller.dart` - the provider: join, leave, mic and camera
- `lib/riverpod/room_view_state.dart` - what the screen shows

<br/>

## Key Concepts

- `Room` - A Room represents Real time audio and video communication.
- `Sessions` - A particular duration you spend in a given room is a referred as session, you can have multiple session of a particular roomId.
- `Participant` - Participant represents someone who is attending the room's session, `VideoSDK.me` represents self (You), for this self, other participants are `remote participants`.
- `MediaState` - The state of a participant's camera or mic, such as `live` or `off`. `VideoView` shows a participant's camera.

<br/>

## Project Configuration

This sample is already configured. If you are adding the SDK to your own app, follow [Install the Flutter SDK](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/flutter-sdk). In short:

### Dependencies

```yaml
dependencies:
  videosdk: 6.0.0-beta.3
  permission_handler: ^12.0.1
  http: ^1.4.0
  flutter_riverpod: ^3.4.3
```

### Android

Add the following permissions to `android/app/src/main/AndroidManifest.xml`.

```xml
<uses-feature android:name="android.hardware.camera" />
<uses-feature android:name="android.hardware.camera.autofocus" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.CHANGE_NETWORK_STATE" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
<uses-permission android:name="android.permission.INTERNET"/>
<uses-permission android:name="android.permission.FOREGROUND_SERVICE"/>
<uses-permission android:name="android.permission.WAKE_LOCK" />
```

In `android/app/build.gradle.kts`, use Java 17, turn on core library desugaring, set `minSdk` to 24 or higher and build for arm64-v8a only:

```kotlin
android {
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        isCoreLibraryDesugaringEnabled = true
    }

    defaultConfig {
        minSdk = 24
        ndk {
            abiFilters.add("arm64-v8a")
        }
    }
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
}
```

Add `disable-abi-filtering=true` to `android/gradle.properties`, and keep the SDK's classes in release builds with `android/app/proguard-rules.pro`:

```
-keep class videosdk.org.** { *; }
-dontwarn videosdk.org.**
```

### iOS

Add the following entries to `ios/Runner/Info.plist`:

```xml
<key>NSCameraUsageDescription</key>
<string>$(PRODUCT_NAME) Camera Usage!</string>
<key>NSMicrophoneUsageDescription</key>
<string>$(PRODUCT_NAME) Microphone Usage!</string>
```

Turn on Swift Package Manager in `pubspec.yaml`, and set the iOS deployment target to 18.0:

```yaml
flutter:
  config:
    enable-swift-package-manager: true
```

<br/>

## Token Generation

Token is used to create and validate a room using API and also initialise a room.

🛠️ `Development Environment`:

- For development, you can use temporary token. Visit VideoSDK [dashboard](https://app.videosdk.live/api-keys) to generate temporary token.

🌐 `Production Environment`:

- For production, you have to set up an authentication server to authorize users. Follow our official example repositories to setup authentication server, [videosdk-rtc-api-server-examples](https://github.com/videosdk-live/videosdk-rtc-api-server-examples)

<br/>

## API: Create and Validate room

- `create room` - Please refer this [documentation](https://docs.videosdk.live/api-reference/realtime-communication/create-room) to create room.
- `validate room`- Please refer this [documentation](https://docs.videosdk.live/api-reference/realtime-communication/validate-room) to validate the roomId.

<br/>

## [Join a Room](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/setup-call/join-room)

- You are `VideoSDK.me`. Turn on your camera and mic, set your name, then `join()` returns the `Room`. `autoSubscribe` receives everyone's audio and video.
- On Android, the SDK does not ask for camera and microphone permission. Ask before you turn them on. `join()` throws a `VideoSDKException` if the room cannot be joined.

```dart
await VideoSDK.requestPermissions();

final me = VideoSDK.me;
await me.setCamera(true);
await me.setMic(true);
await me.setName("Guest");
try {
  Room room = await me.join(
    "abcd-efgh-ijkl",
    "YOUR TOKEN",
    options: const RoomOptions(autoSubscribe: true),
  );
} on VideoSDKException catch (error) {
  // Show error.code
}
```

<br/>

## [Mute/Unmute Local Audio](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/handling-media/mute-unmute-mic)

```dart
// unmute mic
await VideoSDK.me.setMic(true);

// mute mic
await VideoSDK.me.setMic(false);
```

<br/>

## [Enable/Disable Local Webcam](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/handling-media/on-off-camera)

```dart
// enable webcam
await VideoSDK.me.setCamera(true);

// disable webcam
await VideoSDK.me.setCamera(false);
```

<br/>

## [Leave or End Room](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/setup-call/leave-end-room)

```dart
// Only one participant will leave/exit the room; the rest of the participants will remain.
await room.leave();
// Leaving also turns off your camera, mic and everything else the call opened.

// The room will come to an end for each and every participant. So, use this function in accordance with your requirements.
await room.end();
```

These actions return a `Future` that throws a `VideoSDKException` when the action fails, so await them inside `try` / `catch`.

<br/>

## [Listen for Room Events](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/get-notified/room-state)

The room's state keeps itself current: read a field's `.value`, or rebuild on each change with a `ValueListenableBuilder`. Events that mark a moment are streams.

```dart
// The room you are in: null before the join, and again once you leave, a host removes you or the room ends.
VideoSDK.me.room.value;

// Everyone else in the room, kept current, including those already there when you joined.
ValueListenableBuilder<List<RemoteParticipant>>(
  valueListenable: room.participants,
  builder: (context, participants, _) => Text("${participants.length} others"),
);

VideoSDK.me.roomLeft.listen((event) {
  // This event will be emitted when a localParticipant(you) left the room, or a host removed you: event.reason.
});

room.participantJoined.listen((event) {
  // This event will be emitted when a new participant joined the room: event.participant.
});

room.participantLeft.listen((event) {
  // This event will be emitted when a joined participant left the room: event.participant, event.reason.
});

VideoSDK.errors.listen((event) {
  // This event will be emitted for every failure with no call to throw from, the room's included: event.error.code.
});
```

Streams on `VideoSDK.me` and `VideoSDK.errors` outlive the room, so cancel the `StreamSubscription` that `listen` returns.

<br/>

## [Listen for Media Events](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/get-notified/participant-state)

Each participant, you included, has `cameras` and `microphones` lists, one entry per device, and `screen` for a screen share. Each camera and mic has `on` (is it on?) and `state`, such as `live` or `muted`.

```dart
ValueListenableBuilder<List<Camera>>(
  valueListenable: participant.cameras,
  // Rebuilds whenever the participant's cameras change
  builder: (context, cameras, _) =>
      Text(cameras.any((camera) => camera.on) ? "Camera on" : "Camera off"),
);

// Or read it once
participant.microphones.value.any((mic) => mic.on);
```

Show a participant's camera with `VideoView(participant: participant)`.

If you want to learn more about the SDK, read the Complete Documentation of [Flutter VideoSDK](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/concept-and-architecture)

<br/>

## Examples

- [Prebuilt SDK Examples](https://github.com/videosdk-live/videosdk-rtc-prebuilt-examples)
- [JavaScript SDK Example](https://github.com/videosdk-live/videosdk-rtc-javascript-sdk-example)
- [React JS SDK Example](https://github.com/videosdk-live/videosdk-rtc-react-sdk-example)
- [React Native SDK Example](https://github.com/videosdk-live/videosdk-rtc-react-native-sdk-example)
- [Flutter SDK Example](https://github.com/videosdk-live/videosdk-rtc-flutter-sdk-example)
- [Android SDK Example](https://github.com/videosdk-live/videosdk-rtc-android-java-sdk-example)
- [iOS SDK Example](https://github.com/videosdk-live/videosdk-rtc-ios-sdk-example)

## Documentation

[Read the documentation](https://docs.videosdk.live/) to start using Video SDK.

<br/>

## Community

- [Discord](https://discord.gg/Gpmj6eCq5u) - To get involved with the Video SDK community, ask questions and share tips.
- [Twitter](https://twitter.com/video_sdk) - To receive updates, announcements, blog posts, and general Video SDK tips.
