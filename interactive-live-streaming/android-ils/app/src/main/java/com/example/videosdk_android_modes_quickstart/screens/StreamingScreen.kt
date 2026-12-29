package com.example.videosdk_android_modes_quickstart.screens


import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavController
import com.example.videosdk_android_modes_quickstart.MainApplication
import com.example.videosdk_android_modes_quickstart.R
import com.example.videosdk_android_modes_quickstart.StreamingRole
import com.example.videosdk_android_modes_quickstart.tokenAllowsPublishing
import com.example.videosdk_android_modes_quickstart.model.StreamViewModel
import com.example.videosdk_android_modes_quickstart.componenets.MyAppButton
import com.example.videosdk_android_modes_quickstart.componenets.MySpacer
import com.example.videosdk_android_modes_quickstart.componenets.MyText
import com.example.videosdk_android_modes_quickstart.componenets.ParticipantsGrid


@Composable
fun StreamingScreen(viewModel: StreamViewModel, navController: NavController,
    streamId: String,
    role: StreamingRole,
    context: Context
) {
    val app = context.applicationContext as MainApplication
    val isStreamLeft = viewModel.isStreamLeft
    val currentRole = viewModel.currentRole
    val isJoined = viewModel.isJoined

    LaunchedEffect(isStreamLeft) {
        if (isStreamLeft) {
            navController.popBackStack("join_screen", inclusive = false) }
    }

    // Back leaves the stream, the same as the Leave button
    BackHandler { viewModel.leaveStream() }

    // Show SDK errors as a Toast
    viewModel.errorMessage?.let { message ->
        LaunchedEffect(message) {
            Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
            viewModel.errorMessage = null
        }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        // Before joining, the header shows what you picked
        Header(streamId, if (isJoined) currentRole else role)
        MySpacer()
        ParticipantsGrid(
            participants = viewModel.currentParticipants,
            modifier = Modifier.weight(1f)
        )
        MySpacer()
        MediaControlButtons(
            onJoinClick = { viewModel.initStream(app, streamId, role) },
            onMicClick = { viewModel.toggleMic() },
            onCamClick = { viewModel.toggleWebcam()},
            onRoleToggleClick = { viewModel.toggleRole() },
            showMediaControls = currentRole == StreamingRole.Host,
            canSwitch = currentRole == StreamingRole.Host || tokenAllowsPublishing(app.hostToken),
            currentRole = currentRole,
            onLeaveClick = { viewModel.leaveStream() },
            isJoined = isJoined )
    }
}
@Composable
fun Header(streamId: String, role: StreamingRole) {
    val context = LocalContext.current
    val clipboardManager = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager

    Box(modifier = Modifier.fillMaxWidth()
                        .padding(8.dp),
        contentAlignment = Alignment.TopStart
    ) {
        Row( modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    MyText("StreamID: ", 28.sp)
                    MyText(streamId, 25.sp)
                    IconButton( onClick = {
                            val clip = ClipData.newPlainText("Stream ID", streamId)
                            clipboardManager.setPrimaryClip(clip)
                        })
                    {
                        //get baseline_content_copy_24 icon from Vector Asset
                        Icon( painter = painterResource(R.drawable.baseline_content_copy_24),
                            contentDescription = "Copy Stream ID",
                            modifier = Modifier.size(40.dp).padding(start = 8.dp)
                        )
                    }
                }
                Row {
                    MyText("You are: ", 20.sp)
                    MyText(role.name, 18.sp)
                }
            }
        }
    }
}

@Composable
fun MediaControlButtons(
    onJoinClick: () -> Unit,
    onMicClick: () -> Unit,
    onCamClick: () -> Unit,
    onRoleToggleClick: () -> Unit,
    onLeaveClick: () -> Unit,
    showMediaControls: Boolean = true,
    currentRole: StreamingRole,
    isJoined: Boolean,
    canSwitch: Boolean
) {
    Column( modifier = Modifier.fillMaxWidth()
                        .padding(6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Row( modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (!isJoined) {
                MyAppButton(onJoinClick, "Join")
            }
            if (showMediaControls && isJoined) {  // Only show media controls if joined
                MyAppButton(onMicClick, "ToggleMic")
                MyAppButton(onCamClick, "ToggleCam")
            }
        }

        Row( modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (isJoined) {
                MyAppButton(onLeaveClick, "Leave")
                MyAppButton(
                    task = onRoleToggleClick,
                    buttonName = if (currentRole == StreamingRole.Host)
                        "Switch to Audience"
                    else
                        "Switch to Host",
                    enabled = canSwitch
                )
            }
        }
    }
}