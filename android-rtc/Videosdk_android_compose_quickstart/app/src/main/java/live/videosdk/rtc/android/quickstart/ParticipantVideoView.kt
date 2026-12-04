package live.videosdk.rtc.android.quickstart

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import live.videosdk.rtc.android.MediaState
import live.videosdk.rtc.android.Participant
import live.videosdk.rtc.android.ParticipantEvent
import live.videosdk.rtc.android.TrackSource
import live.videosdk.rtc.android.VideoSDKVideoView
import live.videosdk.rtc.android.on

@Composable
fun ParticipantsGrid(participants: List<Participant>, modifier: Modifier = Modifier) {
    LazyVerticalGrid(
        columns = GridCells.Fixed(2),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        modifier = modifier.padding(8.dp)
    ) {
        // Keyed by participant id so a tile is never reused for someone else.
        items(participants, key = { it.id }) { participant ->
            ParticipantVideoView(participant)
        }
    }
}

@Composable
fun ParticipantVideoView(participant: Participant) {
    var cameraOn by remember(participant) {
        mutableStateOf(participant.getMediaState(TrackSource.CAMERA).showsVideo())
    }

    // One listener per tile: follows the participant's camera on/off.
    DisposableEffect(participant) {
        val listener = participant.on<ParticipantEvent.MediaChanged> { event ->
            if (event.source == TrackSource.CAMERA) cameraOn = event.state.showsVideo()
        }
        onDispose { listener.remove() }
    }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .aspectRatio(3f / 4f)
            .background(Color.DarkGray)
    ) {
        // VideoSDKVideoView is a classic View, so it is wrapped in AndroidView.
        // Attached once: the SDK shows the camera on it whenever the camera is on.
        AndroidView(
            factory = { context -> VideoSDKVideoView(context).also { participant.attach(it) } },
            onRelease = { view -> participant.detach(view) },
            modifier = Modifier.fillMaxSize()
        )

        if (!cameraOn) {
            // Covers the video view, which may still hold the last frame
            Box(
                modifier = Modifier.fillMaxSize().background(Color.DarkGray),
                contentAlignment = Alignment.Center
            ) {
                Text(text = "Camera off", color = Color.White)
            }
        }

        Text(
            text = participant.name,
            color = Color.White,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(Color(0x99000000))
                .padding(4.dp)
        )
    }
}

// Off or muted shows the placeholder; paused or frozen keep the video showing.
private fun MediaState.showsVideo() = this != MediaState.OFF && this != MediaState.MUTED
