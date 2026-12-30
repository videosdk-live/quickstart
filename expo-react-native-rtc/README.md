# VideoSDK for Expo React Native

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/getting-started)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.gg/kgAvyxtTxv)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs

<br/>

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

- Get familiarized with [Authentication and tokens](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/authentication-and-token)

<br/>

### Prerequisites

- Node.js 22.11 or later
- NPM (comes installed with Node)
- Android Studio or Xcode installed
- Expo Setup
- Valid [Video SDK Account](https://app.videosdk.live/signup)

## Run the Sample App

### Step 1: Clone the sample project

Clone the repository to your local environment.

```js
git clone https://github.com/videosdk-live/quickstart.git
cd quickstart/expo-react-native-rtc
```

### Step 2: Update the `api.js` file.

Update the `api.js` file with your Authentication Token generated from [VideoSDK Dashboard](https://app.videosdk.live/api-keys).

### Step 3: Install the dependecies

Install all the dependecies to run the project.

```js
npm install
```

### Step 4: Run the App

Bingo, it's time to push the launch button. The SDK has native code, so the app runs as a development build, not in Expo Go.

```js
npx expo run:android // run for Android

npx expo run:ios // run for iOS
```

<br/>

## Project Configuration

This sample is already configured in `app.json`:

- `@videosdk.live/expo-config-plugin` adds the SDK to the native projects.
- `expo-build-properties` adds the Maven snapshot repository that the Android SDK is published to.
- `with-videosdk-android.js` turns on the core library desugaring that the Android SDK needs.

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

- You can initialize the room using `RoomProvider`. It simplifies configuration of the room by wrapping up core logic with `react-context`. `autoSubscribe` receives everyone's audio and video.

```js
<RoomProvider
  roomId={"room-id"}
  token={"token"}
  name={"Participant Name"}
  micEnabled
  cameraEnabled
  roomOptions={{ autoSubscribe: true }}
></RoomProvider>
```

- Inside it, `join()` from `useRoom` joins the room; it rejects with a `VideoSDKError` if the room cannot be joined.

```js
const { join } = useRoom();

const onPress = async () => {
  await join();
};
```

<br/>

## [Enable/Disable Local Webcam](https://docs.videosdk.live/react-native/guide/video-and-audio-calling-api-sdk/handling-media/on-off-camera)

```js
const { cameras, setCamera } = useMe();

const onPress = async () => {
  try {
    await setCamera(!cameras.some((camera) => camera.on));
  } catch (error) {
    console.error(error.code);
  }
};
```

<br/>

## [Mute/Unmute Local Audio](https://docs.videosdk.live/react-native/guide/video-and-audio-calling-api-sdk/handling-media/mute-unmute-mic)

```js
const { microphones, setMic } = useMe();

const onPress = async () => {
  try {
    await setMic(!microphones.some((microphone) => microphone.on));
  } catch (error) {
    console.error(error.code);
  }
};
```

<br/>

## [Leave or End Room](https://docs.videosdk.live/react-native/guide/video-and-audio-calling-api-sdk/setup-call/leave-end-room)

```js
const { leave, end } = useRoom();

const onPress = () => {
  // Leave Room; this also turns off your camera, mic and everything else the call opened
  leave();
};

const onPressEnd = () => {
  //End Room for everyone, instead of leaving
  end();
};
```

<br/>

## [Room State](https://docs.videosdk.live/react-native/api/sdk-reference/use-meeting/events)

The hooks re-render your component whenever the room changes, so read the state instead of listening for events. `room` is `null` until you join and again after you leave, and `participants` holds everyone else in the room.

```js
function onRoomLeft({ reason }) {
  // Runs once when you leave the room, with why, such as "remove-peer" when a host removed you.
  console.log("onRoomLeft", reason);
}

useMe({ onRoomLeft });
const { id, room, participants } = useRoom();

useEffect(() => {
  // You have joined the room once room is set.
  if (room) console.log("joined", id);
}, [room]);
```

<br/>

If you want to learn more about the SDK, read the Complete Documentation of [React Native VideoSDK](https://docs.videosdk.live/react-native/api/sdk-reference/setup)

<br/>

## Examples

### Examples for Conference

- [videosdk-rtc-prebuilt-examples](https://github.com/videosdk-live/videosdk-rtc-prebuilt-examples)
- [videosdk-rtc-javascript-sdk-example](https://github.com/videosdk-live/videosdk-rtc-javascript-sdk-example)
- [videosdk-rtc-react-sdk-examplee](https://github.com/videosdk-live/videosdk-rtc-react-sdk-example)
- [videosdk-rtc-react-native-sdk-example](https://github.com/videosdk-live/videosdk-rtc-react-native-sdk-example)
- [videosdk-rtc-flutter-sdk-example](https://github.com/videosdk-live/videosdk-rtc-flutter-sdk-example)
- [videosdk-rtc-android-java-sdk-example](https://github.com/videosdk-live/videosdk-rtc-android-java-sdk-example)
- [videosdk-rtc-android-kotlin-sdk-example](https://github.com/videosdk-live/videosdk-rtc-android-kotlin-sdk-example)
- [videosdk-rtc-ios-sdk-example](https://github.com/videosdk-live/videosdk-rtc-ios-sdk-example)

### Examples for Live Streaming

- [videosdk-hls-react-sdk-example](https://github.com/videosdk-live/videosdk-hls-react-sdk-example)
- [videosdk-hls-react-native-sdk-example](https://github.com/videosdk-live/videosdk-hls-react-native-sdk-example)
- [videosdk-hls-flutter-sdk-example](https://github.com/videosdk-live/videosdk-hls-flutter-sdk-example)
- [videosdk-hls-android-java-example](https://github.com/videosdk-live/videosdk-hls-android-java-example)
- [videosdk-hls-android-kotlin-example](https://github.com/videosdk-live/videosdk-hls-android-kotlin-example)

## Documentation

[Read the documentation](https://docs.videosdk.live/) to start using VideoSDK.

## Community

- [Discord](https://discord.gg/Gpmj6eCq5u) - To get involved with the Video SDK community, ask questions and share tips.
- [Twitter](https://twitter.com/video_sdk) - To receive updates, announcements, blog posts, and general Video SDK tips.
