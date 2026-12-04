//
//  RoomViewController.swift
//  iOSQuickStartDemo
//
//  Created by Parth Asodariya on 13/03/23.
//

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

    /// Everyone else, in join order; the remote tile shows the first of them.
    private var remoteParticipants: [any RemoteParticipant] = []

    /// Whoever speaks now gets the blue border.
    private var activeSpeakerId: String?

    /// `VideoSDK.me` outlives the room, so its listeners are removed on leave.
    private var meListeners: [EventListener] = []

    private var joinStarted = false

    override func viewDidLoad() {
        super.viewDidLoad()
        lblRoomId.text = "Room Id: \(roomData.roomId)"

        // Leaving goes through the Leave button, not a swipe down.
        isModalInPresentation = true

        // A host removing you leaves too.
        meListeners.append(VideoSDK.me.on(.roomLeft) { [weak self] _ in self?.leaveRoom() })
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
        // Listeners added after the join also get everyone already in the room.
        showLocalParticipant()
        room.on(.participantJoined) { [weak self] participant in
            self?.addRemoteParticipant(participant)
        }
        room.on(.participantLeft) { [weak self] event in
            self?.removeRemoteParticipant(id: event.participant.id)
        }
        room.on(.activeSpeakerChanged) { [weak self] speaker in
            self?.activeSpeakerId = speaker?.id
            self?.updateLocalTile()
            self?.updateRemoteTile()
        }
    }

    private func showLocalParticipant() {
        let me = VideoSDK.me
        me.attach(localParticipantVideoView)
        updateLocalTile()
        meListeners.append(me.on(.mediaChanged) { [weak self] _ in self?.updateLocalTile() })
    }

    // The one remote tile shows the first remote participant to join, then the next once they
    // leave. Everyone is still heard: autoSubscribe receives every mic.
    private func addRemoteParticipant(_ participant: any RemoteParticipant) {
        remoteParticipants.append(participant)
        if remoteParticipants.count == 1 {
            showRemoteParticipant(participant)
        }
    }

    private func removeRemoteParticipant(id: String) {
        let wasShown = remoteParticipants.first?.id == id
        remoteParticipants.removeAll { $0.id == id }
        guard wasShown else { return }
        if let next = remoteParticipants.first {
            showRemoteParticipant(next)
        } else {
            remoteParticipantViewContainer.isHidden = true
        }
    }

    // Their listener ends by itself when they leave.
    private func showRemoteParticipant(_ participant: any RemoteParticipant) {
        remoteParticipantViewContainer.isHidden = false
        participant.attach(remoteParticipantVideoView)
        updateRemoteTile()
        participant.on(.mediaChanged) { [weak self] _ in self?.updateRemoteTile() }
    }

    private func updateLocalTile() {
        updateTile(localParticipantViewContainer, localParticipantVideoView, lblLocalParticipantNoMedia,
                   for: VideoSDK.me)
    }

    private func updateRemoteTile() {
        guard let participant = remoteParticipants.first else { return }
        updateTile(remoteParticipantViewContainer, remoteParticipantVideoView, lblRemoteParticipantNoMedia,
                   for: participant)
    }

    /// Their camera, or "No Media" while it is off; a blue border while they speak, red while
    /// their mic is off.
    private func updateTile(_ container: UIView, _ videoView: UIView, _ noMediaLabel: UILabel,
                            for participant: any Participant) {
        // Paused or frozen video stays up: hiding a remote view stops its video.
        let cameraOn = ![.off, .muted].contains(participant.getMediaState(.camera))
        videoView.isHidden = !cameraOn
        noMediaLabel.isHidden = cameraOn

        let micOn = ![.off, .muted].contains(participant.getMediaState(.microphone))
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
        do {
            try await me.setMic(on: me.getMediaState(.microphone) != .live)
        } catch {
            showAlert(title: "Could not change the mic", message: "Error code: \(error.code.rawValue)")
        }
    }

    private func toggleCamera() async {
        let me = VideoSDK.me
        do {
            try await me.setCamera(on: me.getMediaState(.camera) != .live)
        } catch {
            showAlert(title: "Could not change the camera", message: "Error code: \(error.code.rawValue)")
        }
    }

    // Step 6: Leave the room
    private func leaveRoom() {
        // Buttons off and `me` no longer listening, so nothing can run this a second time.
        [btnLeave, btnToggleMic, btnToggleVideo].forEach { $0.isEnabled = false }
        meListeners.forEach { $0.remove() }
        meListeners = []

        Task {
            if let room {
                // leave() also turns off the camera, mic and everything else the call opened.
                await room.leave()
            } else {
                // The join failed: turn off what Step 2 turned on, and release the mic so its
                // indicator goes out.
                let me = VideoSDK.me
                _ = try? await me.setCamera(on: false)
                _ = try? await me.setMic(on: false, options: MicrophoneOptions(releaseOnMute: true))
            }
            // From the presenter, so an open alert can't keep this screen up
            presentingViewController?.dismiss(animated: true)
        }
    }
}
