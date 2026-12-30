package com.mntv.launcher

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.speech.RecognizerIntent
import android.util.Log
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.util.Locale

class MainActivity : Activity() {

    private lateinit var webView: WebView
    private lateinit var bridge: MnTvBridge
    private val voiceRequestCode = 9001
    private val tag = "MnTvLauncher"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        hideSystemUi()

        webView = WebView(this)
        webView.setBackgroundColor(Color.parseColor("#10131A"))
        webView.isFocusable = true
        webView.isFocusableInTouchMode = true
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        webView.setLayerType(View.LAYER_TYPE_NONE, null)

        WebView.setWebContentsDebuggingEnabled(false)

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.textZoom = 100

        bridge = MnTvBridge(this, webView) { startVoiceRecognition() }
        webView.addJavascriptInterface(bridge, "MnTvBridge")

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun onPageFinished(view: WebView, url: String?) {
                super.onPageFinished(view, url)
                Log.i(tag, "Loaded: $url")
                bridge.requestNuvioSync()
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(msg: ConsoleMessage): Boolean {
                val level = msg.messageLevel().name
                Log.i("MnTvConsole", "[$level] ${msg.message()} (${msg.sourceId()}:${msg.lineNumber()})")
                return true
            }
        }

        setContentView(webView)
        webView.requestFocus()
        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
    }

    private fun hideSystemUi() {
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_FULLSCREEN
                or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            )
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemUi()
    }

    override fun onStart() {
        super.onStart()
        webView.resumeTimers()
    }

    override fun onResume() {
        super.onResume()
        hideSystemUi()
        webView.resumeTimers()
        webView.onResume()
        webView.post {
            webView.evaluateJavascript("if (window.__mntvOnResume) window.__mntvOnResume();", null)
        }
    }

    override fun onPause() {
        webView.onPause()
        super.onPause()
    }

    override fun onStop() {
        webView.pauseTimers()
        super.onStop()
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent?.hasCategory(Intent.CATEGORY_HOME) == true || intent?.action == Intent.ACTION_MAIN) {
            webView.post {
                webView.evaluateJavascript("if (window.__mntvGoHome) window.__mntvGoHome();", null)
            }
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val code = event.keyCode
        // Never intercept Power, Sleep, Wakeup, or Volume keys — let Android system policy own them.
        when (code) {
            KeyEvent.KEYCODE_POWER,
            KeyEvent.KEYCODE_SLEEP,
            KeyEvent.KEYCODE_WAKEUP,
            KeyEvent.KEYCODE_VOLUME_UP,
            KeyEvent.KEYCODE_VOLUME_DOWN,
            KeyEvent.KEYCODE_VOLUME_MUTE -> return super.dispatchKeyEvent(event)
        }

        if (event.action == KeyEvent.ACTION_DOWN) {
            when (code) {
                KeyEvent.KEYCODE_SETTINGS -> {
                    bridge.openDeviceSettings()
                    return true
                }
                KeyEvent.KEYCODE_SEARCH,
                KeyEvent.KEYCODE_VOICE_ASSIST -> {
                    startVoiceRecognition()
                    return true
                }
                KeyEvent.KEYCODE_MENU -> {
                    webView.evaluateJavascript("if (window.__mntvOpenPowerMenu) window.__mntvOpenPowerMenu();", null)
                    return true
                }
                KeyEvent.KEYCODE_BACK -> {
                    webView.evaluateJavascript(
                        "(function(){ return window.__mntvOnBack ? window.__mntvOnBack() : false; })()",
                        null
                    )
                    return true
                }
            }
        } else if (event.action == KeyEvent.ACTION_UP && code == KeyEvent.KEYCODE_BACK) {
            return true
        }

        // Convert DPAD_CENTER to Enter key so React button onClick / onKeyDown trigger reliably
        if (code == KeyEvent.KEYCODE_DPAD_CENTER) {
            val mapped = KeyEvent(
                event.downTime,
                event.eventTime,
                event.action,
                KeyEvent.KEYCODE_ENTER,
                event.repeatCount,
                event.metaState,
                event.deviceId,
                event.scanCode,
                event.flags,
                event.source
            )
            return webView.dispatchKeyEvent(mapped)
        }

        return super.dispatchKeyEvent(event)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // Handled cleanly inside WebView JS via dispatchKeyEvent
    }

    private fun startVoiceRecognition() {
        runOnUiThread {
            try {
                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(
                        RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                        RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                    )
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
                    putExtra(RecognizerIntent.EXTRA_PROMPT, "Search movies, series, or apps")
                }
                @Suppress("DEPRECATION")
                startActivityForResult(intent, voiceRequestCode)
            } catch (e: Exception) {
                Log.w(tag, "Voice recognition unavailable: ${e.message}")
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == voiceRequestCode && resultCode == RESULT_OK && data != null) {
            val results = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
            val text = results?.firstOrNull()?.trim().orEmpty()
            if (text.isNotEmpty()) {
                val quoted = JSONObject.quote(text)
                webView.evaluateJavascript(
                    "if (window.__mntvVoiceResult) window.__mntvVoiceResult($quoted);",
                    null
                )
            }
        }
    }
}
