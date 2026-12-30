package live.videosdk.rtc.android.quickstart

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import kotlinx.coroutines.launch
import live.videosdk.client.HlsConfig
import live.videosdk.client.LayoutPriority
import live.videosdk.client.LayoutType
import live.videosdk.client.OutputLayout
import live.videosdk.client.OutputOrientation
import live.videosdk.client.OutputQuality
import live.videosdk.client.OutputTheme
import live.videosdk.client.Participant
import live.videosdk.client.Room
import live.videosdk.client.ServiceState
import live.videosdk.client.VideoSDK
import live.videosdk.client.VideoSDKException

class SpeakerFragment : Fragment() {
    private var hlsEnabled = false
    private var btnMic: Button? = null
    private var btnWebcam: Button? = null
    private var btnHls: Button? = null
    private var btnLeave: Button? = null
    private var tvMeetingId: TextView? = null
    private var tvHlsState: TextView? = null
    private var room: Room? = null
    private val me = VideoSDK.me

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        // Inflate the layout for this fragment
        return inflater.inflate(R.layout.fragment_speaker, container, false)
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        val meeting = requireActivity() as MeetingActivity
        room = meeting.room
        btnMic = view.findViewById(R.id.btnMic)
        btnWebcam = view.findViewById(R.id.btnWebcam)
        btnHls = view.findViewById(R.id.btnHLS)
        btnLeave = view.findViewById(R.id.btnLeave)
        tvMeetingId = view.findViewById(R.id.tvMeetingId)
        tvHlsState = view.findViewById(R.id.tvHlsState)
        val room = room ?: return

        tvMeetingId!!.text = "Meeting Id : " + room.id
        setActionListeners()
        // set speakerAdapter
        val adapter = SpeakerAdapter(viewLifecycleOwner.lifecycleScope)
        val rvParticipants = view.findViewById<RecyclerView>(R.id.rvParticipants)
        rvParticipants.layoutManager = GridLayoutManager(requireContext(), 2)
        rvParticipants.adapter = adapter
        // you first, then everyone else who can publish
        viewLifecycleOwner.lifecycleScope.launch {
            room.participants.collect { others -> adapter.submitList(listOf<Participant>(me) + others) }
        }
        // the HLS state, also when the stream was already running before you joined
        viewLifecycleOwner.lifecycleScope.launch {
            room.hls.collect { showHlsState(it) }
        }
    }

    private fun showHlsState(state: ServiceState?) {
        tvHlsState!!.text = "Current HLS State : ${state?.javaClass?.simpleName ?: "-"}"
        hlsEnabled = state is ServiceState.Starting || state is ServiceState.Live
        btnHls!!.text = if (hlsEnabled) "Stop HLS" else "Start HLS"
    }

    private fun setActionListeners() {
        btnMic!!.setOnClickListener {
            viewLifecycleOwner.lifecycleScope.launch {
                try {
                    val on = me.microphones.value.any { it.on }
                    me.setMic(on = !on)
                    Toast.makeText(context, if (on) "Mic Muted" else "Mic Enabled", Toast.LENGTH_SHORT).show()
                } catch (e: VideoSDKException) {
                    Toast.makeText(context, "${e.code}", Toast.LENGTH_SHORT).show()
                }
            }
        }
        btnWebcam!!.setOnClickListener {
            viewLifecycleOwner.lifecycleScope.launch {
                try {
                    val on = me.cameras.value.any { it.on }
                    me.setCamera(on = !on)
                    Toast.makeText(context, if (on) "Webcam Disabled" else "Webcam Enabled", Toast.LENGTH_SHORT).show()
                } catch (e: VideoSDKException) {
                    Toast.makeText(context, "${e.code}", Toast.LENGTH_SHORT).show()
                }
            }
        }
        btnLeave!!.setOnClickListener { (activity as MeetingActivity?)?.leaveRoom() }
        btnHls!!.setOnClickListener {
            val room = room ?: return@setOnClickListener
            viewLifecycleOwner.lifecycleScope.launch {
                try {
                    if (!hlsEnabled) {
                        // returns once the request is sent; room.hls reports the progress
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
                    } else {
                        room.stopHls()
                    }
                } catch (e: VideoSDKException) {
                    Toast.makeText(context, "${e.code}", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }
}
