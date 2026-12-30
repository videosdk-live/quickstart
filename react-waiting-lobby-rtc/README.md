# VideoSDK for React JS

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/concept-and-architecture)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.gg/kgAvyxtTxv)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

At Video SDK, we’re building tools to help companies create world-class collaborative products with capabilities of live audio/videos, compose cloud recordings/rtmp/hls and interaction APIs

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

- Get familiarized with [Authentication and tokens](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/authentication-and-token)

<br/>

### Prerequisites

- React Js 16 or later
- Node 10 or later
- Valid [Video SDK Account](https://app.videosdk.live/signup)

## Run the Sample App

### Step 1: Clone the sample project

Clone the repository to your local environment.

```js
git clone https://github.com/videosdk-live/quickstart.git
cd quickstart/react-waiting-lobby-rtc/
```

### Step 2: Update the `API.js` file.

Create two tokens on your backend and put them in `API.js`. A room is created with the host token.

- `hostToken` joins at once and lets guests in: it needs `canJoinDirectly`, `canModerateLobby`, `canPublish` and `canSubscribe`.
- `guestToken` waits in the lobby: it needs `canPublish` and `canSubscribe`, without `canJoinDirectly`.

### Step 3: Install the dependecies

Install all the dependecies to run the project.

```js
npm install
```

### Step 4: Run the Sample App

Bingo, it's time to push the launch button.

```js
npm run start
```

<br/>

## Key Concepts

- `Room` - A Room represents Real time audio and video communication.
- `Sessions` - A particular duration you spend in a given room is a referred as session, you can have multiple session of a particular roomId.
- `Participant` - Participant represents someone who is attending the room's session, `me` (from `useMe`) represents self (You), for this self, other participants are `remote participants`.
- `Media` - A participant's `cameras` and `microphones`, one entry per device, each with `on` (is it on?) and `state` (such as `"live"` or `"muted"`). `VideoView` shows a participant's camera; the call's sound plays by itself.

<br/>

## Token Generation

Token is used to create and validate a room using API and also initialise a room.

🛠️ `Development Environment`:

- You may use a temporary token for development. To create a temporary token, go to VideoSDK [dashboard](https://app.videosdk.live/api-keys) .

🌐 `Production Environment`:

- You must set up an authentication server to authorise users for production. To set up an authentication server, refer to our official example repositories. [videosdk-rtc-api-server-examples](https://github.com/videosdk-live/videosdk-rtc-api-server-examples)

<br/>

## API: Create and Validate room

- `create room` - Please refer this [documentation](https://docs.videosdk.live/api-reference/realtime-communication/create-room) to create room.
- `validate room`- Please refer this [documentation](https://docs.videosdk.live/api-reference/realtime-communication/validate-room) to validate the roomId.

<br/>

## [Initialize a Room](https://docs.videosdk.live/react/api/sdk-reference/meeting-provider)

- You can initialize the room using `RoomProvider`. Room Provider simplifies configuration of room with by wrapping up core logic with `react-context`. `autoSubscribe` receives everyone's audio and video.

```js
<RoomProvider
  roomId={"room-id"}
  token={"token"}
  name={"Participant Name"}
  micEnabled
  cameraEnabled
  roomOptions={{ autoSubscribe: true }}
  joinWithoutUserInteraction // Boolean
></RoomProvider>
```

- Without `joinWithoutUserInteraction`, `join()` from `useRoom` joins the room; it rejects with a `VideoSDKError` if the room cannot be joined.

```js
const { join } = useRoom();

const onClick = async () => {
  await join();
};
```

<br/>

## [Enable/Disable Local Webcam](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/handling-media/on-off-camera)

```js
const { cameras, setCamera } = useMe();

const onClick = async () => {
  // Enable/Disable Webcam in Room
  await setCamera(!cameras.some((camera) => camera.on));
};
```

<br/>

## [Mute/Unmute Local Audio](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/handling-media/mute-unmute-mic)

```js
const { microphones, setMic } = useMe();

const onClick = async () => {
  // Enable/Disable Mic in Room
  await setMic(!microphones.some((microphone) => microphone.on));
};
```

The token's grant decides what you may do, so the app shows these buttons only with `canPublish`:

```js
const { grant } = useRoom();
const canPublish = grant?.canPublish;
```

<br/>

## [Leave or End Room](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/setup-call/leave-end-room)

```js
const { leave, end } = useRoom();

const onClick = () => {
  // Leave Room; this also turns off your camera, mic and everything else the call opened
  leave();
};

const onClickEnd = () => {
  //End Room for everyone, instead of leaving
  end();
};
```

<br/>

## [Room Event callbacks](https://docs.videosdk.live/react/api/sdk-reference/use-meeting/events)

By registering callback handlers, VideoSDK sends callbacks to the client app whenever there is a change or update in the room after a user joins.

```js
function onRoomLeft() {
  // This event will be emitted when you left the room.
  console.log("onRoomLeft");
}

useMe({ onRoomLeft });
const { id, room } = useRoom();

useEffect(() => {
  // There is no onRoomJoined: you have joined once `room` is no longer null.
  if (room) console.log("joined", id);
}, [room]);
```

<br/>

If you want to learn more about the SDK, read the Complete Documentation of [React VideoSDK](https://docs.videosdk.live/react/api/sdk-reference/setup)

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
