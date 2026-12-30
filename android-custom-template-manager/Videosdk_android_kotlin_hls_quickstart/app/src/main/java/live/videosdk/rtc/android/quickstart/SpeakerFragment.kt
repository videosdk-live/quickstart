package live.videosdk.rtc.android.quickstart

import android.app.Dialog
import android.os.Bundle
import android.util.Log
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
import com.androidnetworking.AndroidNetworking
import com.androidnetworking.error.ANError
import com.androidnetworking.interfaces.JSONObjectRequestListener
import com.google.android.material.textfield.TextInputLayout
import kotlinx.coroutines.launch
import live.videosdk.client.Participant
import live.videosdk.client.Room
import live.videosdk.client.SendOptions
import live.videosdk.client.ServiceState
import live.videosdk.client.VideoSDK
import live.videosdk.client.VideoSDKException
import org.json.JSONObject

class SpeakerFragment : Fragment() {
    private var hlsEnabled = false
    private var btnMic: Button? = null
    private var btnWebcam: Button? = null
    private var btnHls: Button? = null
    private var btnLeave: Button? = null
    private var btnSetting: Button? = null
    private var tvMeetingId: TextView? = null
    private var tvHlsState: TextView? = null
    private var room: Room? = null
    private var token: String? = null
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
        token = meeting.token
        btnMic = view.findViewById(R.id.btnMic)
        btnWebcam = view.findViewById(R.id.btnWebcam)
        btnHls = view.findViewById(R.id.btnHLS)
        btnLeave = view.findViewById(R.id.btnLeave)
        btnSetting = view.findViewById(R.id.btnSetting)
        tvMeetingId = view.findViewById(R.id.tvMeetingId)
        tvHlsState = view.findViewById(R.id.tvHlsState)
        val room = room ?: return

        tvMeetingId!!.text = "Meeting Id : " + room.id
        setActionListeners()
        btnSetting!!.setOnClickListener { showSettingDialog() }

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

    private fun showSettingDialog() {
        val dialog = Dialog(requireContext())
        dialog.setContentView(R.layout.setting_dialog_layout)
        dialog.window!!.setLayout(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        )
        val et_bgColor = dialog.findViewById<TextInputLayout>(R.id.et_bgColor)
        val et_message = dialog.findViewById<TextInputLayout>(R.id.et_message)
        val btnBgColor = dialog.findViewById<Button>(R.id.btnBgColor)
        val btnNotify = dialog.findViewById<Button>(R.id.btnNotify)
        btnBgColor.setOnClickListener { _: View? ->
            // Sending the Message using the publish method
            publish(
                "CHANGE_BACKGROUND",
                et_bgColor.editText!!.text.toString().trim { it <= ' ' },
                "LiveStream Background Changed"
            )
            dialog.dismiss()
        }
        btnNotify.setOnClickListener {
            // Sending the Message using the publish method
            publish(
                "VIEWER_MESSAGE",
                et_message.editText!!.text.toString().trim { it <= ' ' },
                "Notified User"
            )
            dialog.dismiss()
        }
        dialog.show()
        dialog.window!!.setBackgroundDrawableResource(R.color.dark_grey)
    }

    // send() is a suspend function that throws VideoSDKException
    private fun publish(topic: String, message: String, doneText: String) {
        if (room == null) return
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                me.send(message, topic, SendOptions(persist = true))
                Toast.makeText(context, doneText, Toast.LENGTH_SHORT).show()
            } catch (e: VideoSDKException) {
                Toast.makeText(context, "${e.code}", Toast.LENGTH_SHORT).show()
            }
        }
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
            if (!hlsEnabled) {
                //Update your Custom Template URL here if you have deployed your own
                val templateUrl =
                    "https://lab.videosdk.live/react-custom-template-demo?meetingId=" + room.id + "&token=" + token

                val bodyJson = JSONObject()
                bodyJson.put("roomId", room.id)
                bodyJson.put("templateUrl", templateUrl)

                val config = JSONObject()
                config.put("orientation", "portrait")
                bodyJson.put("config", config)

                AndroidNetworking.post("https://api.videosdk.live/v2/hls/start")
                    .addHeaders(
                        "Authorization",
                        token
                    ) //we will pass the token in the Headers
                    .addJSONObjectBody(bodyJson)
                    .build()
                    .getAsJSONObject(object : JSONObjectRequestListener {
                        override fun onResponse(response: JSONObject) {
                            try {
                                Log.d(
                                    "TAG",
                                    "onResponse: $response"
                                ) // result will have playbackHlsUrl
                            } catch (e: Exception) {
                                e.printStackTrace()
                            }
                        }

                        override fun onError(anError: ANError) {
                            anError.printStackTrace()
                            Toast.makeText(
                                context,
                                anError.message,
                                Toast.LENGTH_SHORT
                            ).show()
                        }
                    })
            } else {
                viewLifecycleOwner.lifecycleScope.launch {
                    try {
                        room.stopHls()
                    } catch (e: VideoSDKException) {
                        Toast.makeText(context, "${e.code}", Toast.LENGTH_SHORT).show()
                    }
                }
            }
        }
    }
}
