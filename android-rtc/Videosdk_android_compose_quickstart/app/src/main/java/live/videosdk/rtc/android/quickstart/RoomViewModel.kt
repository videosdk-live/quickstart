package live.videosdk.rtc.android.quickstart

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import live.videosdk.client.MediaState
import live.videosdk.client.Participant
import live.videosdk.client.Room
import live.videosdk.client.RoomOptions
import live.videosdk.client.VideoSDK
import live.videosdk.client.VideoSDKException
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject

// Holds the call state the screens draw, collected from the SDK's fields and streams.
class RoomViewModel(application: Application) : AndroidViewModel(application) {

    private val token = (application as? MainApplication)?.sampleToken
        ?: error("Add android:name=\".MainApplication\" to <application> in AndroidManifest.xml")
    private val me = VideoSDK.me
    private var room: Room? = null
    private var participantsJob: Job? = null

    private var creating = false
    private var leaving = false

    // Set once a room is picked; MainActivity shows the room screen while it is non-null.
    var roomId by mutableStateOf<String?>(null)
        private set

    var participants by mutableStateOf<List<Participant>>(emptyList())
        private set

    var micOn by mutableStateOf(false)
        private set

    var cameraOn by mutableStateOf(false)
        private set

    // Set by the SDK (or a failed network call); MainActivity shows it as a Toast.
    var errorMessage by mutableStateOf<String?>(null)

    // You outlive any room, so these run for the ViewModel's life.
    init {
        viewModelScope.launch {
            // Keeps the buttons in step with your mic and camera, whoever turned them on or off.
            me.mic.collect { micOn = it == MediaState.LIVE }
        }
        viewModelScope.launch {
            me.camera.collect { cameraOn = it == MediaState.LIVE }
        }
        viewModelScope.launch {
            // Your leave, a host removing you, or the room ending.
            me.roomLeft.collect { onRoomLeft() }
        }
        viewModelScope.launch {
            // Every SDK failure with no call to throw from: the room's own and any camera or mic.
            VideoSDK.errors.collect { event -> errorMessage = "Error: ${event.error.code}" }
        }
    }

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
        }
    }

    // Step 4: Show the participants
    // You first, then everyone else; room.participants is the whole list each time someone joins or leaves.
    private fun showParticipants(room: Room) {
        participantsJob = viewModelScope.launch {
            room.participants.collect { others -> participants = listOf(me) + others }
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
    // leave() also turns off the camera, mic and everything else the call opened; me.roomLeft then runs onRoomLeft().
    fun leaveRoom() {
        if (leaving) return  // the Leave button and Back can't run it twice
        leaving = true
        // Still joining: joinRoom() leaves as soon as the join returns.
        val room = room ?: return
        viewModelScope.launch { room.leave() }  // me.roomLeft then runs onRoomLeft()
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
            me.setMic(on = false)
        } catch (e: VideoSDKException) {
            errorMessage = "Could not turn off the mic: ${e.code}"
        }
    }

    // Back to the join screen with clean state.
    private fun reset() {
        room = null
        participantsJob?.cancel()
        participantsJob = null
        participants = emptyList()
        leaving = false
        roomId = null
    }
}
