package live.videosdk.rtc.android.quickstart

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import live.videosdk.rtc.android.LocalEvent
import live.videosdk.rtc.android.MediaState
import live.videosdk.rtc.android.MicrophoneOptions
import live.videosdk.rtc.android.Participant
import live.videosdk.rtc.android.ParticipantEvent
import live.videosdk.rtc.android.Room
import live.videosdk.rtc.android.RoomEvent
import live.videosdk.rtc.android.RoomOptions
import live.videosdk.rtc.android.TrackSource
import live.videosdk.rtc.android.VideoSDK
import live.videosdk.rtc.android.VideoSDKException
import live.videosdk.rtc.android.on
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject

// Holds the call state the screens draw; all SDK callbacks arrive on the main thread.
class RoomViewModel(application: Application) : AndroidViewModel(application) {

    private val token = (application as? MainApplication)?.sampleToken
        ?: error("Add android:name=\".MainApplication\" to <application> in AndroidManifest.xml")
    private val me = VideoSDK.me
    private var room: Room? = null

    private var creating = false
    private var leaving = false

    // Set once a room is picked; MainActivity shows the room screen while it is non-null.
    var roomId by mutableStateOf<String?>(null)
        private set

    private val _participants = mutableStateListOf<Participant>()
    val participants: List<Participant> = _participants

    var micOn by mutableStateOf(false)
        private set

    var cameraOn by mutableStateOf(false)
        private set

    // Set by the SDK (or a failed network call); MainActivity shows it as a Toast.
    var errorMessage by mutableStateOf<String?>(null)

    // Listeners on you outlive any room, so onCleared() removes them.
    private val myListeners = listOf(
        // Keeps the buttons in step with your mic and camera, whoever turned them on or off.
        me.on<ParticipantEvent.MediaChanged> { event ->
            when (event.source) {
                TrackSource.MICROPHONE -> micOn = event.state == MediaState.LIVE
                TrackSource.CAMERA -> cameraOn = event.state == MediaState.LIVE
                else -> Unit
            }
        },
        // Your leave, a host removing you, or the room ending.
        me.on<LocalEvent.RoomLeft> { onRoomLeft() },
    )

    fun createRoom() {
        if (creating || roomId != null) return
        creating = true
        viewModelScope.launch {
            val newRoomId = try {
                requestRoomId()
            } catch (e: Exception) {
                errorMessage = "Could not create a room: ${e.message}"
                null
            }
            creating = false
            newRoomId?.let(::joinRoom)
        }
    }

    // Step 1: Create a room
    private suspend fun requestRoomId(): String = withContext(Dispatchers.IO) {
        val request = Request.Builder()
            .url("https://api.videosdk.live/v2/rooms")
            .header("Authorization", token)
            .post("".toRequestBody())
            .build()
        OkHttpClient().newCall(request).execute().use { response ->
            val body = response.body?.string().orEmpty()
            check(response.isSuccessful) { "HTTP ${response.code}: $body" }
            JSONObject(body).getString("roomId")
        }
    }

    fun joinRoom(roomId: String) {
        if (this.roomId != null) return  // join exactly once
        this.roomId = roomId
        viewModelScope.launch {
            // Step 2: Turn on the camera and mic
            // Before joining, so they go out with the join; each in its own try, so a failure never blocks it.
            try {
                me.setCamera(on = true)
            } catch (e: VideoSDKException) {
                errorMessage = "Could not turn on the camera: ${e.code}"
            }
            try {
                me.setMic(on = true)
            } catch (e: VideoSDKException) {
                errorMessage = "Could not turn on the mic: ${e.code}"
            }

            // Step 3: Join the room
            val room = try {
                me.setName("John Doe")
                // autoSubscribe: you hear and see everyone without subscribing to each person
                me.join(roomId, token, RoomOptions(autoSubscribe = true))
            } catch (e: VideoSDKException) {
                errorMessage = "Could not join: ${e.code}"
                turnOffCameraAndMic()
                reset()
                return@launch
            }
            this@RoomViewModel.room = room

            // Back was pressed while joining: leave now that there is a room to leave.
            if (leaving) {
                room.leave()
                return@launch
            }
            showParticipants(room)
            room.on<RoomEvent.Error> { event ->
                errorMessage = "Error: ${event.error.code}"
            }
        }
    }

    // Step 4: Show the participants
    // You first; listeners added after join also get everyone already in the room.
    private fun showParticipants(room: Room) {
        _participants.add(me)
        room.on<RoomEvent.ParticipantJoined> { event ->
            // The grid is keyed by id, so never list the same participant twice.
            if (_participants.none { it.id == event.participant.id }) _participants.add(event.participant)
        }
        room.on<RoomEvent.ParticipantLeft> { event ->
            _participants.removeAll { it.id == event.participant.id }
        }
    }

    // Step 5: Toggle the mic and camera
    // micOn and cameraOn are true only while live, so a muted mic or camera turns back on.
    // Only once joined and not leaving: joinRoom() and leaving turn them on and off themselves.
    fun toggleMic() {
        if (room == null || leaving) return
        viewModelScope.launch {
            try {
                me.setMic(on = !micOn)
            } catch (e: VideoSDKException) {
                errorMessage = "Mic failed: ${e.code}"
            }
        }
    }

    fun toggleCamera() {
        if (room == null || leaving) return
        viewModelScope.launch {
            try {
                me.setCamera(on = !cameraOn)
            } catch (e: VideoSDKException) {
                errorMessage = "Camera failed: ${e.code}"
            }
        }
    }

    // Step 6: Leave the room
    // leave() also turns off the camera, mic and everything else the call opened.
    fun leaveRoom() {
        if (leaving) return  // the Leave button and Back can't run it twice
        leaving = true
        // Still joining: joinRoom() leaves as soon as the join returns.
        val room = room ?: return
        viewModelScope.launch { room.leave() }  // RoomLeft then runs onRoomLeft()
    }

    // Your leave or a host removing you: back to the join screen.
    private fun onRoomLeft() {
        leaving = true
        reset()
    }

    // A failed join has no room to leave, so turn off what Step 2 turned on.
    private suspend fun turnOffCameraAndMic() {
        try {
            me.setCamera(on = false)
        } catch (e: VideoSDKException) {
            errorMessage = "Could not turn off the camera: ${e.code}"
        }
        try {
            // releaseOnMute closes the mic instead of keeping it open and muted
            me.setMic(on = false, MicrophoneOptions(releaseOnMute = true))
        } catch (e: VideoSDKException) {
            errorMessage = "Could not turn off the mic: ${e.code}"
        }
    }

    // Back to the join screen with clean state.
    private fun reset() {
        room = null
        _participants.clear()
        leaving = false
        roomId = null
    }

    override fun onCleared() {
        myListeners.forEach { it.remove() }
    }
}
