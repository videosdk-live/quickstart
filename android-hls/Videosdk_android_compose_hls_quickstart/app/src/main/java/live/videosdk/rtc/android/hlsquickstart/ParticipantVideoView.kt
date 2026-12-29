package live.videosdk.rtc.android.hlsquickstart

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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.withContext
import live.videosdk.client.Participant
import live.videosdk.client.VideoSDKVideoView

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
    // The tile follows the participant's camera and name as they change.
    val cameras by participant.cameras.collectAsState()
    val name by participant.name.collectAsState()

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .aspectRatio(3f / 4f)
            .background(Color.DarkGray)
    ) {
        // VideoSDKVideoView is a classic View, so it is wrapped in AndroidView.
        var videoView by remember { mutableStateOf<VideoSDKVideoView?>(null) }
        AndroidView(
            factory = { context -> VideoSDKVideoView(context).also { videoView = it } },
            modifier = Modifier.fillMaxSize()
        )

        // attach() and detach() are suspend functions. Attached once: the SDK shows the camera whenever it is on.
        videoView?.let { view ->
            LaunchedEffect(participant, view) {
                try {
                    participant.attach(view)
                    awaitCancellation()
                } finally {
                    withContext(NonCancellable) { participant.detach(view) }
                }
            }
        }

        if (cameras.none { it.on }) {
            // Covers the video view, which may still hold the last frame
            Box(
                modifier = Modifier.fillMaxSize().background(Color.DarkGray),
                contentAlignment = Alignment.Center
            ) {
                Text(text = "Camera off", color = Color.White)
            }
        }

        Text(
            text = name,
            color = Color.White,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(Color(0x99000000))
                .padding(4.dp)
        )
    }
}
