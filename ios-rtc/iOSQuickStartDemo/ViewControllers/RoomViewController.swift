//
//  RoomViewController.swift
//  iOSQuickStartDemo
//
//  Created by Parth Asodariya on 13/03/23.
//

import Combine
import UIKit
import VideoSDKRTC

class RoomViewController: UIViewController {

    @IBOutlet weak var lblRoomId: UILabel!
    @IBOutlet weak var localParticipantViewContainer: UIView!
    @IBOutlet weak var localParticipantVideoView: UIView!
    @IBOutlet weak var lblLocalParticipantNoMedia: UILabel!
    @IBOutlet weak var remoteParticipantViewContainer: UIView!
    @IBOutlet weak var remoteParticipantVideoView: UIView!
    @IBOutlet weak var lblRemoteParticipantNoMedia: UILabel!
    @IBOutlet weak var btnToggleMic: UIButton!
    @IBOutlet weak var btnToggleVideo: UIButton!
    @IBOutlet weak var btnLeave: UIButton!

    /// Set by the start screen before this one shows.
    var roomData: RoomData!

    /// The room, once joined.
    private var room: (any Room)?

    /// Whoever the remote tile shows: the first of `room.participants`, which is in join order.
    private var shownParticipant: (any RemoteParticipant)?

    /// Whoever speaks now gets the blue border.
    private var activeSpeakerId: String?

    /// `VideoSDK.me` outlives the room, so these watches are cancelled on leave.
    private var watches: [AnyCancellable] = []

    /// The shown remote participant's camera and mic; replacing it cancels the last one.
    private var remoteWatch: AnyCancellable?

    private var joinStarted = false

    override func viewDidLoad() {
        super.viewDidLoad()
        lblRoomId.text = "Room Id: \(roomData.roomId)"

        // Leaving goes through the Leave button, not a swipe down.
        isModalInPresentation = true

        // A host removing you leaves too.
        watches.append(VideoSDK.me.roomLeft.publisher.sink { [weak self] _ in self?.leaveRoom() })
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        navigationController?.navigationBar.isHidden = true
    }

