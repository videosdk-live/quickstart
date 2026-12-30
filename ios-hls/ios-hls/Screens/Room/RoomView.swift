//
//  RoomView.swift
//  ios-hls
//
//  Created by Parth Asodariya on 04/12/25.
//

import SwiftUI
import VideoSDKRTC
import Combine

struct RoomView: View {
    
    @StateObject private var controller: RoomViewController
    @Environment(\.dismiss) var dismiss
    
    /// Creates the screen for a room, as a host or a viewer.
    init(roomId: String, role: UserRole) {
        _controller = StateObject(
            wrappedValue: RoomViewController(roomId: roomId, role: role)
        )
    }
    
    // Grid layout
    private let columns = [
        GridItem(.flexible(), spacing: 10),
        GridItem(.flexible(), spacing: 10),
    ]
    
    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            
            VStack(spacing: 20) {
                
                // HEADER
                header
                
                // Who can publish sees the grid, everyone else sees the stream
                if controller.grant.canPublish {
                    // HLS State
                    Text("Current HLS State : \(hlsStatusText)")
                        .foregroundColor(.white)
                        .font(.headline)

                    // Participants Grid
                    ScrollView {
                        LazyVGrid(columns: columns) {
                            ForEach(controller.participants, id: \.id) { participant in
                                ParticipantContainerView(participant: participant)
                                    .frame(height: 200, alignment: .center)
                            }
                        }
                    }

                    Spacer()
                } else {
                    if let url = controller.playbackURL {
                        HLSVideoPlayer(
                            url: url,
                            width: .infinity,
                            height: .infinity
                        )
                        .cornerRadius(12)
                        .padding()

                        Spacer()
                    } else {
                        Spacer()
                        Text("Waiting for host\nto start the live streaming")
                            .font(.title)
                            .foregroundStyle(.white)
                            .bold(true)
                            .multilineTextAlignment(.center)
                        Spacer()
                    }
                }

                // Host Controls
                if controller.grant.canPublish || controller.grant.canToggleHLS {
                    hostControls
                }
            }
        }
        .onReceive(controller.$shouldExitRoom.removeDuplicates()) { shouldExit in
            if shouldExit {
                dismiss()
            }
        }
        .navigationBarBackButtonHidden(true)
        .navigationBarHidden(true)
    }
    
    
    // MARK: Header UI
    private var header: some View {
        HStack {
            Text("Room : \(controller.roomId)")
                .foregroundColor(.white)
                .font(.title3.bold())
            
            Spacer()
            
            Button {
                controller.leaveRoom()
            } label: {
                Text("Leave")
                    .font(.headline)
                    .padding(.horizontal, 18)
                    .padding(.vertical, 10)
                    .background(Color.blue)
                    .foregroundColor(.white)
                    .cornerRadius(10)
            }
        }
        .padding(.horizontal)
        .padding(.top)
    }
    
    
    // MARK: Host bottom controls
    private var hostControls: some View {
        HStack(spacing: 14) {
            if !controller.grant.canToggleHLS {
                EmptyView()
            } else if controller.isHLSActive {
                controlButton(title: "Stop HLS") {
                    controller.stopHLS()
                }
            } else {
                controlButton(title: "Start HLS") {
                    controller.startHLS()
                }
            }
            if controller.grant.canPublish {
                controlButton(title: "Toggle Webcam") {
                    controller.toggleWebcam()
                }
                controlButton(title: "Toggle Mic") {
                    controller.toggleMic()
                }
            }
        }
        .padding(.bottom, 20)
    }

    /// The `hls` field as text: idle, starting, live, stopping or failed with its error code.
    private var hlsStatusText: String {
        switch controller.hls {
        case nil, .idle: return "idle"
        case .starting: return "starting"
        case .live(_, let playable, _): return playable ? "playable" : "live"
        case .stopping: return "stopping"
        case .failed(let error): return "failed (\(error.code.rawValue))"
        }
    }

    
    // MARK: Reusable UI Elements
    func controlButton(title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.headline)
                .padding(.horizontal, 14)
                .padding(.vertical, 12)
                .background(Color.blue)
                .foregroundColor(.white)
                .cornerRadius(10)
        }
    }
}

