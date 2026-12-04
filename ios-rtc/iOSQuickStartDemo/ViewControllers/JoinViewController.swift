//
//  JoinViewController.swift
//  iOSQuickStartDemo
//
//  Created by Parth Asodariya on 17/03/23.
//

import UIKit

class JoinViewController: UIViewController {

    @IBOutlet weak var btnCreateRoom: UIButton!
    @IBOutlet weak var btnJoinRoom: UIButton!
    @IBOutlet weak var txtRoomId: UITextField!

    @IBAction func btnCreateRoomTapped(_ sender: Any) {
        Utils.loaderShow(viewControler: self)
        APIService.createRoom(token: TOKEN_STRING) { result in
            Utils.loaderDismiss(viewControler: self)
            if case .success(let roomId) = result {
                self.txtRoomId.text = roomId
                self.joinRoom()
            }
        }
    }

    @IBAction func btnJoinRoomTapped(_ sender: Any) {
        if (txtRoomId.text ?? "").isEmpty {
            showAlert(title: "Room id Required", message: "Please provide room id to start the room.")
            txtRoomId.resignFirstResponder()
        } else {
            joinRoom()
        }
    }

    /// Opens the room screen for the room ID in the text field.
    func joinRoom() {
        txtRoomId.resignFirstResponder()
        if TOKEN_STRING.isEmpty {
            showAlert(title: "Auth Token Required", message: "Please provide auth token to start the room.")
        } else {
            performSegue(withIdentifier: "StartRoom", sender: nil)
        }
    }

    override func prepare(for segue: UIStoryboardSegue, sender: Any?) {
        guard let navigation = segue.destination as? UINavigationController,
              let roomViewController = navigation.topViewController as? RoomViewController else {
            return
        }
        roomViewController.roomData = RoomData(token: TOKEN_STRING, roomId: txtRoomId.text ?? "")
    }
}
