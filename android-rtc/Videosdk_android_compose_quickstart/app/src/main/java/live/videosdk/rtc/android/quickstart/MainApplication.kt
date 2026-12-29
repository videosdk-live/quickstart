package live.videosdk.rtc.android.quickstart

import android.app.Application
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch
import live.videosdk.client.LogLevel
import live.videosdk.client.VideoSDK

class MainApplication : Application() {

    // Generate a token at https://app.videosdk.live/api-keys and paste it here.
    val sampleToken = "YOUR_TOKEN"

    override fun onCreate() {
        super.onCreate()
        // DEBUG shows what the SDK does while you build; without it the SDK logs at INFO.
        MainScope().launch { VideoSDK.initialize(logLevel = LogLevel.DEBUG) }
    }
}
