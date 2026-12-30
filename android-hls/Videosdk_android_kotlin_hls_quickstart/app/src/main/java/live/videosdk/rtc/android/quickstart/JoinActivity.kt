package live.videosdk.rtc.android.quickstart

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.androidnetworking.AndroidNetworking
import com.androidnetworking.error.ANError
import com.androidnetworking.interfaces.JSONObjectRequestListener
import org.json.JSONException
import org.json.JSONObject

class JoinActivity : AppCompatActivity() {
    // Replace with tokens you generated from the VideoSDK Dashboard
    // Host token grants: canJoinDirectly, canPublish, canSubscribe, canModerateMedia, canToggleHls. Also creates rooms.
    private val hostToken = "YOUR_TOKEN"
    // Viewer token grants: canJoinDirectly, canSubscribe
    private val viewerToken = "YOUR_TOKEN"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_join)
        val btnCreate = findViewById<Button>(R.id.btnCreateMeeting)
        val btnJoinHost = findViewById<Button>(R.id.btnJoinHostMeeting)
        val btnJoinViewer = findViewById<Button>(R.id.btnJoinViewerMeeting)
        val etMeetingId = findViewById<EditText>(R.id.etMeetingId)
        checkSelfPermission(REQUESTED_PERMISSIONS[0], PERMISSION_REQ_ID)
        checkSelfPermission(REQUESTED_PERMISSIONS[1], PERMISSION_REQ_ID)

        // create meeting and join as Host
        btnCreate.setOnClickListener {
            createMeeting(
                hostToken
            )
        }

        // Join as Host
        btnJoinHost.setOnClickListener {
            val meetingId = etMeetingId.text.toString().trim { it <= ' ' }
            if (meetingId.isEmpty()) {
                Toast.makeText(this@JoinActivity, "Please enter the meeting ID", Toast.LENGTH_LONG).show()
                return@setOnClickListener
            }
            val intent = Intent(this@JoinActivity, MeetingActivity::class.java)
            intent.putExtra("token", hostToken)
            intent.putExtra("meetingId", meetingId)
            intent.putExtra("isHost", true)
            startActivity(intent)
        }

        // Join as Viewer
        btnJoinViewer.setOnClickListener {
            val meetingId = etMeetingId.text.toString().trim { it <= ' ' }
            if (meetingId.isEmpty()) {
                Toast.makeText(this@JoinActivity, "Please enter the meeting ID", Toast.LENGTH_LONG).show()
                return@setOnClickListener
            }
            val intent = Intent(this@JoinActivity, MeetingActivity::class.java)
            intent.putExtra("token", viewerToken)
            intent.putExtra("meetingId", meetingId)
            intent.putExtra("isHost", false)
            startActivity(intent)
        }
    }

    private fun createMeeting(token: String) {
        // we will make an API call to VideoSDK Server to get a roomId
        AndroidNetworking.post("https://api.videosdk.live/v2/rooms")
            .addHeaders("Authorization", token) //we will pass the token in the Headers
            .build()
            .getAsJSONObject(object : JSONObjectRequestListener {
                override fun onResponse(response: JSONObject) {
                    try {
                        // response will contain `roomId`
                        val meetingId = response.getString("roomId")

                        // starting the MeetingActivity with received roomId and our sampleToken
                        val intent = Intent(this@JoinActivity, MeetingActivity::class.java)
                        intent.putExtra("token", hostToken)
                        intent.putExtra("meetingId", meetingId)
                        intent.putExtra("isHost", true)
                        startActivity(intent)
                    } catch (e: JSONException) {
                        e.printStackTrace()
                    }
                }

                override fun onError(anError: ANError) {
                    val errorMessage = if (anError.errorBody != null) {
                        try {
                            // Parse the JSON error response
                            val errorJson = JSONObject(anError.errorBody)
                            val statusCode = errorJson.getInt("statusCode")
                            val error = errorJson.getString("error")

                            // this will return String form ths if Block
                            "Error $statusCode: $error"

                        } catch (e: JSONException) {
                            anError.message ?: "Unknown error"
                        }
                    } else {
                        anError.message ?: "Unknown error"
                    }
                    Toast.makeText(this@JoinActivity, errorMessage, Toast.LENGTH_LONG).show()
                    anError.printStackTrace()
                }
            })
    }

    private fun checkSelfPermission(permission: String, requestCode: Int) {
        if (ContextCompat.checkSelfPermission(this, permission) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(this, REQUESTED_PERMISSIONS, requestCode)
        }
    }

    companion object {
        private const val PERMISSION_REQ_ID = 22
        private val REQUESTED_PERMISSIONS = arrayOf(
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.CAMERA
        )
    }
}