    // Join once the screen is up: only then can the loader show and the video views attach.
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard !joinStarted else { return }
        joinStarted = true
        Utils.loaderShow(viewControler: self)
        Task { await joinRoom() }
    }

    // MARK: - Room

    private func joinRoom() async {
        let me = VideoSDK.me

        // Step 2: Turn on the camera and mic
        // Each on its own: a denied permission leaves that one off and the join goes ahead.
        _ = try? await me.setCamera(on: true)
        _ = try? await me.setMic(on: true)

        // Step 3: Join the room
        let room: any Room
        do {
            try await me.setName("Guest")
            room = try await me.join(
                roomID: roomData.roomId,
                token: roomData.token,
                options: RoomOptions(autoSubscribe: true)
            )
        } catch {
            Utils.loaderDismiss(viewControler: self)
            let ok = UIAlertAction(title: "Ok", style: .default) { _ in self.leaveRoom() }
            showAlert(title: "Could not join", message: "Error code: \(error.code.rawValue)", actions: [ok])
            return
        }
        self.room = room
        Utils.loaderDismiss(viewControler: self)

        // Step 4: Show the participants
        // A field's publisher hands over its value now, then each change.
        showLocalParticipant()
        watches.append(room.participants.publisher.sink { [weak self] participants in
            self?.showRemoteParticipant(participants.first)
        })
        watches.append(room.activeSpeaker.publisher.sink { [weak self] speaker in
            self?.activeSpeakerId = speaker?.id
            self?.updateLocalTile()
            self?.updateRemoteTile()
        })
    }

    private func showLocalParticipant() {
        let me = VideoSDK.me
        Task { await me.attach(localParticipantVideoView) }
        watches.append(me.cameras.publisher.map { _ in }.merge(with: me.microphones.publisher.map { _ in }).sink { [weak self] _ in
            self?.updateLocalTile()
        })
    }

    // The one remote tile shows the first remote participant to join, then the next once they
    // leave. Everyone is still heard: autoSubscribe receives every mic.
    private func showRemoteParticipant(_ participant: (any RemoteParticipant)?) {
        guard participant?.id != shownParticipant?.id else { return }
        shownParticipant = participant
        remoteWatch = nil
        guard let participant else {
            remoteParticipantViewContainer.isHidden = true
            return
        }
        remoteParticipantViewContainer.isHidden = false
        Task { await participant.attach(remoteParticipantVideoView) }
        remoteWatch = participant.cameras.publisher.map { _ in }.merge(with: participant.microphones.publisher.map { _ in }).sink { [weak self] _ in
            self?.updateRemoteTile()
        }
    }

    private func updateLocalTile() {
        updateTile(localParticipantViewContainer, localParticipantVideoView, lblLocalParticipantNoMedia,
                   for: VideoSDK.me)
    }

    private func updateRemoteTile() {
        guard let participant = shownParticipant else { return }
        updateTile(remoteParticipantViewContainer, remoteParticipantVideoView, lblRemoteParticipantNoMedia,
                   for: participant)
    }

    /// Their camera, or "No Media" while it is off; a blue border while they speak, red while
    /// their mic is off.
    private func updateTile(_ container: UIView, _ videoView: UIView, _ noMediaLabel: UILabel,
                            for participant: any Participant) {
        // Paused or frozen video stays up: hiding a remote view stops its video.
        let cameraOn = participant.cameras.value.contains { $0.state != .off && $0.state != .muted }
        videoView.isHidden = !cameraOn
        noMediaLabel.isHidden = cameraOn

        let micOn = participant.microphones.value.contains { $0.state != .off && $0.state != .muted }
        container.layer.borderWidth = 4.0
        if participant.id == activeSpeakerId {
            container.layer.borderColor = UIColor.blue.cgColor
        } else {
            container.layer.borderColor = micOn ? UIColor.clear.cgColor : UIColor.red.cgColor
        }
    }

    // MARK: - Buttons

    @IBAction func btnToggleMicTapped(_ sender: Any) {
        Task { await toggleMic() }
    }

    @IBAction func btnToggleVideoTapped(_ sender: Any) {
        Task { await toggleCamera() }
    }

    @IBAction func btnLeaveTapped(_ sender: Any) {
        leaveRoom()
    }

    // Step 5: Toggle the mic and camera
    private func toggleMic() async {
        let me = VideoSDK.me
        do throws(VideoSDKError) {
            try await me.setMic(on: !me.microphones.value.contains { $0.state == .live })
        } catch {
            showAlert(title: "Could not change the mic", message: "Error code: \(error.code.rawValue)")
        }
    }

    private func toggleCamera() async {
        let me = VideoSDK.me
        do throws(VideoSDKError) {
            try await me.setCamera(on: !me.cameras.value.contains { $0.state == .live })
        } catch {
            showAlert(title: "Could not change the camera", message: "Error code: \(error.code.rawValue)")
        }
    }

    // Step 6: Leave the room
    private func leaveRoom() {
        // Buttons off and nothing watched any more, so nothing can run this a second time.
        [btnLeave, btnToggleMic, btnToggleVideo].forEach { $0.isEnabled = false }
        watches = []
        remoteWatch = nil

        Task {
            if let room {
                // leave() also turns off the camera, mic and everything else the call opened.
                await room.leave()
            } else {
                // The join failed: turn off what Step 2 turned on. Off releases the camera and mic,
                // so their indicator goes out.
                let me = VideoSDK.me
                _ = try? await me.setCamera(on: false)
                _ = try? await me.setMic(on: false)
            }
            // From the presenter, so an open alert can't keep this screen up
            presentingViewController?.dismiss(animated: true)
        }
    }
}
