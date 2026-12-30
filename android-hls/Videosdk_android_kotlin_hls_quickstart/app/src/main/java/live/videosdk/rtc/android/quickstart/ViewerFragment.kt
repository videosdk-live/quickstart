package live.videosdk.rtc.android.quickstart

import android.net.Uri
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.TextView
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import com.google.android.exoplayer2.ExoPlayer
import com.google.android.exoplayer2.MediaItem
import com.google.android.exoplayer2.source.hls.HlsMediaSource
import com.google.android.exoplayer2.ui.StyledPlayerView
import com.google.android.exoplayer2.upstream.DefaultHttpDataSource
import kotlinx.coroutines.launch
import live.videosdk.client.ServiceState

class ViewerFragment : Fragment() {
    private var playerView: StyledPlayerView? = null
    private var waitingLayout: TextView? = null
    private var player: ExoPlayer? = null
    private var dataSourceFactory: DefaultHttpDataSource.Factory? = null
    private val startAutoPlay = true
    private var playbackHlsUrl: String? = ""

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        // Inflate the layout for this fragment
        return inflater.inflate(R.layout.fragment_viewer, container, false)
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        playerView = view.findViewById(R.id.player_view)
        waitingLayout = view.findViewById(R.id.waitingLayout)
        val meeting = requireActivity() as MeetingActivity
        val room = meeting.room ?: return

        // set MeetingId to TextView
        (view.findViewById<View>(R.id.meetingId) as TextView).text = "Meeting Id : " + room.id
        // leave the room on btnLeave click
        (view.findViewById<View>(R.id.btnLeave) as Button).setOnClickListener { meeting.leaveRoom() }

        // play the stream once the server has it ready, also if it was already live when you joined
        viewLifecycleOwner.lifecycleScope.launch {
            room.hls.collect { state ->
                val url = (state as? ServiceState.Live)?.takeIf { it.playable }?.urls?.playbackUrl
                if (!url.isNullOrBlank()) {
                    play(url)
                } else if (state is ServiceState.Idle && player != null) {
                    // release the player
                    releasePlayer()
                    playbackHlsUrl = null
                    waitingLayout!!.text = "Host has stopped \n the live streaming"
                    waitingLayout!!.visibility = View.VISIBLE
                    playerView!!.visibility = View.GONE
                }
            }
        }
    }

    private fun play(url: String) {
        playbackHlsUrl = url
        waitingLayout!!.visibility = View.GONE
        playerView!!.visibility = View.VISIBLE
        // initialize player
        initializePlayer()
    }

    private fun initializePlayer() {
        if (player == null) {
            dataSourceFactory = DefaultHttpDataSource.Factory()
            val mediaSource = HlsMediaSource.Factory(dataSourceFactory!!).createMediaSource(
                MediaItem.fromUri(Uri.parse(playbackHlsUrl))
            )
            val playerBuilder = ExoPlayer.Builder( /* context = */requireContext())
            player = playerBuilder.build()
            // auto play when player is ready
            player!!.playWhenReady = startAutoPlay
            player!!.setMediaSource(mediaSource)
            // if you want display setting for player then remove this line
            playerView!!.findViewById<View>(com.google.android.exoplayer2.ui.R.id.exo_settings).visibility =
                View.GONE
            playerView!!.player = player
        }
        player!!.prepare()
    }

    private fun releasePlayer() {
        if (player != null) {
            player!!.release()
            player = null
            dataSourceFactory = null
            playerView!!.player = null
        }
    }

    override fun onDestroyView() {
        releasePlayer()
        super.onDestroyView()
    }
}
