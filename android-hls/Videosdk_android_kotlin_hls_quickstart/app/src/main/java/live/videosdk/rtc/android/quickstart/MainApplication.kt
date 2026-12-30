package live.videosdk.rtc.android.quickstart

import android.app.Application
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch
import live.videosdk.client.LogLevel
import live.videosdk.client.VideoSDK

class MainApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        // The SDK starts itself; DEBUG shows what it does while you build.
        MainScope().launch { VideoSDK.setLogLevel(LogLevel.DEBUG) }
    }
}
