# VideoSDK for Javascript

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/getting-started)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.gg/kgAvyxtTxv)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

<br/>

### Prerequisites

- Valid [Video SDK Account](https://app.videosdk.live/signup)
- Node.js 20.19+ or 22.12+

## Run the Sample App

1. Clone the repository to your local environment.

   ```js
   git clone https://github.com/videosdk-live/quickstart.git
   cd quickstart/js-rtc
   ```

2. Create a new file config.ts and Copy the config.example.ts file's data to config.ts file

3. Update the TOKEN in `config.ts`. Generate it at [API Keys](https://app.videosdk.live/api-keys). It needs `canPublish` and `canSubscribe`.

   ```ts
   export const TOKEN: string = "Your Token Here";
   ```

4. Run the app

   ```sh
   npm install
   npm run dev
   ```

<br/>

## How it works

This sample uses `@videosdk.live/js-sdk` 2.0.0-beta.3.

- `VideoSDK.me` is you. `me.join(roomId, token)` resolves with the `Room`.
- `setCamera` and `setMic` turn your camera and mic on or off; `cameras` and `microphones` say what is on.
- `room.participants` is everyone else. `participant.attach(video)` shows their camera.
- The token's grant decides the controls: without `canPublish` there are no mic and webcam buttons.
- A failed call rejects with a `VideoSDKError`, whose `code` says why.

## Examples

- [Prebuilt SDK Examples](https://github.com/videosdk-live/videosdk-rtc-prebuilt-examples)
- [JavaScript SDK Example](https://github.com/videosdk-live/videosdk-rtc-javascript-sdk-example)
- [React JS SDK Example](https://github.com/videosdk-live/videosdk-rtc-react-sdk-example)
- [React Native SDK Example](https://github.com/videosdk-live/videosdk-rtc-react-native-sdk-example)
- [Flutter SDK Example](https://github.com/videosdk-live/videosdk-rtc-flutter-sdk-example)
- [Android SDK Example](https://github.com/videosdk-live/videosdk-rtc-android-java-sdk-example)
- [iOS SDK Example](https://github.com/videosdk-live/videosdk-rtc-ios-sdk-example)

## Documentation

[Read the documentation](https://docs.videosdk.live/) to start using VideoSDK.

## Community

- [Discord](https://discord.gg/Gpmj6eCq5u) - To get involved with the Video SDK community, ask questions and share tips.
- [Twitter](https://twitter.com/video_sdk) - To receive updates, announcements, blog posts, and general Video SDK tips.
