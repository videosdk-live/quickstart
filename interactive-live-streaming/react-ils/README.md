# VideoSDK Interactive Live Streaming for React

[![Documentation](https://img.shields.io/badge/Read-Documentation-blue)](https://docs.videosdk.live/react/guide/video-and-audio-calling-api-sdk/getting-started)
[![Discord](https://img.shields.io/discord/876774498798551130?label=Join%20on%20Discord)](https://discord.gg/kgAvyxtTxv)
[![Register](https://img.shields.io/badge/Contact-Know%20More-blue)](https://app.videosdk.live/signup)

A web app where hosts publish their camera and mic and an audience watches and listens in real time.

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

### Prerequisites

- React 18 or later
- Node.js 20.19 or later
- Valid [Video SDK Account](https://app.videosdk.live/signup)

## Run the Sample App

### Step 1: Clone the sample project

```js
git clone https://github.com/videosdk-live/quickstart.git
cd quickstart/interactive-live-streaming/react-ils
```

### Step 2: Update the `src/API.js` file.

Set `authToken` (host) and `audienceToken` (audience) to tokens generated from [VideoSDK Dashboard](https://app.videosdk.live/api-keys).

### Step 3: Install the dependencies

```js
npm install
```

### Step 4: Run the App

```js
npm run dev
```

<br/>

## Host and Audience

The token's grant decides what you may do: the host token needs `canPublish` and `canSubscribe`, the audience token `canSubscribe` only. To switch role, the app leaves and joins again with the other token.

```js
const { grant } = useRoom();
const isHost = grant?.canPublish;
```

<br/>

## Documentation

[Read the documentation](https://docs.videosdk.live/) to start using VideoSDK.

## Community

- [Discord](https://discord.gg/Gpmj6eCq5u) - To get involved with the Video SDK community, ask questions and share tips.
- [Twitter](https://twitter.com/video_sdk) - To receive updates, announcements, blog posts, and general Video SDK tips.
