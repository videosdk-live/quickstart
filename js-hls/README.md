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
   cd quickstart/js-hls
   ```

2. Create a new file `config.js` and copy the data of `config.example.js` into it.

3. Set both tokens in `config.js`. Generate them at [API Keys](https://app.videosdk.live/api-keys).

   ```js
   export const HOST_TOKEN = "Your host token";
   export const AUDIENCE_TOKEN = "Your audience token";
   ```

4. Run the app

   ```sh
   npm install
   npm run dev
   ```

<br/>

## Host and Audience

This sample uses `@videosdk.live/js-sdk` 2.0.0-beta.3. The token's grant decides what you may do:

- Host token: `canPublish`, `canSubscribe` and `canToggleHls`. Add `canModerateMedia` to pin the host in the live stream's layout; without it the app does not pin.
- Audience token: `canSubscribe` only. The audience watches the HLS stream.

`room.hls` holds the state of the stream; the app plays `hls.urls.playbackUrl` once it is `live` and `playable`.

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

[Read the documentation](https://docs.videosdk.live/) to start using VideoSDK.

## Community

- [Discord](https://discord.gg/Gpmj6eCq5u) - To get involved with the Video SDK community, ask questions and share tips.
- [Twitter](https://twitter.com/video_sdk) - To receive updates, announcements, blog posts, and general Video SDK tips.
