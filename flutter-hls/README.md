# Video SDK for Flutter (Android and iOS)

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/quick-start-ils)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.gg/bGZtAbwvab)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs.

This sample uses Flutter SDK 6.0.0-beta.1 and follows the [HLS Quick Start](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/quick-start-ils).

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

- Get familiarized with [Authentication and Tokens](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/authentication-and-tokens)

<br/>

## Prerequisites

- Flutter 3.41 or later
- Valid Video SDK [Account](https://app.videosdk.live/)
- The SDK runs on Android and iOS only. Web, macOS and Windows are not supported.
- If your target platform is Android:
  - Android 7.0 (API level 24) or later
  - An arm64 Android device, or an emulator with an arm64-v8a system image. 32-bit ARM devices and x86/x86_64 emulators are not supported.
  - Android Studio (Latest version recommended)
- If your target platform is iOS:
  - iOS 18.0 or later
  - macOS with Xcode (Latest version recommended)
  - An iPhone or iPad, or the iOS Simulator on a Mac with Apple silicon. The Simulator on an Intel Mac is not supported.

See [Supported Device OS](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/supported-browser-and-device-os) and [Known Issues](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/known-issues) for details.

<br/>

## Run the Sample App

### 1. Clone the sample project

Clone the repository to your local environment.

```js
git clone https://github.com/videosdk-live/quickstart.git
cd quickstart/flutter-hls
```

### 2. Install the dependecies

Install all the dependecies to run the project.

```js
flutter pub get
```

### 3. Update the api_call.dart file

Update `lib/api_call.dart` with two tokens generated from [VideoSDK Dashboard](https://app.videosdk.live/api-keys): one for hosts and one for the audience.

```dart
// Grant: canPublish, canSubscribe, canToggleHls, canModerateMedia
String token = "<Generated-from-dashboard>";

// Grant: canSubscribe only
String audienceToken = "<Generated-from-dashboard>";
```

### 4. Run the sample app

Bingo, it's time to push the launch button.

```js
flutter run
```

<br/>

## Key Concepts

- `Room` - A Room represents Real time audio and video communication.
- `Sessions` - A particular duration you spend in a given room is a referred as session, you can have multiple session of a particular roomId.
- `Participant` - Participant represents someone who is attending the room's session, `VideoSDK.me` represents self (You), for this self, other participants are `remote participants`.
- `MediaState` - The state of a participant's camera or mic, such as `live` or `off`. `VideoView` shows a participant's camera.
- `Grant` - What your token lets you do. A host's token can publish; an audience token only subscribes and watches the HLS stream.

<br/>

## Project Configuration

This sample is already configured. To use the SDK in your own app, follow [Integrate Flutter SDK](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/flutter-sdk).

### pubspec.yaml

```yaml
dependencies:
  videosdk: 6.0.0-beta.1
  # Version 13 needs Android Gradle Plugin 9.
  permission_handler: ^12.0.1
  http: ^1.3.0
  flutter_vlc_player: ^7.4.4

flutter:
  # The SDK's iOS plugin ships as a Swift Package.
  config:
    enable-swift-package-manager: true
```

### Android

Add all the following permissions to `android/app/src/main/AndroidManifest.xml`.

```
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

In `android/app/build.gradle.kts`, use Java 17, turn on core library desugaring, set `minSdk` to 24 and build for arm64-v8a only:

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

Add this line to `android/gradle.properties`, so Flutter does not add its own ABIs to the filter:

```
disable-abi-filtering=true
```

For release builds, keep the SDK's classes in `android/app/proguard-rules.pro`:

```
-keep class videosdk.org.** { *; }
-dontwarn videosdk.org.**
```

### iOS

Add the following entry to your Info.plist file, located at `<project root>/ios/Runner/Info.plist`:

```
<key>NSCameraUsageDescription</key>
<string>$(PRODUCT_NAME) Camera Usage!</string>
<key>NSMicrophoneUsageDescription</key>
<string>$(PRODUCT_NAME) Microphone Usage!</string>
```

Set the iOS deployment target to 18.0 in Xcode, and `platform :ios, '18.0'` in `ios/Podfile`.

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

## [Join a Room](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/setup-call/join-meeting)

- You are `VideoSDK.me`. Set your name, then `join()` returns the `Room`. The sample's audience joins with `autoSubscribe: false`, because it watches the HLS stream.
- `join()` throws a `VideoSDKException` if the room cannot be joined.

```dart
final me = VideoSDK.me;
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

On Android, the SDK does not ask for camera and microphone permission. Ask with `VideoSDK.requestPermissions()` before a host turns them on.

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

## [Leave or End Room](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/setup-call/leave-end-meeting)

```dart
// Only one participant will leave/exit the room; the rest of the participants will remain.
await room.leave();

// The room will come to an end for each and every participant. So, use this function in accordance with your requirements.
await room.end();
```

<br/>

## [Start HLS](https://docs.videosdk.live/flutter/guide/interactive-live-streaming/integrate-hls/start-hls)

```dart
// start hls
await room.startHls(
  config: const HlsConfig(
    layout: OutputLayout(
      type: LayoutType.spotlight,
      priority: LayoutPriority.pin,
      gridSize: 20,
    ),
    theme: OutputTheme.dark,
    quality: OutputQuality.high,
    orientation: OutputOrientation.portrait,
  ),
);
```

<br/>

## [Stop HLS](https://docs.videosdk.live/flutter/guide/interactive-live-streaming/integrate-hls/stop-hls)

```dart
// stop hls
await room.stopHls();
```

<br/>

## [HLS State](https://docs.videosdk.live/flutter/api/sdk-reference/room-class/events#hlsstatechanged)

`room.hls` holds the state of the stream: read its `.value`, or rebuild on each change with a `ValueListenableBuilder`. Play `urls.playbackUrl` once the state is `ServiceLive` and `playable`.

```dart
ValueListenableBuilder<ServiceState?>(
  valueListenable: room.hls,
  builder: (context, hls, _) => switch (hls) {
    ServiceLive(:final urls?, playable: true) => Text(urls.playbackUrl),
    ServiceFailed(:final error) => Text("HLS failed: ${error.code}"),
    _ => const Text("Host has not started the HLS"),
  },
);
```

<br/>

## [Listen for Room Events](https://docs.videosdk.live/flutter/api/sdk-reference/room-class/events)

The room's state keeps itself current, and events that mark a moment are streams.

```dart
VideoSDK.me.roomLeft.listen((event) {
  // You left the room, or a host removed you: event.reason.
});

room.participantJoined.listen((event) {
  // A new participant joined the room: event.participant.
});

room.participantLeft.listen((event) {
  // A participant left the room: event.participant, event.reason.
});

VideoSDK.errors.listen((event) {
  // A failure with no call to throw from: event.error.code.
});
```

<br/>

If you want to learn more about the SDK, read the Complete Documentation of [Flutter VideoSDK](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/flutter-sdk)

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
