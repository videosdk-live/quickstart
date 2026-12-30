//
//  StartRoomView.swift
//  ios-hls
//
//  Created by Parth Asodariya on 04/12/25.
//

import SwiftUI

// Step 1: paste your two tokens
#warning("Provide a host token and an audience token")
/// Grant: canPublish, canSubscribe, canToggleHLS. Also creates rooms.
let HOST_TOKEN: String = "YOUR_HOST_TOKEN"
/// Grant: canSubscribe.
let AUDIENCE_TOKEN: String = "YOUR_AUDIENCE_TOKEN"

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

// MARK: - Role Enum
enum UserRole: String {
    case host = "Host"
    case viewer = "Viewer"

    /// The role picks the token, and the token's grant decides what the user may do.
    var token: String { self == .host ? HOST_TOKEN : AUDIENCE_TOKEN }
}

struct StartRoomView: View {
    
    @State private var roomId: String = ""
    @State private var navigateToRoom = false
    @State private var selectedRole: UserRole = .host
    @State private var animateButtons = false
    @State private var isLoading = false
    
    var body: some View {
        
        NavigationStack {
            
            ZStack {
                // Background
                LinearGradient(
                    colors: [Color.black, Color.black.opacity(0.9)],
                    startPoint: .top,
                    endPoint: .bottom
                )
                .ignoresSafeArea()
                
                VStack(spacing: 30) {
                    
                    // Logo
                    Image("logo")
                        .resizable()
                        .renderingMode(.original)
                        .aspectRatio(contentMode: .fit)
                        .frame(width: 175, height: 175)
                        .cornerRadius(25)
                        .shadow(color: .white.opacity(0.5), radius: 20)
                    
                    Spacer()
                    
                    // Step 3: create a room, or join one with its ID
                    animatedButton(title: "Create Room", bgColor: .blue) {
                        if (!isLoading) {
                            Task {
                                await requestNewRoom()
                            }
                        }
                    }
                    .disabled(!tokenAllowsPublishing(HOST_TOKEN))
                    .opacity(tokenAllowsPublishing(HOST_TOKEN) ? 1 : 0.5)
                    
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Enter Room ID")
                            .font(.headline)
                            .foregroundColor(.white.opacity(0.8))
                        
                        ZStack {
                            RoundedRectangle(cornerRadius: 14)
                                .fill(Color.white)
                                .frame(height: 55)
                            
                            TextField("", text: $roomId)
                                .foregroundColor(.black)
                                .padding(.horizontal)
                                .textInputAutocapitalization(.never)
                        }
                    }
                    .padding(.horizontal)
                    
                    // Host + Viewer Buttons
                    HStack(spacing: 5) {
                        animatedButton(title: "Join as Host", bgColor: .green) {
                            selectedRole = .host
                            navigateToRoom = true
                        }
                        .disabled(!tokenAllowsPublishing(HOST_TOKEN))
                        .opacity(tokenAllowsPublishing(HOST_TOKEN) ? 1 : 0.5)
                        
                        animatedButton(title: "Join as Viewer", bgColor: .orange) {
                            selectedRole = .viewer
                            navigateToRoom = true
                        }
                    }
                    
                    Spacer()
                }
                .padding()
            }
            .navigationDestination(isPresented: $navigateToRoom) {
                RoomView(roomId: roomId, role: selectedRole)
            }
        }
    }
    
    /// Creates a room with the host token and opens it as the host.
    func requestNewRoom() async {
        guard let url = URL(string: "https://api.videosdk.live/v2/rooms") else { return }
        
        isLoading = true
        
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.addValue(HOST_TOKEN, forHTTPHeaderField: "Authorization")
        
        do {
            let (data, _) = try await URLSession.shared.data(for: request)
            let decoded = try JSONDecoder().decode(RoomsStruct.self, from: data)
            
            await MainActor.run {
                if let roomId = decoded.roomID {
                    self.roomId = roomId
                    self.selectedRole = .host
                    self.navigateToRoom = true
                }
            }
            
        } catch {
            print("Room creation failed:", error)
        }
        
        isLoading = false
    }
    
    
    // MARK: - Reusable Animated Button
    @ViewBuilder
    func animatedButton(title: String, bgColor: Color, action: @escaping () -> Void) -> some View {
        Button(action: {
            withAnimation(.spring(response: 0.25, dampingFraction: 0.5)) {
                action()
            }
        }) {
            Text(title)
                .font(.headline)
                .foregroundColor(.white)
                .padding(.horizontal, 5)
                .frame(height: 55)
                .frame(maxWidth: .infinity)
                .background(
                    RoundedRectangle(cornerRadius: 16)
                        .fill(bgColor.opacity(0.85))
                        .shadow(color: bgColor.opacity(0.6), radius: 10, x: 0, y: 4)
                )
        }
        .scaleEffect(animateButtons ? 1 : 0.85)
        .animation(.spring(response: 0.5, dampingFraction: 0.6), value: animateButtons)
        .padding(.horizontal, 5)
    }
}

#Preview {
    StartRoomView()
}
