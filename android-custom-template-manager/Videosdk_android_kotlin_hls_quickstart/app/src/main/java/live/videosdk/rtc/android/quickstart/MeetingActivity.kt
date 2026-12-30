package live.videosdk.rtc.android.quickstart

import android.os.Bundle
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import live.videosdk.client.EventsFrom
import live.videosdk.client.Room
import live.videosdk.client.RoomOptions
import live.videosdk.client.VideoSDK
import live.videosdk.client.VideoSDKException

class MeetingActivity : AppCompatActivity() {
    // set once the join returns; the fragments read it
    var room: Room? = null
        private set

    var token: String? = null
        private set

    private val me = VideoSDK.me
    private var leaving = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_meeting)

        val roomId = intent.getStringExtra("meetingId").orEmpty()
        val token = intent.getStringExtra("token").orEmpty()
        val isHost = intent.getBooleanExtra("isHost", true)
        val participantName = "John Doe"
        this.token = token

        // your leave, a host removing you, or the room ending
        lifecycleScope.launch {
            me.roomLeft.collect { if (it.room === room) finish() }
        }
        // failures that no call throws, such as a camera or mic that stops
        lifecycleScope.launch {
            VideoSDK.errors.collect { event ->
                Toast.makeText(this@MeetingActivity, event.error.message, Toast.LENGTH_SHORT).show()
            }
        }

        // join the room
        lifecycleScope.launch {
            val room = try {
                me.setName(participantName)
                me.join(
                    roomId,
                    token,
                    // a viewer watches the HLS feed, so it subscribes to nobody;
                    // only the people who can publish are listed
                    RoomOptions(autoSubscribe = isHost, eventsFrom = setOf(EventsFrom.WHO_CAN_PUBLISH))
                )
            } catch (e: VideoSDKException) {
                Toast.makeText(this@MeetingActivity, "Join failed: ${e.code}", Toast.LENGTH_LONG).show()
                finish()
                return@launch
            }
            this@MeetingActivity.room = room

            // Back was pressed while joining: leave now that there is a room to leave
            if (leaving) {
                room.leave()
                return@launch
            }

            // the host gets SpeakerFragment, the viewer gets ViewerFragment
            if (isHost) {
                supportFragmentManager
                    .beginTransaction()
                    .replace(R.id.mainLayout, SpeakerFragment(), "MainFragment")
                    .commitAllowingStateLoss()
                turnOnCameraAndMic()
            } else {
                supportFragmentManager
                    .beginTransaction()
                    .replace(R.id.mainLayout, ViewerFragment(), "viewerFragment")
                    .commitAllowingStateLoss()
            }
        }

        // the back button leaves the room too, so the next join starts clean
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = leaveRoom()
        })
    }

    private suspend fun turnOnCameraAndMic() {
        try {
            me.setCamera(on = true)
            me.setMic(on = true)
        } catch (e: VideoSDKException) {
            Toast.makeText(this, "Camera or mic failed: ${e.code}", Toast.LENGTH_SHORT).show()
        }
    }

    // leaves the room; roomLeft then takes the user back to JoinActivity
    fun leaveRoom() {
        if (leaving) return
        leaving = true
        // still joining: the join coroutine leaves as soon as it returns
        val room = room ?: return
        lifecycleScope.launch { room.leave() }
    }
}
