# VideoSDK for iOS

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/ios/guide/video-and-audio-calling-api-sdk/quick-start)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.com/invite/f2WsNDN9S5)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs.

This sample follows the [iOS Quick Start](https://docs.videosdk.live/ios/guide/video-and-audio-calling-api-sdk/quick-start).

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

<br/>

## Prerequisites

- macOS with Xcode
- An iPhone or iPad on **iOS 16.1** or later
- Valid Video SDK [Account](https://app.videosdk.live/)

<br/>

## Run the Sample App

### 1. Clone the sample project

Clone the repository to your local environment.

```sh
git clone https://github.com/videosdk-live/quickstart.git
cd quickstart/ios-rtc
open iOSQuickStartDemo.xcodeproj
```

### 2. Update the APIService.swift file

Update `TOKEN_STRING` in `iOSQuickStartDemo/APIService/APIService.swift` with your Authentication Token generated from [VideoSDK Dashboard](https://app.videosdk.live/api-keys).

```swift
let TOKEN_STRING: String = "<Token Generated From Videosdk Dashboard>"
```

### 3. Run the sample app

Bingo, it's time to push the launch button. Pick your device and run with **⌘R**.

<br/>

## Key Concepts

- `Room` - A Room represents Real time audio and video communication.
- `Sessions` - A particular duration you spend in a given room is a referred as session, you can have multiple session of a particular roomId.
- `Participant` - Participant represents someone who is attending the room's session, `VideoSDK.me` represents self (You), for this self, other participants are `remote participants`.
- `MediaState` - The state of a participant's camera or mic, such as `.live` or `.off`. `attach(_:)` shows a participant's camera in a view.

<br/>

## Project Configuration

This sample is already configured. If you are adding the SDK to your own app:

Add the Swift package `https://github.com/videosdk-live/videosdk-rtc-ios-spm` and `import VideoSDKRTC`.

Add the following entries to `Info.plist`:

```xml
<key>NSCameraUsageDescription</key>
<string>Allow camera access to start video.</string>
<key>NSMicrophoneUsageDescription</key>
<string>Allow microphone access to start audio.</string>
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

- You are `VideoSDK.me`. Turn on your camera and mic, set your name, then `join` returns the `Room`. `autoSubscribe` receives everyone's audio and video.
- `join` and the other actions are `async` and throw a `VideoSDKError` if they fail.

```swift
let me = VideoSDK.me

do {
    try await me.setCamera(on: true)
    try await me.setMic(on: true)
    try await me.setName("Guest")
    let room = try await me.join(
        roomID: "abcd-efgh-ijkl",
        token: "YOUR TOKEN",
        options: RoomOptions(autoSubscribe: true)
    )
} catch {
    // Show error.code
}
```

<br/>

## Mute/Unmute Local Audio

```swift
// unmute mic
try await VideoSDK.me.setMic(on: true)

// mute mic
try await VideoSDK.me.setMic(on: false)
```

<br/>

## Enable/Disable Local Camera

```swift
// enable camera
try await VideoSDK.me.setCamera(on: true)

// disable camera
try await VideoSDK.me.setCamera(on: false)
```

<br/>

## Leave or End Room

```swift
// Only one participant will leave/exit the room; the rest of the participants will remain.
await room.leave()
// Leaving also turns off your camera, mic and everything else the call opened.

// The room will come to an end for each and every participant. So, use this function in accordance with your requirements.
try await room.end()
```

<br/>

## Listen for Room Events

The room's state keeps itself current: read a field's `.value`, or watch its `publisher`, which hands over the value now and then each change. Events that mark a moment are streams, collected with `publisher` and `sink` or `for await` over `values`. Both arrive on the main thread.

```swift
var watches: [AnyCancellable] = []

// The room you are in: nil before the join, and again once you leave, a host removes you or the room ends.
VideoSDK.me.room.value

// Everyone else in the room, kept current, including those already there when you joined.
watches.append(room.participants.publisher.sink { participants in
    // Redraw the participant tiles.
})

watches.append(VideoSDK.me.roomLeft.publisher.sink { event in
    // This event will be emitted when a localParticipant(you) left the room, or a host removed you: event.reason.
})

watches.append(room.participantJoined.publisher.sink { participant in
    // This event will be emitted when a new participant joined the room.
})

watches.append(room.participantLeft.publisher.sink { event in
    // This event will be emitted when a joined participant left the room: event.participant, event.reason.
})

watches.append(VideoSDK.errors.publisher.sink { event in
    // This event will be emitted for every failure with no call to throw from, the room's included: event.error.code.
})
```

A watch lasts until its `AnyCancellable` is released. Fields and streams on `VideoSDK.me` and `VideoSDK.errors` outlive the room, so release those watches when you leave.

<br/>

## Listen for Media Events

Each participant, you included, has its own media fields: `camera`, `mic` and `screen`, each `.off`, `.live`, `.muted`, `.frozen` or `.paused`.

```swift
watches.append(participant.camera.publisher.sink { state in
    // This will be triggered whenever the participant's camera changes.
})

// Or read it once
participant.mic.value
```

Show a participant's camera with `participant.attach(videoView)` on any `UIView`.

If you want to learn more about the SDK, read the Complete Documentation of [iOS VideoSDK](https://docs.videosdk.live/ios/guide/video-and-audio-calling-api-sdk/quick-start)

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
