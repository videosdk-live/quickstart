package live.videosdk.rtc.android.hlsquickstart

import android.app.Application
import android.util.Base64
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch
import live.videosdk.client.LogLevel
import live.videosdk.client.VideoSDK
import org.json.JSONObject

class MainApplication : Application() {

    // Generate tokens at https://app.videosdk.live/api-keys and paste them here.
    // Grant: canJoinDirectly, canPublish, canSubscribe, canToggleHls. Also creates rooms.
    val hostToken = "YOUR_TOKEN"
    // Grant: canJoinDirectly, canSubscribe.
    val audienceToken = "YOUR_TOKEN"

    override fun onCreate() {
        super.onCreate()
        // DEBUG shows what the SDK does while you build; without it the SDK logs at INFO.
        MainScope().launch { VideoSDK.setLogLevel(LogLevel.DEBUG) }
    }
}

// Reads canPublish from the token's grant before joining; a token that cannot be read is left for join() to refuse.
fun tokenAllowsPublishing(token: String): Boolean = runCatching {
    val payload = String(Base64.decode(token.split(".")[1], Base64.URL_SAFE))
    JSONObject(payload).getJSONObject("grant").optBoolean("canPublish")
}.getOrDefault(true)
