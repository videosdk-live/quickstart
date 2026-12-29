# VideoSDK for React Native

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/getting-started)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.gg/kgAvyxtTxv)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

- Get familiarized with [Authentication and tokens](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/authentication-and-token)

### Prerequisites

- Node.js 22.11 or later
- NPM (comes installed with Node)
- Android Studio or Xcode installed
- Valid [Video SDK Account](https://app.videosdk.live/signup)

## Run the Sample App

### Step 1: Clone the sample project

Clone the repository to your local environment.

```js
git clone https://github.com/videosdk-live/quickstart.git
cd quickstart/react-native-hls
```

### Step 2: Update the `api.js` file.

Update the `api.js` file with your host and viewer tokens generated from [VideoSDK Dashboard](https://app.videosdk.live/api-keys).

### Step 3: Install the dependecies

Install all the dependecies to run the project.

```js
npm install
```

for iOS

```js
cd ios && pod install
```

### Step 4: Start Metro Server

```js
npm run start
```

### Step 5: Run the App

Bingo, it's time to push the launch button.

```js
npm run android
npm run ios
```

<br/>

## Key Concepts

- `Room` - A Room represents Real time audio and video communication.
- `Sessions` - A particular duration you spend in a given room is a referred as session, you can have multiple session of a particular roomId.
- `Participant` - Participant represents someone who is attending the room's session, `me` (from `useMe`) represents self (You), for this self, other participants are `remote participants`.
- `Media` - A participant's `cameras` and `microphones`, one entry per device, each with `on` (is it on?) and `state` (such as `"live"` or `"muted"`). `VideoView` shows a participant's camera.

<br/>

## Token Generation

Token is used to create and validate a meeting using API and also initialise a meeting.

🛠️ `Development Environment`:

- You may use a temporary token for development. To create a temporary token, go to VideoSDK [dashboard](https://app.videosdk.live/api-keys) .

🌐 `Production Environment`:

- You must set up an authentication server to authorise users for production. To set up an authentication server, refer to our official example repositories. [videosdk-rtc-api-server-examples](https://github.com/videosdk-live/videosdk-rtc-api-server-examples)

<br/>

## API: Create and Validate meeting

- `create meeting` - Please refer this [documentation](https://docs.videosdk.live/api-reference/realtime-communication/create-room) to create meeting.
- `validate meeting`- Please refer this [documentation](https://docs.videosdk.live/api-reference/realtime-communication/validate-room) to validate the meetingId.

<br/>

## [Initialize a Room](https://docs.videosdk.live/react-native/api/sdk-reference/meeting-provider)

- `RoomProvider` joins a room and shares it with the hooks in every component below it.

```js
<RoomProvider
  roomId={"room-id"}
  token={"token"}
  name="Participant Name"
  micEnabled
  cameraEnabled
  roomOptions={{ autoSubscribe: true, eventsFrom: ['who_can_publish'] }}
>
  <Room />
</RoomProvider>
```

- Inside it, `join()` from `useRoom` joins the room; it rejects with a `VideoSDKError` if the room cannot be joined.

<br/>

## Host and Viewer

The token's grant decides what you may do. Set both tokens in `api.js`: the host token needs `canPublish`, `canSubscribe` and `canToggleHls`, the viewer token `canSubscribe` only. Add `canModerateMedia` to the host token if the host should be pinned in the live stream's layout; without it the app does not pin.

```js
const { grant } = useRoom();
const isHost = grant?.canPublish;
```

<br/>

## [Enable/Disable Local Webcam](https://docs.videosdk.live/react-native/guide/video-and-audio-calling-api-sdk/handling-media/on-off-camera)

```js
const { cameras, setCamera } = useMe();

const onClick = async () => {
  await setCamera(!cameras.some(camera => camera.on));
};
```

<br/>

## [Mute/Unmute Local Audio](https://docs.videosdk.live/react-native/guide/video-and-audio-calling-api-sdk/handling-media/mute-unmute-mic)

```js
const { microphones, setMic } = useMe();

const onClick = async () => {
  await setMic(!microphones.some(microphone => microphone.on));
};
```

<br/>

## HLS

`hls` from `useRoom` holds the state of the stream; load `hls.urls.playbackUrl` once it is `live` and `playable`.

```js
const { hls, startHls, stopHls } = useRoom();
```

<br/>

## [Leave or End Room](https://docs.videosdk.live/react-native/guide/video-and-audio-calling-api-sdk/setup-call/leave-end-meeting)

```js
const { leave, end } = useRoom();

// Leave the room
leave();

// End it for everyone
end();
```

<br/>

If you want to learn more about the SDK, read the Complete Documentation of [React Native VideoSDK](https://docs.videosdk.live/react-native/api/sdk-reference/setup)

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
