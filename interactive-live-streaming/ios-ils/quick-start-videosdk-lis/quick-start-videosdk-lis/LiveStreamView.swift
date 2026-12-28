//
//  LiveStreamView.swift
//  quick-start-videosdk-lis
//
//  Created by Deep Bhupatkar on 31/12/24.
//

import SwiftUI
import VideoSDKRTC

struct LiveStreamView: View {
    @Environment(\.presentationMode) var presentationMode
    @StateObject private var liveStreamViewController = LiveStreamViewController()

    let streamId: String?
    let userName: String
    let token: String

    /// Takes the stream to join, or none to create one, with your name and token.
    init(streamId: String? = nil, userName: String, token: String) {
        self.streamId = streamId
        self.userName = userName
        self.token = token
    }

    var body: some View {
        VStack {
            if let room = liveStreamViewController.room {
                VStack {
                    // Stream ID Tile
                    HStack {
                        Text("Stream ID: \(liveStreamViewController.streamID)")
                            .padding(.vertical)

                        Button(action: {
                            UIPasteboard.general.string = liveStreamViewController.streamID
                        }) {
                            Image(systemName: "doc.on.doc")
                                .foregroundColor(.blue)
                        }
                    }

                    VideoSDKBuilder(room.grant) { grant in
                        VStack {
                            List {
                                if grant.canPublish {
                                    ParticipantTile(participant: VideoSDK.me, name: "You")
                                }
                                VideoSDKBuilder(room.participants) { hosts in
                                    ForEach(hosts, id: \.id) { host in
                                        ParticipantTile(participant: host, name: nil)
                                    }
                                }
                            }

                            if grant.canPublish {
                                MediaControls()
                            }
                        }
                    }

                    HStack(spacing: 15) {
                        Button {
                            Task { await liveStreamViewController.leave() }
                        } label: {
                            ModeButton(text: "Leave Call", color: .red)
                        }

                        Button {
                            Task { await liveStreamViewController.switchRole() }
                        } label: {
                            VideoSDKBuilder(room.grant) { grant in
                                ModeButton(
                                    text: grant.canPublish ? "Switch to Audience" : "Switch to Host",
                                    color: .indigo
                                )
                                .opacity(grant.canPublish || tokenAllowsPublishing(HOST_TOKEN) ? 1 : 0.6)
                                .disabled(!grant.canPublish && !tokenAllowsPublishing(HOST_TOKEN))
                            }
                        }
                    }
                }
            } else {
                Text("Stream Initializing")
                if let message = liveStreamViewController.errorMessage {
                    Text(message).foregroundColor(.red)
                }
            }
        }
        .onAppear {
            guard liveStreamViewController.room == nil else { return }
            if let streamId = streamId, !streamId.isEmpty {
                Task { await liveStreamViewController.joinStream(streamId: streamId, userName: userName, token: token) }
            } else {
                liveStreamViewController.createStream(userName: userName)
            }
        }
        .onChange(of: liveStreamViewController.shouldDismiss) { shouldDismiss in
            if shouldDismiss { presentationMode.wrappedValue.dismiss() }
        }
    }
}

/// One host's video with their name above it.
struct ParticipantTile: View {
    let participant: any Participant
    let name: String?

    var body: some View {
        VStack(alignment: .leading) {
            if let name {
                Text("Participant Name: \(name)")
            } else {
                VideoSDKBuilder(participant.name) { displayName in
                    Text("Participant Name: \(displayName)")
                }
            }
            ParticipantView(participant) {
                ZStack {
                    Color.white
                    Text("No media")
                }
            }
            .frame(height: 250)
        }
    }
}

/// The host's mic and webcam buttons, labelled from the `microphones` and `cameras` fields.
struct MediaControls: View {
    var body: some View {
        HStack(spacing: 15) {
            VideoSDKBuilder(VideoSDK.me.microphones) { microphones in
                let isOn = microphones.contains { $0.on }
                Button {
                    Task { _ = try? await VideoSDK.me.setMic(on: !isOn) }
                } label: {
                    ModeButton(text: isOn ? "Mute Mic" : "Unmute Mic", color: .blue)
                }
            }

            VideoSDKBuilder(VideoSDK.me.cameras) { cameras in
                let isOn = cameras.contains { $0.on }
                Button {
                    Task { _ = try? await VideoSDK.me.setCamera(on: !isOn) }
                } label: {
                    ModeButton(text: isOn ? "Disable Webcam" : "Enable Webcam", color: .blue)
                }
            }
        }
    }
}

// Helper View for consistent button styling
struct ModeButton: View {
    let text: String
    let color: Color

    var body: some View {
        Text(text)
            .foregroundStyle(Color.white)
            .font(.caption)
            .padding()
            .background(
                RoundedRectangle(cornerRadius: 15)
                    .fill(color)
            )
    }
}
