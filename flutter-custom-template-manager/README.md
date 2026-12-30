# Video SDK for Flutter (Android and iOS)

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/flutter-sdk)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.gg/bGZtAbwvab)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs.

This example livestreams a room over HLS with a [custom template](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/hls/custom-template). The host can change the livestream background and send messages to the viewers. It uses Flutter SDK 6.0.0-beta.3.

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

- Get familiarized with [Authentication and Tokens](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/authentication-and-tokens)

<br/>

## Prerequisites

- Flutter 3.41 or later.
- If your target platform is iOS, your development environment must meet the following requirements:
  - macOS
  - Xcode (Latest version recommended)
  - An iPhone or iPad on iOS 18.0 or later, or the iOS Simulator on a Mac with Apple silicon. The iOS Simulator on an Intel Mac is not supported.
- If your target platform is Android, your development environment must meet the following requirements:
  - macOS, Windows or Linux
  - Android Studio (Latest version recommended)
  - An arm64 Android device on Android 7.0 (API level 24) or later, or an emulator with an arm64-v8a system image. 32-bit ARM devices and x86 or x86_64 emulators are not supported.
- Web, macOS and Windows are not supported.
- Valid Video SDK [Account](https://app.videosdk.live/)

See [Supported Device OS](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/supported-browser-and-device-os) and [Known Issues](https://docs.videosdk.live/flutter/guide/video-and-audio-calling-api-sdk/known-issues) for details.

<br/>

## Run the Sample App

### 1. Clone the sample project

Clone the repository to your local environment.

```js
git clone https://github.com/videosdk-live/quickstart.git
cd quickstart/flutter-custom-template-manager
```

### 2. Install the dependecies

Install all the dependecies to run the project.

```js
flutter pub get
```

### 3. Update the api_call.dart file

Update the api_call.dart file with your tokens generated from [VideoSDK Dashboard](https://app.videosdk.live/api-keys). The host token needs `canPublish`, `canSubscribe`, `canToggleHls` and `canModerateMedia`, the audience token `canSubscribe` only.

```js
String token = "<Generated-from-dashboard>";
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
- `Media` - A participant's `cameras` and `microphones`, one entry per device. `VideoView` shows a participant's camera.
- `Grant` - The token's grant decides what you may do. A host can publish and toggle HLS. The audience watches the HLS livestream.

<br/>

## Android Setup

Add all the following permissions to AndroidManifest.xml file.

```
    <uses-feature android:name="android.hardware.camera" />
    <uses-feature android:name="android.hardware.camera.autofocus" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CHANGE_NETWORK_STATE" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
```

In `android/app/build.gradle.kts`, use Java 17, set `minSdk` to 24 and build for arm64-v8a only:

```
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

## iOS Setup

Add the following entry to your Info.plist file, located at `<project root>/ios/Runner/Info.plist`:

```
<key>NSCameraUsageDescription</key>
<string>$(PRODUCT_NAME) Camera Usage!</string>
<key>NSMicrophoneUsageDescription</key>
<string>$(PRODUCT_NAME) Microphone Usage!</string>
```

The SDK's iOS plugin ships as a Swift Package. Turn on Swift Package Manager in `pubspec.yaml`, and set the iOS deployment target to 18.0 (`platform :ios, '18.0'` in the Podfile):

```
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

## Join a Room

`VideoSDK.me` is you. `join()` returns the `Room`, and throws a `VideoSDKException` when it fails. Ask with `VideoSDK.requestPermissions()` before the host turns on the camera and mic.

```dart
final room = await VideoSDK.me.join(
  "abcd-efgh-ijkl",
  "YOUR TOKEN",
  options: const RoomOptions(autoSubscribe: true),
);

await VideoSDK.requestPermissions();
await VideoSDK.me.setCamera(true);
await VideoSDK.me.setMic(true);
```

<br/>

## Leave or End Room

```dart
// Only you leave; the others remain.
await room.leave();

// Ends the room for everyone.
await room.end();
```

<br/>

## Start HLS with a Custom Template

To use a custom template, the host calls the [Start HLS API](https://docs.videosdk.live/api-reference/realtime-communication/start-hlsStream) with the `templateUrl`, instead of `startHls()` of the `Room` class. See `startHls()` in `lib/hls_speaker_view.dart`.

```dart
String templateUrl =
    'https://lab.videosdk.live/react-custom-template-demo?meetingId=${room.id}&token=$token';

await http.post(
  Uri.parse('https://api.videosdk.live/v2/hls/start'),
  headers: {
    'Authorization': token,
    'Content-Type': "application/json",
  },
  body: utf8.encode(json.encode({
    "roomId": room.id,
    "templateUrl": templateUrl,
    "config": {"orientation": "portrait"},
  })),
);
```

<br/>

## Stop HLS

```dart
await room.stopHls();
```

<br/>

## Send Messages to the Template

The host changes the livestream background and notifies the viewers by sending on the tags the template listens to. See `lib/setting_dialog_widget.dart`.

```dart
await VideoSDK.me.send("#1A1C22", "CHANGE_BACKGROUND");
await VideoSDK.me.send("Welcome to the livestream!", "VIEWER_MESSAGE");
```

<br/>

## HLS State

`room.hls` is a field: read `.value`, or watch it with a `VideoSDKBuilder`. A viewer plays `urls.playbackUrl` once the state is `ServiceLive` and `playable`.

```dart
VideoSDKBuilder<ServiceState?>(
  room.hls,
  (context, hls) => switch (hls) {
    ServiceLive(:final urls?, playable: true) => LivestreamPlayer(
        playbackHlsUrl: urls.playbackUrl),
    _ => const Text("Host has not started the HLS"),
  },
)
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
