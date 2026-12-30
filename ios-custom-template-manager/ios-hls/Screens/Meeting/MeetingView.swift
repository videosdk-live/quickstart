//
//  MeetingView.swift
//  ios-hls
//
//  Created by Parth Asodariya on 04/12/25.
//

import SwiftUI
import VideoSDKRTC
import Combine

struct MeetingView: View {
    
    @StateObject private var controller: MeetingViewController
    @Environment(\.dismiss) var dismiss
    @State var showSetting: Bool = false
    
    init(meetingId: String, role: UserRole) {
        _controller = StateObject(
            wrappedValue: MeetingViewController(meetingId: meetingId, role: role)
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
                
                if controller.role == .host {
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
                if controller.role == .host {
                    hostControls
                }
            }
        }
        .sheet(isPresented: $showSetting, content: {
            SettingView(meeting: controller.meeting)
        })
        .onReceive(controller.$shouldExitMeeting.removeDuplicates()) { shouldExit in
            if shouldExit {
                dismiss()
            }
        }
        .navigationBarBackButtonHidden(true)
        .navigationBarHidden(true)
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

    // MARK: Header UI
    private var header: some View {
        HStack {
            Text("Meeting : \(controller.meetingId)")
                .foregroundColor(.white)
                .font(.title3.bold())
            
            Spacer()
            
            Button {
                controller.leaveMeeting()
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
        
            controlButton(title: controller.isHLSActive ? "Stop HLS" : "Start HLS") {
                if controller.isHLSActive {
                    controller.stopHLS()
                } else {
                    controller.startHLS(meetingId: controller.meetingId, token: HOST_TOKEN)
                }
            }
            
            controlButton(imageName: controller.isWebcamOn ? "video.fill" : "video.slash.fill") {
                controller.toggleWebcam()
            }
            
            controlButton(imageName: controller.isMicOn ? "mic.fill" : "mic.slash.fill") {
                controller.toggleMic()
            }
            
            controlButton(imageName: "ellipsis") {
                showSetting.toggle()
            }
        }
        .padding(.bottom, 20)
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
    
    // MARK: Reusable UI Elements
    func controlButton(imageName: String, action: @escaping () -> Void) -> some View {
        let buttonSize: CGFloat = 45
        let iconInset: CGFloat = 18

        return Button(action: action) {
            ZStack {
                RoundedRectangle(cornerRadius: 10)
                    .fill(imageName.contains(".slash") ? Color.white.opacity(0.4) : Color.blue)

                Image(systemName: imageName)
                    .resizable()
                    .scaledToFit()
                    .frame(width: buttonSize - iconInset, height: buttonSize - iconInset)
                    .foregroundColor(imageName.contains(".slash") ? .red : .white)
            }
            .frame(width: buttonSize, height: buttonSize, alignment: .center)
        }
    }
}
