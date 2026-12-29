package com.example.videosdk_android_modes_quickstart.model

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.videosdk_android_modes_quickstart.tokenAllowsPublishing
import com.example.videosdk_android_modes_quickstart.MainApplication
import com.example.videosdk_android_modes_quickstart.StreamingRole
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import live.videosdk.client.EventsFrom
import live.videosdk.client.Participant
import live.videosdk.client.ReceiveQuality
import live.videosdk.client.Room
import live.videosdk.client.RoomOptions
import live.videosdk.client.VideoSDK
import live.videosdk.client.VideoSDKException

// Holds the stream state the screen draws, collected from the SDK's fields and streams.
class StreamViewModel : ViewModel() {
    private val me = VideoSDK.me
    private var stream: Room? = null
    private var streamJobs: Job? = null
    private var joining = false
    private var leaving = false

    // Kept from the first join, to rejoin when you switch role
    private lateinit var app: MainApplication
    private lateinit var streamId: String

    var currentParticipants by mutableStateOf<List<Participant>>(emptyList())
        private set

    var isStreamLeft by mutableStateOf(false)
        private set

    // Follows your token's grant once joined: canPublish sends and receives, otherwise receives only
    var currentRole by mutableStateOf(StreamingRole.Audience)
        private set

    var isJoined by mutableStateOf(false)
        private set

    // Set by the SDK; StreamingScreen shows it as a Toast
    var errorMessage by mutableStateOf<String?>(null)

    init {
        viewModelScope.launch {
            // Your leave, a host removing you, or the stream ending. A role switch clears `stream` first.
            me.roomLeft.collect {
                if (it.room === stream) {
                    clearStream()
                    isStreamLeft = true
                }
            }
        }
        viewModelScope.launch {
            VideoSDK.errors.collect { event -> errorMessage = "Error: ${event.error.code}" }
        }
    }

    fun initStream(app: MainApplication, streamId: String, role: StreamingRole) {
        if (joining || stream != null) return
        joining = true
        this.app = app
        this.streamId = streamId
        val token = if (role == StreamingRole.Host) app.hostToken else app.audienceToken
        viewModelScope.launch {
            join(token)
            joining = false
        }
    }

    // Joins the stream; the token's grant decides what you may do
    private suspend fun join(token: String) {
        // Turned on before the join, so they go out with it
        val publishes = tokenAllowsPublishing(token)
        if (publishes) {
            setCamera(true)
            setMic(true)
        }
        val room = try {
            me.setName("John Doe")
            me.join(
                streamId,
                token,
                RoomOptions(
                    autoSubscribe = true,
                    defaultReceiveQuality = ReceiveQuality.HIGH,
                    // only the people who can publish are listed
                    eventsFrom = setOf(EventsFrom.WHO_CAN_PUBLISH)
                )
            )
        } catch (e: VideoSDKException) {
            errorMessage = "Could not join: ${e.code}"
            // A failed join has no room to leave, so turn off what was turned on
            if (publishes) {
                setCamera(false)
                setMic(false)
            }
            isJoined = false
            if (leaving) isStreamLeft = true
            return
        }
        stream = room

        // Back was pressed while joining: leave now that there is a stream to leave
        if (leaving) {
            room.leave()
            return
        }
        currentRole = if (room.grant.value.canPublish) StreamingRole.Host else StreamingRole.Audience
        isJoined = true
        watch(room)
    }

    // Updates the list when your grant or the people in the stream change
    private fun watch(room: Room) {
        streamJobs = viewModelScope.launch {
            launch {
                room.grant.collect { grant ->
                    currentRole = if (grant.canPublish) StreamingRole.Host else StreamingRole.Audience
                    showParticipants(room)
                }
            }
            launch { room.participants.collect { showParticipants(room) } }
        }
    }

    // Publishers only: you first if you can publish, then the others
    private fun showParticipants(room: Room) {
        val own = if (room.grant.value.canPublish) listOf<Participant>(me) else emptyList()
        currentParticipants = own + room.participants.value
    }

    private suspend fun setMic(on: Boolean) {
        try {
            me.setMic(on = on)
        } catch (e: VideoSDKException) {
            errorMessage = "Mic failed: ${e.code}"
        }
    }

    private suspend fun setCamera(on: Boolean) {
        try {
            me.setCamera(on = on)
        } catch (e: VideoSDKException) {
            errorMessage = "Camera failed: ${e.code}"
        }
    }

    fun toggleMic() {
        if (stream == null || leaving) return
        viewModelScope.launch { setMic(me.microphones.value.none { it.on }) }
    }

    fun toggleWebcam() {
        if (stream == null || leaving) return
        viewModelScope.launch { setCamera(me.cameras.value.none { it.on }) }
    }

    // leave() also turns off the camera and mic; me.roomLeft then closes the screen
    fun leaveStream() {
        if (leaving) return
        leaving = true
        val room = stream
        if (room != null) {
            viewModelScope.launch { room.leave() }
        } else if (!joining) {
            isStreamLeft = true
        }
        // Still joining: join() leaves as soon as it returns
    }

    // Switches role: leaves, then rejoins the same stream with the other token
    fun toggleRole() {
        val room = stream ?: return
        if (joining || leaving) return
        joining = true
        val token = if (room.grant.value.canPublish) app.audienceToken else app.hostToken
        clearStream()
        viewModelScope.launch {
            room.leave()
            // A new id, so the rejoin takes the new token's grant instead of the previous session's
            me.setId(java.util.UUID.randomUUID().toString().take(8))
            join(token)
            joining = false
        }
    }

    private fun clearStream() {
        stream = null
        streamJobs?.cancel()
        streamJobs = null
        currentParticipants = emptyList()
    }
}
