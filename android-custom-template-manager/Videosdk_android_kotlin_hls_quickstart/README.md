<p align="center">
<img width="400" src="https://static.videosdk.live/videosdk_logo_website_black.png"/>
</p>

---

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/getting-started)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.gg/bGZtAbwvab)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs.

## Interactive Livestream (HLS)

- Interactive live stream (HLS) is a media streaming protocol for delivering visual and audio media to viewers over the internet.
- Interactive live stream (HLS) allows you to distribute content and ensure excellent viewing experiences across devices, playback platforms, and network conditions. It is the ideal protocol for streaming video to large audiences scattered across geographies.

<p align="center">
<img src="https://cdn.videosdk.live/website-resources/docs-resources/mobile_hls.png"/>
</p>

- VideoSDK also allows you to configure the interactive livestream layouts in numerous ways like by simply setting different prebuilt layouts in the configuration or by providing your own [custom template](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/recording/custom-template) to do the livestream according to your layout choice.

<br/>

> **Note** :
>
> With VideoSDK, you can also use your own custom designed layout template to livestream the meetings. In order to use the custom template, you need to create a template for which you can [follow these guide](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/recording/custom-template). Once you have setup the template, you can use the [REST API to start](https://docs.videosdk.live/api-reference/realtime-communication/start-hlsStream) the livestream with the `templateURL` parameter.

<br/>

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

- Get familiarized with [API key and Secret key](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/signup-and-create-api).

- Get familiarized with [Token](https://docs.videosdk.live/android/guide/video-and-audio-calling-api-sdk/server-setup).

<br/>

## Prerequisites

- Development environment requirements:
  - [Java Development Kit](https://www.oracle.com/java/technologies/downloads/)
  - A recent version of Android Studio
- An ARM Android device (or an `arm64-v8a` emulator image) running Android 7.0 (API 24) or later
- Android Studio with JDK 17 or later; VideoSDK Android 4.x is Kotlin only and is installed from the Maven Central snapshot repository (`4.0.0-beta.3-SNAPSHOT`)
- Valid [Video SDK Account](https://app.videosdk.live/)

<br/>

## Run the Sample Project

### 1. Clone the sample project

Clone the repository to your local environment.

```js
git clone https://github.com/videosdk-live/quickstart.git
```

### 2. Update the JoinActivity.kt file

Generate temporary token from [Video SDK Account](https://app.videosdk.live/signup).

```kotlin title="JoinActivity.kt"
private val hostToken = "YOUR_TOKEN"
private val viewerToken = "YOUR_TOKEN"
```

### 3. Run the sample app

Run the android app with **Shift+F10** or the **▶ Run** from toolbar.

<br/>

## Tokens and grants

The token decides what you may do in a room. Generate tokens on the [API Keys](https://app.videosdk.live/api-keys) page or on your own server.

- Host token: `canJoinDirectly`, `canPublish`, `canSubscribe`, `canModerateMedia`, `canToggleHls`.
- Viewer token: `canJoinDirectly`, `canSubscribe`.

## Key concepts

- `VideoSDK.me` - You. Join a room, turn your camera and mic on or off, and listen for `roomLeft`.
- `Room` - The room you are in. `room.participants` lists the others and changes as people join and leave.
- `Participant` - One person. `participant.attach(view)` shows their camera in a `VideoSDKVideoView`.

## Join a room

```kotlin
lifecycleScope.launch {
    try {
        VideoSDK.me.setName("John Doe")
        val room = VideoSDK.me.join(roomId, token, RoomOptions(autoSubscribe = true))
        VideoSDK.me.setCamera(on = true)
        VideoSDK.me.setMic(on = true)
        room.participants.collect { others -> /* update your list */ }
    } catch (e: VideoSDKException) {
        Log.e("VideoSDK", "Failed: ${e.code}")
    }
}
```

## Start and watch HLS

```kotlin
// the host starts and stops the stream
room.startHls(HlsConfig(layout = OutputLayout(type = LayoutType.SPOTLIGHT)))
room.stopHls()

// the viewer plays it once the server has it ready
room.hls.collect { state ->
    val url = (state as? ServiceState.Live)?.takeIf { it.playable }?.urls?.playbackUrl
}
```

The player is `ExoPlayer`.

## Custom template

The host starts HLS through the REST API with your `templateUrl` (see `SpeakerFragment.kt`), and sends messages to the template with `me.send(message, tag, SendOptions(persist = true))`. Replace the demo `templateUrl` with your own template.

## Leave

```kotlin
room.leave()
```

## Android Permission

Add all the following permissions to AndroidManifest.xml file.

```
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.CAMERA" />
```

<br/>

## Token Generation

Token is used to create and validate a meeting using API and also initialise a meeting.

🛠️ `Development Environment`:

- For development, you can use temporary token. Visit VideoSDK [dashboard](https://app.videosdk.live/api-keys) to generate temporary token.

🌐 `Production Environment`:

- For production, you have to set up an authentication server to authorize users. Follow our official example repositories to setup authentication server, [videosdk-rtc-api-server-examples](https://github.com/videosdk-live/videosdk-rtc-api-server-examples)

<br/>

## API: Create and Validate meeting

- `create meeting` - Please refer this [documentation](https://docs.videosdk.live/api-reference/realtime-communication/create-room) to create meeting.
- `validate meeting`- Please refer this [documentation](https://docs.videosdk.live/api-reference/realtime-communication/validate-room) to validate the meetingId.

<br/>

## Examples

- [Prebuilt SDK Examples](https://github.com/videosdk-live/videosdk-rtc-prebuilt-examples)
- [JavaScript SDK Example](https://github.com/videosdk-live/videosdk-rtc-javascript-sdk-example)
- [React JS SDK Example](https://github.com/videosdk-live/videosdk-rtc-react-sdk-example)
- [React Native SDK Example](https://github.com/videosdk-live/videosdk-rtc-react-native-sdk-example)
- [Flutter SDK Example](https://github.com/videosdk-live/videosdk-rtc-flutter-sdk-example)
- [Android SDK Example](https://github.com/videosdk-live/videosdk-rtc-android-java-sdk-example)
- [iOS SDK Example](https://github.com/videosdk-live/videosdk-rtc-ios-sdk-example)

<br/>

## Documentation

[Read the documentation](https://docs.videosdk.live/) to start using Video SDK.

<br/>

## Community

- [Discord](https://discord.gg/Gpmj6eCq5u) - To get involved with the Video SDK community, ask questions and share tips.
- [Twitter](https://twitter.com/video_sdk) - To receive updates, announcements, blog posts, and general Video SDK tips.
