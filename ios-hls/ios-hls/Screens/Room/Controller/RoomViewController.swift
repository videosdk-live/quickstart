//
//  RoomViewController.swift
//  ios-hls
//
//  Created by Parth Asodariya on 04/12/25.
//

import Foundation
import SwiftUI
import Combine
import VideoSDKRTC

// MARK: - RoomViewController (ViewModel)
@MainActor
class RoomViewController: ObservableObject {

    /// The host's own tile first, then everyone else in the room.
    @Published var participants: [any Participant] = []
    @Published var grant = Grant()
    @Published var hls: ServiceState? = nil
    @Published var playbackURL: URL? = nil

    /// Navigation trigger to exit the room screen.
    @Published var shouldExitRoom: Bool = false

    /// `VideoSDK.me` outlives the room, so these watches are cancelled on leave.
    private var cancellables = Set<AnyCancellable>()

    let roomId: String
    let role: UserRole

    /// The room, once joined.
    private var room: (any Room)?

    /// Watches for leaving the room and joins it as soon as the screen is created.
    init(roomId: String, role: UserRole) {
        self.roomId = roomId
        self.role = role

        // Step 1: watch for leaving the room
        VideoSDK.me.roomLeft.publisher
            .sink { [weak self] _ in self?.finishLeaving() }
            .store(in: &cancellables)

        Task { await joinRoom() }
    }

    /// Joins with the role's token, publishes if the grant allows it, then watches the room.
    private func joinRoom() async {
        let me = VideoSDK.me
        let isHost = role == .host

        // Step 2: join with the token of the chosen role
        do {
            try await me.setName(isHost ? "Host" : "Viewer")
            room = try await me.join(
                roomID: roomId,
                token: role.token,
                options: RoomOptions(autoSubscribe: isHost, eventsFrom: [.whoCanPublish])
            )
        } catch {
            print("Join failed: \(error.code.rawValue)")
            shouldExitRoom = true
            return
        }
        guard let room else { return }

        // Step 3: publish only when the grant allows it
        if room.grant.value.canPublish {
            _ = try? await me.setCamera(on: true)
            _ = try? await me.setMic(on: true)
        }

        // Step 4: watch the fields of the room
        // Your grant: shows and hides the buttons
        room.grant.publisher
            .sink { [weak self] in self?.grant = $0 }
            .store(in: &cancellables)

        // Others who can publish, after your own tile
        room.participants.publisher
            .sink { [weak self] remotes in
                self?.participants = [VideoSDK.me] + remotes
            }
            .store(in: &cancellables)

        // The HLS state and its playback URL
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

    // MARK: - HLS Handling
    /// Turns the camera off if any camera is live, else on.
    func toggleWebcam() {
        Task {
            do throws(VideoSDKError) {
                let me = VideoSDK.me
                try await me.setCamera(on: !me.cameras.value.contains { $0.state == .live })
            } catch {
                print("Could not change the camera: \(error.code.rawValue)")
            }
        }
    }

    /// Turns the mic off if any mic is live, else on.
    func toggleMic() {
        Task {
            do throws(VideoSDKError) {
                let me = VideoSDK.me
                try await me.setMic(on: !me.microphones.value.contains { $0.state == .live })
            } catch {
                print("Could not change the mic: \(error.code.rawValue)")
            }
        }
    }

    /// Starts the HLS stream of the room.
    func startHLS() {
        guard let room else { return }
        Task {
            do throws(VideoSDKError) { try await room.startHLS(HLSConfig()) } catch { print("Start HLS failed: \(error.code.rawValue)") }
        }
    }

    /// Stops the HLS stream of the room.
    func stopHLS() {
        guard let room else { return }
        Task {
            do throws(VideoSDKError) { try await room.stopHLS() } catch { print("Stop HLS failed: \(error.code.rawValue)") }
        }
    }

    /// True while HLS is starting or live, so the host sees Stop instead of Start.
    var isHLSActive: Bool {
        switch hls {
        case .starting, .live: return true
        default: return false
        }
    }

    /// Stops HLS first, then leaves; leave() turns off the camera and mic itself.
    func leaveRoom() {
        guard let room else {
            shouldExitRoom = true
            return
        }
        Task {
            if grant.canToggleHLS && isHLSActive {
                do throws(VideoSDKError) { try await room.stopHLS() } catch { print("Stop HLS failed: \(error.code.rawValue)") }
            }
            await room.leave()
            finishLeaving()
        }
    }

    /// Stops watching and closes the screen.
    private func finishLeaving() {
        cancellables.removeAll()
        participants.removeAll()
        shouldExitRoom = true
    }
}
