package live.videosdk.rtc.android.quickstart

import android.os.Bundle
import android.util.Log
import android.view.View
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import kotlinx.coroutines.launch
import live.videosdk.client.Participant
import live.videosdk.client.Room
import live.videosdk.client.RoomOptions
import live.videosdk.client.VideoSDK
import live.videosdk.client.VideoSDKException

class MeetingActivity : AppCompatActivity() {
    // You, and the room once the join returns
    private val me = VideoSDK.me
    private var room: Room? = null
    private var leaving = false
    private var rvParticipants: RecyclerView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_meeting)
        val token = intent.getStringExtra("token").orEmpty()
        val roomId = intent.getStringExtra("meetingId").orEmpty()
        val participantName = "John Doe"

        (findViewById<View>(R.id.tvMeetingId) as TextView).text = roomId

        // actions
        setActionListeners()
        val adapter = ParticipantAdapter(lifecycleScope)
        rvParticipants = findViewById(R.id.rvParticipants)
        rvParticipants!!.layoutManager = GridLayoutManager(this, 2)
        rvParticipants!!.adapter = adapter

        // your leave, a host removing you, or the room ending
        lifecycleScope.launch {
            me.roomLeft.collect {
                if (it.room === room) {
                    Log.d("#meeting", "roomLeft: ${it.reason}")
                    finish()
                }
            }
        }
        // failures that no call throws, such as a camera or mic that stops
        lifecycleScope.launch {
            VideoSDK.errors.collect { event ->
                Log.e("#meeting", "error: ${event.error.code}: ${event.error.message}")
                Toast.makeText(this@MeetingActivity, event.error.message, Toast.LENGTH_SHORT).show()
            }
        }

        // Join the room
        lifecycleScope.launch {
            val room = try {
                me.setName(participantName)
                me.join(roomId, token, RoomOptions(autoSubscribe = true))
            } catch (e: VideoSDKException) {
                Toast.makeText(this@MeetingActivity, "Join failed: ${e.code}", Toast.LENGTH_LONG).show()
                finish()
                return@launch
            }
            this@MeetingActivity.room = room

            // Leave was pressed while joining: leave now that there is a room to leave
            if (leaving) {
                room.leave()
                return@launch
            }
            watch(room, adapter)

            // turn on your camera and mic
            setCamera(true)
            setMic(true)
        }
    }

    // shows who is in the room, you first, and says who joins or leaves
    private fun watch(room: Room, adapter: ParticipantAdapter) {
        lifecycleScope.launch {
            room.participants.collect { others -> adapter.submitList(listOf<Participant>(me) + others) }
        }
        lifecycleScope.launch {
            room.participantJoined.collect {
                Toast.makeText(this@MeetingActivity, "${it.participant.name.value} joined", Toast.LENGTH_SHORT).show()
            }
        }
        lifecycleScope.launch {
            room.participantLeft.collect {
                Toast.makeText(this@MeetingActivity, "${it.participant.name.value} left", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private suspend fun setMic(on: Boolean) {
        try {
            me.setMic(on = on)
        } catch (e: VideoSDKException) {
            Toast.makeText(this, "Mic failed: ${e.code}", Toast.LENGTH_SHORT).show()
        }
    }

    private suspend fun setCamera(on: Boolean) {
        try {
            me.setCamera(on = on)
        } catch (e: VideoSDKException) {
            Toast.makeText(this, "Camera failed: ${e.code}", Toast.LENGTH_SHORT).show()
        }
    }

    private fun setActionListeners() {
        // toggle mic
        findViewById<View>(R.id.btnMic).setOnClickListener {
            if (room == null || leaving) return@setOnClickListener
            lifecycleScope.launch {
                val on = me.microphones.value.any { it.on }
                setMic(!on)
            }
        }

        // toggle webcam
        findViewById<View>(R.id.btnWebcam).setOnClickListener {
            if (room == null || leaving) return@setOnClickListener
            lifecycleScope.launch {
                val on = me.cameras.value.any { it.on }
                setCamera(!on)
            }
        }

        // leave the room
        findViewById<View>(R.id.btnLeave).setOnClickListener { leaveRoom() }

        // the back button leaves the room too, so the next join starts clean
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = leaveRoom()
        })
    }

    // leaves the room; roomLeft then closes this screen
    private fun leaveRoom() {
        if (leaving) return
        leaving = true
        // still joining: the join coroutine leaves as soon as it returns
        val room = room ?: return
        lifecycleScope.launch { room.leave() }
    }

    override fun onDestroy() {
        rvParticipants?.adapter = null
        super.onDestroy()
    }
}
