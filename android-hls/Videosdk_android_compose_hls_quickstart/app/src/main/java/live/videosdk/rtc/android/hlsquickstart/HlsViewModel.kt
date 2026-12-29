package live.videosdk.rtc.android.hlsquickstart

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
import live.videosdk.client.EventsFrom
import live.videosdk.client.Grant
import live.videosdk.client.HlsConfig
import live.videosdk.client.LayoutPriority
import live.videosdk.client.LayoutType
import live.videosdk.client.OutputLayout
import live.videosdk.client.OutputOrientation
import live.videosdk.client.OutputQuality
import live.videosdk.client.OutputTheme
import live.videosdk.client.Participant
import live.videosdk.client.Room
import live.videosdk.client.RoomOptions
import live.videosdk.client.ServiceState
import live.videosdk.client.VideoSDK
import live.videosdk.client.VideoSDKException
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject

// The role picks the token, and the token's grant decides what you may do.
enum class Role { HOST, VIEWER }

// Holds the call state the screens draw, collected from the SDK's fields and streams.
class HlsViewModel(application: Application) : AndroidViewModel(application) {

    private val app = application as? MainApplication
        ?: error("Add android:name=\".MainApplication\" to <application> in AndroidManifest.xml")
    private val me = VideoSDK.me
    private var room: Room? = null
    private var roomJobs: Job? = null

    private var creating = false
    private var leaving = false

    // Non-null once a meeting is picked. MainActivity switches screens on it.
    var meetingId by mutableStateOf<String?>(null)
        private set

    // What your token allows; null until the join returns.
    var grant by mutableStateOf<Grant?>(null)
        private set

    var participants by mutableStateOf<List<Participant>>(emptyList())
        private set

    var micEnabled by mutableStateOf(false)
        private set

    var webcamEnabled by mutableStateOf(false)
        private set

    // The room's HLS stream. Drives the state text and the Start/Stop button.
    var hls by mutableStateOf<ServiceState?>(null)
        private set

    // Set by the SDK (or a failed network call); MainActivity shows it as a Toast.
    var errorMessage by mutableStateOf<String?>(null)

    val canCreate: Boolean
        get() = tokenAllowsPublishing(app.hostToken)

    // True while HLS is starting or live, so you see Stop instead of Start.
    val isHlsActive: Boolean
        get() = hls is ServiceState.Starting || hls is ServiceState.Live

    // Set once the server has a stream the viewer can actually play.
    val playbackUrl: String?
        get() = (hls as? ServiceState.Live)?.takeIf { it.playable }?.urls?.playbackUrl?.ifBlank { null }

    // You outlive any room, so these run for the ViewModel's life.
    init {
        viewModelScope.launch {
            me.microphones.collect { microphones -> micEnabled = microphones.any { it.on } }
        }
        viewModelScope.launch {
            me.cameras.collect { cameras -> webcamEnabled = cameras.any { it.on } }
        }
        viewModelScope.launch {
            // Your leave, a host removing you, or the meeting ending.
            me.roomLeft.collect { if (it.room === room) reset() }
        }
        viewModelScope.launch {
            // Every SDK failure with no call to throw from: the room's own and any camera or mic.
            VideoSDK.errors.collect { event -> errorMessage = "Error: ${event.error.code}" }
        }
    }

    // Creates a room through the VideoSDK REST API, then joins it as host.
    fun createMeeting() {
        if (creating || meetingId != null) return
        creating = true
        viewModelScope.launch {
            val roomId = try {
                requestRoomId()
            } catch (e: Exception) {
                errorMessage = "Could not create meeting: ${e.message}"
                null
            }
            creating = false
            roomId?.let { joinMeeting(it, Role.HOST) }
        }
    }

    private suspend fun requestRoomId(): String = withContext(Dispatchers.IO) {
        val request = Request.Builder()
            .url("https://api.videosdk.live/v2/rooms")
            .header("Authorization", app.hostToken)
            .post("".toRequestBody())
            .build()
        OkHttpClient().newCall(request).execute().use { response ->
            val body = response.body?.string().orEmpty()
            check(response.isSuccessful) { "HTTP ${response.code}: $body" }
            JSONObject(body).getString("roomId")
        }
    }

    // Joins with the role's token, publishes if the grant allows it, then watches the room.
    fun joinMeeting(meetingId: String, role: Role) {
        if (this.meetingId != null) return  // join exactly once
        this.meetingId = meetingId
        val host = role == Role.HOST
        viewModelScope.launch {
            val room = try {
                me.setName(if (host) "Host" else "Viewer")
                me.join(
                    meetingId,
                    if (host) app.hostToken else app.audienceToken,
                    // A viewer watches the HLS feed, so it subscribes to nobody.
                    // eventsFrom: only the people who can publish are listed.
                    RoomOptions(autoSubscribe = host, eventsFrom = setOf(EventsFrom.WHO_CAN_PUBLISH))
                )
            } catch (e: VideoSDKException) {
                errorMessage = "Could not join: ${e.code}"
                reset()
                return@launch
            }
            this@HlsViewModel.room = room

            // Back was pressed while joining: leave now that there is a meeting to leave.
            if (leaving) {
                room.leave()
                return@launch
            }
            watch(room)

            if (room.grant.value.canPublish) {
                setCamera(true)
                setMic(true)
            }
        }
    }

    private fun watch(room: Room) {
        roomJobs = viewModelScope.launch {
            launch { room.grant.collect { grant = it } }
            // You first, then everyone else.
            launch { room.participants.collect { others -> participants = listOf(me) + others } }
            launch { room.hls.collect { hls = it } }
        }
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
        if (room == null || leaving) return
        viewModelScope.launch { setMic(!micEnabled) }
    }

    fun toggleWebcam() {
        if (room == null || leaving) return
        viewModelScope.launch { setCamera(!webcamEnabled) }
    }

    fun toggleHls() {
        val room = room ?: return
        viewModelScope.launch {
            try {
                if (isHlsActive) {
                    room.stopHls()
                } else {
                    // Layout, theme and quality of the composed stream the server produces.
                    room.startHls(
                        HlsConfig(
                            layout = OutputLayout(
                                type = LayoutType.SPOTLIGHT,
                                priority = LayoutPriority.PIN,
                                gridSize = 4,
                            ),
                            orientation = OutputOrientation.PORTRAIT,
                            theme = OutputTheme.DARK,
                            quality = OutputQuality.HIGH,
                        )
                    )
                }
            } catch (e: VideoSDKException) {
                errorMessage = "HLS failed: ${e.code}"
            }
        }
    }

    // Stops HLS first if you may, then leaves; leave() turns off the camera and mic itself.
    fun leaveMeeting() {
        if (leaving) return  // the Leave button and Back can't run it twice
        leaving = true
        // Still joining: joinMeeting() leaves as soon as the join returns.
        val room = room ?: return
        viewModelScope.launch {
            if (grant?.canToggleHls == true && isHlsActive) {
                try {
                    room.stopHls()
                } catch (e: VideoSDKException) {
                    errorMessage = "Could not stop HLS: ${e.code}"
                }
            }
            room.leave()  // me.roomLeft then runs reset()
        }
    }

    // Back to the Join screen with clean state; setting meetingId to null switches the UI.
    private fun reset() {
        room = null
        roomJobs?.cancel()
        roomJobs = null
        participants = emptyList()
        grant = null
        hls = null
        leaving = false
        meetingId = null
    }
}
