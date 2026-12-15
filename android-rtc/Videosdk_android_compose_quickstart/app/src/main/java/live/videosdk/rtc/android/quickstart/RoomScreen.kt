package live.videosdk.rtc.android.quickstart

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun RoomScreen(roomId: String, viewModel: RoomViewModel, modifier: Modifier = Modifier) {
    // Back button leaves the room; me.roomLeft brings the join screen back.
    BackHandler { viewModel.leaveRoom() }

    Column(modifier = modifier.fillMaxSize()) {
        Text(
            text = "Room ID: $roomId",
            style = MaterialTheme.typography.titleMedium,
            modifier = Modifier.padding(16.dp)
        )

        ParticipantsGrid(viewModel.participants, Modifier.weight(1f))

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(8.dp),
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            Button(onClick = { viewModel.toggleMic() }) {
                Text(if (viewModel.micOn) "Mute Mic" else "Unmute Mic")
            }
            Button(onClick = { viewModel.toggleCamera() }) {
                Text(if (viewModel.cameraOn) "Cam Off" else "Cam On")
            }
            Button(onClick = { viewModel.leaveRoom() }) {
                Text("Leave")
            }
        }
    }
}
