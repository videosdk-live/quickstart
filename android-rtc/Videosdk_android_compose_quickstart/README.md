# VideoSDK for Android (Jetpack Compose)

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/quick-start-compose-ui)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.com/invite/f2WsNDN9S5)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs.

This sample follows the [Android Quick Start](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/quick-start-compose-ui).

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

- Get familiarized with [API key and Secret key](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/signup-and-create-api) and [Token](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/server-setup).

<br/>

## Prerequisites

- Android Studio with JDK 17
- An **arm64** Android device (Android 7.0 / API 24 or later) or an emulator with an **arm64-v8a** system image
- Valid Video SDK [Account](https://app.videosdk.live/)

<br/>

## Run the Sample App

### 1. Clone the sample project

Clone the repository to your local environment.

```sh
git clone https://github.com/videosdk-live/quickstart.git
```

Open `quickstart/android-rtc/Videosdk_android_compose_quickstart` in Android Studio.

### 2. Update the MainApplication.kt file

Update `sampleToken` in `app/src/main/java/live/videosdk/rtc/android/quickstart/MainApplication.kt` with your Authentication Token generated from [VideoSDK Dashboard](https://app.videosdk.live/api-keys).

```kotlin
val sampleToken = "YOUR_TOKEN"
```

### 3. Run the sample app

Bingo, it's time to push the launch button. Run the app with **Shift+F10** or **▶ Run** from the toolbar.

<br/>

## Key Concepts

- `Room` - A Room represents Real time audio and video communication.
- `Sessions` - A particular duration you spend in a given room is a referred as session, you can have multiple session of a particular roomId.
- `Participant` - Participant represents someone who is attending the room's session, `VideoSDK.me` represents self (You), for this self, other participants are `remote participants`.
- `MediaState` - The state of a participant's camera or mic, such as `LIVE` or `OFF`. `VideoSDKVideoView` shows a participant's camera.

<br/>

## Project Configuration

This sample is already configured. If you are adding the SDK to your own app:

Add the following permissions to `app/src/main/AndroidManifest.xml`.

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
```

To see what the SDK does while you build, set the log level, for example in `Application.onCreate()`. `setLogLevel` is a `suspend` function, so call it from a coroutine.

```kotlin
MainScope().launch { VideoSDK.setLogLevel(LogLevel.DEBUG) }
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

## [Join a Room](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/features/start-join-room)

- You are `VideoSDK.me`. Turn on your camera and mic, set your name, then `join()` returns the `Room`. `autoSubscribe` receives everyone's audio and video.
- `join()` and the other actions are `suspend` functions that throw a `VideoSDKException` if they fail.

```kotlin
val me = VideoSDK.me

lifecycleScope.launch {
    try {
        me.setCamera(on = true)
        me.setMic(on = true)
        me.setName("Guest")
        val room = me.join("abcd-efgh-ijkl", "YOUR TOKEN", RoomOptions(autoSubscribe = true))
    } catch (e: VideoSDKException) {
        // Show e.code
    }
}
```

<br/>

## [Mute/Unmute Local Audio](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/features/mic-controls)

```kotlin
// unmute mic
VideoSDK.me.setMic(on = true)

// mute mic
VideoSDK.me.setMic(on = false)
```

<br/>

## [Enable/Disable Local Camera](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/features/camera-controls)

```kotlin
// enable camera
VideoSDK.me.setCamera(on = true)

// disable camera
VideoSDK.me.setCamera(on = false)
```

<br/>

## [Leave or End Room](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/features/leave-end-room)

```kotlin
// Only one participant will leave/exit the room; the rest of the participants will remain.
room.leave()
// Leaving also turns off your camera, mic and everything else the call opened.

// The room will come to an end for each and every participant. So, use this function in accordance with your requirements.
room.end()
```

<br/>

## [Listen for Room Events](https://docs.videosdk.live/android/api/sdk-reference/meeting-class/meeting-event-listener-class)

The room and its people are fields (`StateFlow`) and streams (`Flow`): read a field now with `.value`, or collect it and follow every change. Collect them in a coroutine scope, such as `viewModelScope`.

```kotlin
VideoSDK.me.room.collect { room ->
    // The room you are in once you join; null after you leave.
}

VideoSDK.me.roomLeft.collect { event ->
    // This will be emitted when a localParticipant(you) left the room, or a host removed you: event.reason.
}

room.participants.collect { participants ->
    // Everyone else in the room, in join order; a new list each time someone joins or leaves.
}

room.participantJoined.collect { event ->
    // This will be emitted when a new participant joined the room: event.participant.
}

room.participantLeft.collect { event ->
    // This will be emitted when a joined participant left the room: event.participant, event.reason.
}

VideoSDK.errors.collect { event ->
    // This will be emitted for every failure with no call to throw from, such as the room's own: event.error.code.
}
```

`VideoSDK.me` and `VideoSDK.errors` outlive the room, so collect them once, for example in your `ViewModel`.

<br/>

## [Listen for Media Events](https://docs.videosdk.live/android/api/sdk-reference/participant-class/participant-event-listener-class)

Each participant, you included, has its camera and mic as fields.

```kotlin
participant.camera.collect { state ->
    // The participant's camera: MediaState.LIVE, OFF, MUTED, FROZEN or PAUSED.
}

participant.mic.collect { state ->
    // The participant's mic, the same way.
}

// In Compose
val camera by participant.camera.collectAsState()
```

Show a participant's camera with `participant.attach(videoView)` on a `VideoSDKVideoView`, and `participant.detach(videoView)` when the view goes away.

If you want to learn more about the SDK, read the Complete Documentation of [Android VideoSDK](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/getting-started)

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
