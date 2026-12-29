# VideoSDK Interactive Live Streaming for JavaScript

A web app where hosts publish their camera and mic and an audience watches and listens in real time.

## Setup Guide

- Sign up on [VideoSDK](https://app.videosdk.live/) and visit [API Keys](https://app.videosdk.live/api-keys) section to get your API key and Secret key.

### Prerequisites

- Node.js 20.19+ or 22.12+
- Valid [Video SDK Account](https://app.videosdk.live/signup)

## Run the Sample App

1. Clone the repository to your local environment.

   ```sh
   git clone https://github.com/videosdk-live/quickstart.git
   cd quickstart/interactive-live-streaming/js-ils
   ```

2. Create a new file `config.js` and copy the data of `config.example.js` into it.

3. Set `HOST_TOKEN` and `AUDIENCE_TOKEN` in `config.js`.

4. Run the app

   ```sh
   npm install
   npm run dev
   ```

## Host and Audience

This sample uses `@videosdk.live/js-sdk` 2.0.0-beta.1. The token's grant decides what you may do: the host token needs `canPublish` and `canSubscribe`, the audience token `canSubscribe` only. To switch role, the app leaves and joins again with the other token.

## Documentation

[Read the documentation](https://docs.videosdk.live/) to start using VideoSDK.
