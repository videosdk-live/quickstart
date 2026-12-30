//
//  ParticipantViewItem.swift
//  ios-hls
//
//  Created by Parth Asodariya on 04/12/25.
//

import VideoSDKRTC
import SwiftUI

struct ParticipantContainerView: View {
    let participant: any Participant

    var body: some View {
        ZStack {
            ParticipantView(participant) {
                ZStack {
                    Color.white
                    Text("No media")
                        .font(.largeTitle)
                        .foregroundStyle(.black)
                }
            }
            
            // Overlay for name and mic status
            VStack {
                Spacer()
                HStack {

                    // Participant name
                    VideoSDKBuilder(participant.name) { name in
                        Text(name)
                            .foregroundColor(.white)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 4)
                            .background(Color.black.opacity(0.5))
                            .cornerRadius(4)
                    }
                    
                    // Mic status indicator
                    VideoSDKBuilder(participant.microphones) { microphones in
                        let micOn = microphones.contains { $0.on }
                        Image(systemName: micOn ? "mic.fill" : "mic.slash.fill")
                            .foregroundColor(micOn ? .green : .red)
                            .padding(4)
                            .background(Color.black.opacity(0.5))
                            .clipShape(Circle())
                    }

                    Spacer()
                }
                .padding(8)
            }
        }
        // Add border, background, shadow, and rounded corners
        .background(Color.black.opacity(0.9)) // Background color
        .cornerRadius(10) // Rounded corners
        .shadow(color: Color.gray.opacity(0.7), radius: 10, x: 0, y: 5) // Shadow effect
        .overlay(
            RoundedRectangle(cornerRadius: 10) // Rounded border
                .stroke(Color.gray.opacity(0.9), lineWidth: 1)
        )

    }
}
