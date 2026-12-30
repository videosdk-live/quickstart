//
//  LiveStreamViewController.swift
//  quick-start-videosdk-lis
//
//  Created by Deep Bhupatkar on 31/12/24.
//
import Combine
import Foundation
import VideoSDKRTC

struct RoomStruct: Codable {
    let roomID: String?

    enum CodingKeys: String, CodingKey {
        case roomID = "roomId"
    }
}

// Step 1: paste your two tokens
/// The host's token: canPublish and canSubscribe. It also creates the stream.
let HOST_TOKEN = "YOUR_HOST_TOKEN"
/// The audience's token: canSubscribe only.
let AUDIENCE_TOKEN = "YOUR_AUDIENCE_TOKEN"

// Step 2: check whether the host token can publish
/// Reads `canPublish` from the token's grant before joining; a token that cannot be read is left for `join()` to refuse.
func tokenAllowsPublishing(_ token: String) -> Bool {
    let parts = token.split(separator: ".")
    guard parts.count == 3 else { return true }
    var payload = String(parts[1]).replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
    payload += String(repeating: "=", count: (4 - payload.count % 4) % 4)
    guard let data = Data(base64Encoded: payload),
          let claims = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
          let grant = claims["grant"] as? [String: Any] else { return true }
    return grant["canPublish"] as? Bool ?? false
}

@MainActor
class LiveStreamViewController: ObservableObject {

    /// The stream you are in; `nil` until the join returns.
    @Published var room: (any Room)? = nil
    @Published var streamID: String = ""
    /// The last error code, shown on screen.
    @Published var errorMessage: String? = nil
    /// `true` once the screen should close.
    @Published var shouldDismiss = false

    private var userName: String = ""
    /// `true` while "Switch to Host" / "Switch to Audience" leaves and rejoins, so the screen stays open.
    private var switchingRole = false
    private var cancellables = Set<AnyCancellable>()

    /// Whether the joined token's grant lets you publish.
    private var canPublish: Bool { room?.grant.value.canPublish == true }

    // MARK: - Join

    // Step 3: create a stream
    /// Creates a new stream with the host token, then joins it as the host.
    func createStream(userName: String) {
        Task {
            do {
                let newStreamID = try await requestNewStreamID()
                await joinStream(streamId: newStreamID, userName: userName, token: HOST_TOKEN)
            } catch {
                errorMessage = "Create stream failed: \(error.localizedDescription)"
            }
        }
    }

    /// Joins an existing stream; the token's grant decides what you may do.
    func joinStream(streamId: String, userName: String, token: String) async {
        self.streamID = streamId
        self.userName = userName
        // Step 4: watch for leaving, then join with the token
        watchRoomLeft()

        do {
            try await VideoSDK.me.setName(userName)
            room = try await VideoSDK.me.join(
                roomID: streamId,
                token: token,
                options: RoomOptions(
                    autoSubscribe: true,
                    defaultReceiveQuality: .high,
                    eventsFrom: [.whoCanPublish]
                )
            )
        } catch {
            errorMessage = "Join failed: \(error.code.rawValue)"
            return
        }

        // Step 5: publish only when the grant allows it
        if canPublish {
            _ = try? await VideoSDK.me.setCamera(on: true)
            _ = try? await VideoSDK.me.setMic(on: true)
        }
    }

    // Step 6: switch between host and audience
    /// Leaves, then rejoins the same stream with the other token: audience if you can publish now, else host.
    func switchRole() async {
        let newToken = canPublish ? AUDIENCE_TOKEN : HOST_TOKEN
        switchingRole = true
        await room?.leave()
        room = nil
        await joinStream(streamId: streamID, userName: userName, token: newToken)
        switchingRole = false
    }

    /// Leaves the stream; the `roomLeft` watch closes the screen.
    func leave() async {
        await room?.leave()
    }

    // MARK: - Private

    /// Closes the screen when you leave the stream, except while switching.
    private func watchRoomLeft() {
        cancellables.removeAll()
        VideoSDK.me.roomLeft.publisher
            .receive(on: DispatchQueue.main)
            .sink { [weak self] _ in
                guard let self, !self.switchingRole else { return }
                self.room = nil
                self.shouldDismiss = true
            }
            .store(in: &cancellables)
    }

    /// Asks the API for a new stream id, with the host token.
    private func requestNewStreamID() async throws -> String {
        guard let url = URL(string: "https://api.videosdk.live/v2/rooms") else {
            throw URLError(.badURL)
        }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.addValue(HOST_TOKEN, forHTTPHeaderField: "Authorization")
        let (data, _) = try await URLSession.shared.data(for: request)
        guard let id = try JSONDecoder().decode(RoomStruct.self, from: data).roomID else {
            throw URLError(.badServerResponse)
        }
        return id
    }
}
