package live.videosdk.rtc.android.quickstart

import android.app.Application
import live.videosdk.rtc.android.LogLevel
import live.videosdk.rtc.android.VideoSDK

class MainApplication : Application() {

    // Generate a token at https://app.videosdk.live/api-keys and paste it here.
    val sampleToken = "YOUR_TOKEN"

    override fun onCreate() {
        super.onCreate()
        // DEBUG shows what the SDK does while you build; without it the SDK logs at INFO.
        VideoSDK.initialize(applicationContext, LogLevel.DEBUG)
    }
}
