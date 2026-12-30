//
//  MeetingViewController.swift
//  ios-hls
//
//  Created by Parth Asodariya on 04/12/25.
//

import Foundation
import SwiftUI
import Combine
import VideoSDKRTC

// MARK: - MeetingViewController (ViewModel)
@MainActor
class MeetingViewController: ObservableObject {

    /// The host's own tile first, then everyone else in the room.
    @Published var participants: [any Participant] = []
    @Published var hls: ServiceState? = nil
    @Published var isMicOn: Bool = false
    @Published var isWebcamOn: Bool = false
    @Published var meeting: (any Room)? = nil
    @Published var playbackURL: URL? = nil

    // Navigation trigger to exit meeting screen
    @Published var shouldExitMeeting: Bool = false

    /// `VideoSDK.me` outlives the room, so these watches are cancelled on leave.
    private var cancellables = Set<AnyCancellable>()
    let meetingId: String
    let role: UserRole

    init(meetingId: String, role: UserRole) {
        self.meetingId = meetingId
        self.role = role

        VideoSDK.me.roomLeft.publisher
            .sink { [weak self] _ in self?.finishLeaving() }
            .store(in: &cancellables)

        // Auto-start meeting logic when created
        Task { await initializeMeeting() }
    }

    // MARK: - Meeting Initialization
    /// Joins with the role's token, publishes as the host, then watches the room.
    private func initializeMeeting() async {
        let me = VideoSDK.me
        let isHost = role == .host
        let room: any Room
        do {
            try await me.setName("John doe")
            room = try await me.join(
                roomID: meetingId,
                token: role.token,
                options: RoomOptions(autoSubscribe: isHost, eventsFrom: [.whoCanPublish])
            )
        } catch {
            print("Join failed: \(error.code.rawValue)")
            shouldExitMeeting = true
            return
        }
        meeting = room

        if isHost {
            _ = try? await me.setCamera(on: true)
            _ = try? await me.setMic(on: true)
        }
        watch(room)
        await watchMessages(room)
    }

    private func watch(_ room: any Room) {
        let me = VideoSDK.me
        room.participants.publisher
            .sink { [weak self] remotes in
                self?.participants = self?.role == .host ? [me] + remotes : remotes
            }
            .store(in: &cancellables)

        me.microphones.publisher
            .sink { [weak self] microphones in self?.isMicOn = microphones.contains { $0.on } }
            .store(in: &cancellables)

        me.cameras.publisher
            .sink { [weak self] cameras in self?.isWebcamOn = cameras.contains { $0.on } }
            .store(in: &cancellables)

        room.hls.publisher
            .sink { [weak self] state in
                self?.hls = state
                if case .live(let urls, let playable, _) = state, playable {
                    self?.playbackURL = urls?.playback
                } else {
                    self?.playbackURL = nil
                }
            }
            .store(in: &cancellables)
    }

    /// NOTE:  This will only work in the custom-template scenario
    private func watchMessages(_ room: any Room) async {
        for tag in ["CHANGE_BACKGROUND", "VIEWER_MESSAGE"] {
            do {
                let messages = try await room.dataReceived(tag: tag)
                messages.publisher
                    .sink { print("Message received: \($0.text ?? "") for tag: \(tag)") }
                    .store(in: &cancellables)
            } catch {
                print("Could not listen for \(tag): \(error.code.rawValue)")
            }
        }
    }

    // MARK: - HLS Handling
    func startHLS(meetingId: String, token: String) {
        let templateUrl =
            "https://lab.videosdk.live/react-custom-template-demo?meetingId=\(meetingId)&token=\(token)"

        let body: [String: Any] = [
            "roomId": meetingId,
            "templateUrl": templateUrl,
            "config": [
                "orientation": "portrait"
            ],
        ]

        guard let url = URL(string: "https://api.videosdk.live/v2/hls/start")
        else { return }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(token, forHTTPHeaderField: "Authorization")
        request.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: request) { data, response, error in
            if let error = error {
                print("API Error:", error.localizedDescription)
                return
            }

            guard let data = data else {
                print("No response data")
                return
            }

            do {
                let json = try JSONSerialization.jsonObject(
                    with: data,
                    options: []
                )
                print("HLS Response:", json)
            } catch {
                print("JSON Parse Error:", error)
            }
        }.resume()
    }

    func stopHLS() {
        guard let meeting else { return }
        Task {
            do throws(VideoSDKError) { try await meeting.stopHLS() } catch { print("Stop HLS failed: \(error.code.rawValue)") }
        }
    }

    /// True while HLS is starting or live, so the host sees Stop instead of Start.
    var isHLSActive: Bool {
        switch hls {
        case .starting, .live: return true
        default: return false
        }
    }

    // MARK: - Media Toggles
    func toggleMic() {
        Task {
            do throws(VideoSDKError) {
                try await VideoSDK.me.setMic(on: !isMicOn)
            } catch {
                print("Mic toggle failed: \(error.code.rawValue)")
            }
        }
    }

    func toggleWebcam() {
        Task {
            do throws(VideoSDKError) {
                try await VideoSDK.me.setCamera(on: !isWebcamOn)
            } catch {
                print("Webcam toggle failed: \(error.code.rawValue)")
            }
        }
    }

    // MARK: - Leave Meeting
    /// Stops HLS first, then leaves; leave() turns off the camera and mic itself.
    func leaveMeeting() {
        guard let meeting else {
            shouldExitMeeting = true
            return
        }
        Task {
            if role == .host && isHLSActive {
                do throws(VideoSDKError) { try await meeting.stopHLS() } catch { print("Stop HLS failed: \(error.code.rawValue)") }
            }
            await meeting.leave()
            finishLeaving()
        }
    }

    /// Stops watching and closes the screen.
    private func finishLeaving() {
        cancellables.removeAll()
        participants.removeAll()
        shouldExitMeeting = true
    }
}
