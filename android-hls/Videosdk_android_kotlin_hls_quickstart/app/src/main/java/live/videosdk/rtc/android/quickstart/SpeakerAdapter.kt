package live.videosdk.rtc.android.quickstart

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import live.videosdk.client.Participant
import live.videosdk.client.VideoSDKException
import live.videosdk.client.VideoSDKVideoView

class SpeakerAdapter(private val scope: CoroutineScope) :
    ListAdapter<Participant, SpeakerAdapter.PeerViewHolder>(ById) {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): PeerViewHolder {
        return PeerViewHolder(
            LayoutInflater.from(parent.context).inflate(R.layout.item_remote_peer, parent, false)
        )
    }

    override fun onBindViewHolder(holder: PeerViewHolder, position: Int) {
        val participant = getItem(position)
        if (holder.participantId == participant.id) return
        holder.release()
        holder.participantId = participant.id

        // the tile follows the participant's name and camera
        holder.job = scope.launch {
            // pinned people are the ones the live stream layout shows
            launch {
                try {
                    participant.pin()
                } catch (e: VideoSDKException) {
                    // the participant left, or your token may not pin
                }
            }
            launch { participant.name.collect { holder.tvName.text = it } }
            launch {
                participant.cameras.collect { cameras ->
                    holder.participantView.visibility =
                        if (cameras.any { it.on }) View.VISIBLE else View.GONE
                }
            }
            // attached once: the SDK shows the camera whenever it is on
            try {
                participant.attach(holder.participantView)
                awaitCancellation()
            } catch (e: VideoSDKException) {
                // the participant left while attaching
            } finally {
                withContext(NonCancellable) { participant.detach(holder.participantView) }
            }
        }
    }

    override fun onViewRecycled(holder: PeerViewHolder) {
        holder.release()
        super.onViewRecycled(holder)
    }

    class PeerViewHolder(view: View) : RecyclerView.ViewHolder(view) {
        // 'VideoSDKVideoView' to show the video
        val participantView: VideoSDKVideoView = view.findViewById(R.id.participantView)
        val tvName: TextView = view.findViewById(R.id.tvName)
        var participantId: String? = null
        var job: Job? = null

        // stops following the participant this tile was showing
        fun release() {
            job?.cancel()
            job = null
            participantId = null
        }
    }

    // two entries are the same tile when they have the same participant id
    private object ById : DiffUtil.ItemCallback<Participant>() {
        override fun areItemsTheSame(oldItem: Participant, newItem: Participant) = oldItem.id == newItem.id

        override fun areContentsTheSame(oldItem: Participant, newItem: Participant) = oldItem.id == newItem.id
    }
}
