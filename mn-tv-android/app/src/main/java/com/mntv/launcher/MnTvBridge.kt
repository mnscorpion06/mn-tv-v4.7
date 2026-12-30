package com.mntv.launcher

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.Build
import android.provider.Settings
import android.util.Base64
import android.util.Log
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.Inet4Address
import java.net.NetworkInterface
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

class MnTvBridge(
    private val context: Context,
    private val webView: WebView,
    private val onStartVoice: () -> Unit
) {
    private val tag = "MnTvBridge"
    private val executor = Executors.newSingleThreadExecutor()
    private val iconCache = ConcurrentHashMap<String, String>()

    @Volatile
    private var lastNuvioJson: String? = null

    private fun friendlyIdForPackage(pkg: String): String {
        return when (pkg) {
            "com.nuvio.tv" -> "nuvio"
            "com.netflix.mediaclient", "com.netflix.ninja" -> "netflix"
            "org.videolan.vlc" -> "vlc"
            "com.google.android.youtube.tv", "com.google.android.youtube" -> "youtube"
            "com.rockchips.mediacenter", "com.rockchip.mediacenter" -> "media-center"
            "com.android.chrome" -> "chrome"
            "com.android.vending" -> "play-store"
            "com.yxt.appstore" -> "appstore"
            "com.rockchips.dlna" -> "dlna"
            "com.rockchip.wfd" -> "wifidisplay"
            else -> pkg.lowercase(Locale.US).replace(Regex("[^a-z0-9]+"), "-")
        }
    }

    private fun accentForPackage(pkg: String): String {
        return when (pkg) {
            "com.nuvio.tv" -> "#4F46E5"
            "com.netflix.mediaclient", "com.netflix.ninja" -> "#E50914"
            "org.videolan.vlc" -> "#F97316"
            "com.google.android.youtube.tv" -> "#DC2626"
            "com.rockchips.mediacenter" -> "#0EA5E9"
            "com.android.chrome" -> "#3B82F6"
            "com.android.vending" -> "#22C55E"
            "com.yxt.appstore" -> "#0284C7"
            "com.rockchips.dlna" -> "#1D4ED8"
            "com.rockchip.wfd" -> "#0F766E"
            else -> "#4D8EFF"
        }
    }

    private fun categoryForPackage(pkg: String): String {
        return when (pkg) {
            "com.nuvio.tv", "com.netflix.mediaclient", "com.netflix.ninja" -> "Streaming"
            "org.videolan.vlc", "com.rockchips.mediacenter" -> "Media Player"
            "com.google.android.youtube.tv" -> "Video"
            "com.android.chrome" -> "Browser"
            "com.android.vending", "com.yxt.appstore" -> "App Store"
            "com.rockchips.dlna", "com.rockchip.wfd" -> "Casting"
            "com.android.tv.settings" -> "System"
            else -> "TV App"
        }
    }

    private fun drawableToDataUri(pkg: String, drawable: Drawable?): String {
        if (drawable == null) return ""
        iconCache[pkg]?.let { return it }
        return try {
            val size = 96
            val bitmap = if (drawable is BitmapDrawable && drawable.bitmap != null) {
                Bitmap.createScaledBitmap(drawable.bitmap, size, size, true)
            } else {
                val b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
                val canvas = Canvas(b)
                drawable.setBounds(0, 0, canvas.width, canvas.height)
                drawable.draw(canvas)
                b
            }
            val bos = ByteArrayOutputStream()
            bitmap.compress(Bitmap.CompressFormat.PNG, 90, bos)
            val uri = "data:image/png;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP)
            iconCache[pkg] = uri
            uri
        } catch (e: Exception) {
            ""
        }
    }

    @JavascriptInterface
    fun getInstalledApps(): String {
        val pm = context.packageManager
        val seen = linkedSetOf<String>()
        val result = JSONArray()

        val intents = listOf(
            Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LEANBACK_LAUNCHER),
            Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        )

        val excluded = setOf(
            context.packageName,
            "com.boxhome.launcher",
            "com.droidlogic.yxtlauncher3",
            "com.example.a",
            "com.example.changeled",
            "com.cghs.stresstest",
            "com.rockchip.devicetest"
        )

        for (intent in intents) {
            val resolved = pm.queryIntentActivities(intent, 0)
            for (info in resolved) {
                val pkg = info.activityInfo?.packageName ?: continue
                if (pkg in excluded || !seen.add(pkg)) continue
                try {
                    val appInfo = pm.getApplicationInfo(pkg, 0)
                    if (!appInfo.enabled) continue
                    val pkgInfo = pm.getPackageInfo(pkg, 0)
                    val label = info.loadLabel(pm)?.toString()?.trim().orEmpty().ifEmpty { pkg }
                    val friendlyId = friendlyIdForPackage(pkg)
                    val useCustomSvg = friendlyId in setOf(
                        "nuvio", "netflix", "vlc", "youtube", "media-center",
                        "chrome", "play-store", "appstore", "dlna", "wifidisplay"
                    )
                    val obj = JSONObject().apply {
                        put("id", friendlyId)
                        put("name", label)
                        put("category", categoryForPackage(pkg))
                        put("version", pkgInfo.versionName ?: "1.0")
                        put("packageId", pkg)
                        put("size", "Installed")
                        put("description", "$label installed on your Android TV receiver.")
                        put("accentColor", accentForPackage(pkg))
                        if (!useCustomSvg) {
                            put("iconDataUri", drawableToDataUri(pkg, info.loadIcon(pm)))
                        }
                    }
                    result.put(obj)
                } catch (_: Exception) {
                    // skip unqueryable app
                }
            }
        }
        return result.toString()
    }

    @JavascriptInterface
    fun launchApp(packageId: String): Boolean {
        return try {
            val pm = context.packageManager
            val intent = pm.getLeanbackLaunchIntentForPackage(packageId)
                ?: pm.getLaunchIntentForPackage(packageId)
                ?: return false
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            true
        } catch (e: Exception) {
            Log.e(tag, "launchApp($packageId) failed: ${e.message}")
            false
        }
    }

    @JavascriptInterface
    fun openAppInfo(packageId: String) {
        try {
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:$packageId")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (e: Exception) {
            Log.e(tag, "openAppInfo failed: ${e.message}")
        }
    }

    @JavascriptInterface
    fun openDeviceSettings() {
        val candidates = listOf(
            Intent().setClassName("com.android.tv.settings", "com.android.tv.settings.MainSettings"),
            Intent(Settings.ACTION_SETTINGS)
        )
        for (intent in candidates) {
            try {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
                return
            } catch (_: Exception) {
            }
        }
    }

    @JavascriptInterface
    fun openWifiSettings() {
        val candidates = listOf(
            Intent(Settings.ACTION_WIFI_SETTINGS),
            Intent(Settings.ACTION_WIRELESS_SETTINGS),
            Intent(Settings.ACTION_SETTINGS)
        )
        for (intent in candidates) {
            try {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
                return
            } catch (_: Exception) {
            }
        }
    }

    @JavascriptInterface
    fun openDefaultHomeSettings() {
        try {
            val intent = Intent(Settings.ACTION_HOME_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (_: Exception) {
            openDeviceSettings()
        }
    }

    @JavascriptInterface
    fun openAccessibilitySettings() {
        try {
            val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (_: Exception) {
            openDeviceSettings()
        }
    }

    private fun getLocalIp(): String {
        return try {
            val ifaces = NetworkInterface.getNetworkInterfaces() ?: return ""
            for (iface in ifaces) {
                if (!iface.isUp || iface.isLoopback) continue
                for (addr in iface.inetAddresses) {
                    if (addr is Inet4Address && !addr.isLoopbackAddress) {
                        return addr.hostAddress ?: ""
                    }
                }
            }
            ""
        } catch (_: Exception) {
            ""
        }
    }

    @JavascriptInterface
    fun getNetworkStatus(): String {
        val obj = JSONObject()
        try {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val network = cm.activeNetwork
            val caps = if (network != null) cm.getNetworkCapabilities(network) else null
            val connected = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
            val isEth = caps?.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) == true
            val isWifi = caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
            var ssid = ""
            var level = 0
            if (isWifi) {
                val wm = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
                @Suppress("DEPRECATION")
                val info = wm.connectionInfo
                ssid = info?.ssid?.replace("\"", "")?.takeIf { it != "<unknown ssid>" } ?: "Wi-Fi"
                level = WifiManager.calculateSignalLevel(info?.rssi ?: -100, 5)
            }
            obj.put("connected", connected)
            obj.put("type", if (isEth) "ethernet" else if (isWifi) "wifi" else "none")
            obj.put("ssid", ssid)
            obj.put("level", level)
            obj.put("ip", getLocalIp())
        } catch (_: Exception) {
            obj.put("connected", false)
            obj.put("type", "none")
            obj.put("ssid", "")
            obj.put("level", 0)
            obj.put("ip", "")
        }
        return obj.toString()
    }

    @JavascriptInterface
    fun getSystemInfo(): String {
        val rootAvailable = File("/system/xbin/su").exists() || File("/system/bin/su").exists()
        val deviceName = try {
            Settings.Global.getString(context.contentResolver, "device_name") ?: Build.MODEL
        } catch (_: Exception) {
            Build.MODEL
        }
        return JSONObject().apply {
            put("model", Build.MODEL)
            put("deviceName", deviceName)
            put("androidVersion", Build.VERSION.RELEASE)
            put("versionName", "4.7")
            put("rootAvailable", rootAvailable)
            put("ip", getLocalIp())
        }.toString()
    }

    @JavascriptInterface
    fun startVoiceSearch() {
        onStartVoice()
    }

    @JavascriptInterface
    fun getNuvioCatalog(): String {
        return lastNuvioJson ?: buildLocalNuvioPayload().toString()
    }

    @JavascriptInterface
    fun requestNuvioSync() {
        executor.execute {
            try {
                val payload = buildLocalNuvioPayload()
                val trendingSeries = fetchCinemetaOrNuvio("https://catalog.nuvio.tv/catalog/series/trending-series.json", "series")
                val trendingMovies = fetchCinemetaOrNuvio("https://catalog.nuvio.tv/catalog/movie/trending-movies.json", "movie")
                val hero = JSONArray()
                for (i in 0 until minOf(4, trendingMovies.length())) {
                    hero.put(trendingMovies.getJSONObject(i))
                }
                for (i in 0 until minOf(2, trendingSeries.length())) {
                    hero.put(trendingSeries.getJSONObject(i))
                }
                if (trendingSeries.length() > 0) payload.put("trendingSeries", trendingSeries)
                if (trendingMovies.length() > 0) payload.put("trendingMovies", trendingMovies)
                if (hero.length() > 0) payload.put("hero", hero)
                val json = payload.toString()
                lastNuvioJson = json
                val quoted = JSONObject.quote(json)
                webView.post {
                    webView.evaluateJavascript(
                        "if (window.__mntvNuvioUpdated) window.__mntvNuvioUpdated($quoted);",
                        null
                    )
                }
            } catch (e: Exception) {
                Log.w(tag, "requestNuvioSync error: ${e.message}")
            }
        }
    }

    private fun buildLocalNuvioPayload(): JSONObject {
        val cwArr = JSONArray()
        val libArr = JSONArray()
        val cwFile = File(context.filesDir, "continue_watching.json")
        if (cwFile.exists()) {
            try {
                val raw = JSONArray(cwFile.readText())
                for (i in 0 until minOf(12, raw.length())) {
                    val src = raw.getJSONObject(i)
                    val pct = Math.round(src.optDouble("progress", 0.0) * 100.0).toInt().coerceIn(0, 100)
                    val mediaType = if (src.optString("mediaType") == "series") "series" else "movie"
                    val mediaId = src.optString("mediaId", src.optString("id"))
                    cwArr.put(makeMediaJson(
                        id = mediaId,
                        imdbId = if (mediaId.startsWith("tt")) mediaId else "",
                        title = src.optString("title"),
                        type = mediaType,
                        years = "",
                        rating = "8.0",
                        genre = "Nuvio Sync",
                        synopsis = src.optString("subtitle", "Resume watching on Nuvio TV."),
                        image = src.optString("posterUrl"),
                        posterUrl = src.optString("posterUrl"),
                        logoUrl = src.optString("logoUrl"),
                        deepLinkUri = src.optString("deepLinkUri"),
                        progress = pct,
                        episode = src.optString("subtitle").takeIf { it.isNotBlank() } ?: if (mediaType == "movie") "Feature" else ""
                    ))
                }
            } catch (e: Exception) {
                Log.w(tag, "Failed reading continue_watching.json: ${e.message}")
            }
        }
        val libFile = File(context.filesDir, "synced_library.json")
        if (libFile.exists()) {
            try {
                val obj = JSONObject(libFile.readText())
                val items = obj.optJSONArray("items") ?: JSONArray()
                for (i in 0 until minOf(30, items.length())) {
                    val src = items.getJSONObject(i)
                    val mediaId = src.optString("id")
                    val mediaType = if (src.optString("type") == "series") "series" else "movie"
                    val metaLine = src.optString("metaLine")
                    val year = Regex("\\b(19|20)\\d{2}(?:[-–]\\d{0,4})?\\b").find(metaLine)?.value ?: ""
                    val rating = Regex("IMDb\\s+([0-9.]+)").find(metaLine)?.groupValues?.getOrNull(1) ?: "7.5"
                    val bg = src.optString("backgroundUrl").ifBlank { src.optString("posterUrl") }
                    libArr.put(makeMediaJson(
                        id = mediaId,
                        imdbId = if (mediaId.startsWith("tt")) mediaId else "",
                        title = src.optString("title"),
                        type = mediaType,
                        years = year,
                        rating = rating,
                        genre = metaLine.substringAfterLast("•", "").trim().ifBlank { if (mediaType == "series") "Series" else "Movie" },
                        synopsis = src.optString("description", "Saved in your Nuvio library."),
                        image = bg,
                        posterUrl = src.optString("posterUrl"),
                        logoUrl = src.optString("logoUrl"),
                        deepLinkUri = src.optString("deepLinkUri"),
                        progress = 0,
                        episode = if (mediaType == "movie") "Feature" else "Series"
                    ))
                }
            } catch (e: Exception) {
                Log.w(tag, "Failed reading synced_library.json: ${e.message}")
            }
        }
        val authPrefs = context.getSharedPreferences("mntv_nuvio_cloud_auth", Context.MODE_PRIVATE)
        val hasToken = !authPrefs.getString("access_token", null).isNullOrBlank()
        val timeLabel = SimpleDateFormat("h:mm a", Locale.getDefault()).format(Date())
        return JSONObject().apply {
            put("hero", JSONArray())
            put("trendingSeries", JSONArray())
            put("trendingMovies", JSONArray())
            put("continueWatching", cwArr)
            put("library", libArr)
            put("signedInEmail", if (hasToken) "Nuvio Cloud" else JSONObject.NULL)
            put("syncedAt", timeLabel)
            put("cwCount", cwArr.length())
            put("libCount", libArr.length())
        }
    }

    private fun fetchCinemetaOrNuvio(urlStr: String, type: String): JSONArray {
        val out = JSONArray()
        var conn: HttpURLConnection? = null
        try {
            conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                connectTimeout = 6000
                readTimeout = 8000
                requestMethod = "GET"
                setRequestProperty("User-Agent", "MN-TV/4.7")
            }
            if (conn.responseCode !in 200..299) return out
            val body = BufferedReader(InputStreamReader(conn.inputStream)).use { it.readText() }
            val metas = JSONObject(body).optJSONArray("metas") ?: return out
            for (i in 0 until minOf(12, metas.length())) {
                val m = metas.getJSONObject(i)
                val id = m.optString("id")
                val bg = m.optString("background").ifBlank { m.optString("poster") }
                val genres = m.optJSONArray("genres")
                val genreStr = if (genres != null && genres.length() > 0) {
                    (0 until minOf(2, genres.length())).joinToString(", ") { genres.optString(it) }
                } else {
                    if (type == "series") "Series" else "Movie"
                }
                val rating = m.optString("imdbRating").ifBlank { "7.8" }
                val years = m.optString("releaseInfo").ifBlank { m.optString("year") }
                out.put(makeMediaJson(
                    id = id,
                    imdbId = if (id.startsWith("tt")) id else "",
                    title = m.optString("name"),
                    type = type,
                    years = years,
                    rating = rating,
                    genre = genreStr,
                    synopsis = m.optString("description", "Stream on Nuvio TV."),
                    image = bg,
                    posterUrl = m.optString("poster"),
                    logoUrl = m.optString("logo"),
                    deepLinkUri = "stremio:///detail/$type/$id",
                    progress = 0,
                    episode = if (type == "movie") "Feature" else "Series"
                ))
            }
        } catch (e: Exception) {
            Log.w(tag, "Fetch $urlStr failed: ${e.message}")
        } finally {
            conn?.disconnect()
        }
        return out
    }

    private fun makeMediaJson(
        id: String,
        imdbId: String,
        title: String,
        type: String,
        years: String,
        rating: String,
        genre: String,
        synopsis: String,
        image: String,
        posterUrl: String,
        logoUrl: String,
        deepLinkUri: String,
        progress: Int,
        episode: String
    ): JSONObject {
        return JSONObject().apply {
            put("id", id)
            if (imdbId.isNotEmpty()) put("imdbId", imdbId)
            put("title", title)
            put("heroTitle", title.uppercase(Locale.US))
            put("type", type)
            put("source", "Nuvio")
            put("years", years.ifBlank { "2026" })
            put("episode", episode)
            put("durationMinutes", if (type == "series") 45 else 110)
            put("rating", rating)
            put("contentRating", if (type == "series") "TV-14" else "PG-13")
            put("videoFormat", "4K HDR")
            put("audioFormat", "5.1 Surround")
            put("genre", genre)
            put("creator", "Nuvio TV")
            put("cast", JSONArray())
            put("trailerDuration", "2:00")
            put("trailerCaptions", JSONArray())
            put("captions", JSONArray())
            put("synopsis", synopsis)
            put("image", image)
            put("posterUrl", posterUrl)
            put("logoUrl", logoUrl)
            put("deepLinkUri", deepLinkUri)
            put("imagePosition", "top")
            put("progress", progress)
        }
    }

    @JavascriptInterface
    fun launchMediaInNuvio(deepLinkUri: String, mediaType: String, imdbId: String): Boolean {
        val uris = mutableListOf<String>()
        if (deepLinkUri.isNotBlank()) uris.add(deepLinkUri)
        if (imdbId.isNotBlank()) {
            uris.add("stremio:///detail/$mediaType/$imdbId")
            uris.add("nuvio://detail/$mediaType/$imdbId")
        }
        for (u in uris) {
            try {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(u)).apply {
                    setPackage("com.nuvio.tv")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                return true
            } catch (_: Exception) {
            }
        }
        return launchApp("com.nuvio.tv")
    }

    @JavascriptInterface
    fun performPowerAction(action: String) {
        executor.execute {
            val cmd = when (action.lowercase(Locale.US)) {
                "poweroff", "shutdown" -> arrayOf("su", "0", "sh", "/vendor/bin/mntv_poweroff.sh")
                "reboot", "restart" -> arrayOf("su", "0", "reboot")
                "sleep", "standby" -> arrayOf("su", "0", "sh", "/vendor/bin/mntv_sleep.sh")
                else -> return@execute
            }
            try {
                Log.i(tag, "Executing power action: $action")
                val proc = ProcessBuilder(*cmd).redirectErrorStream(true).start()
                proc.waitFor()
            } catch (e: Exception) {
                Log.e(tag, "Power action $action failed: ${e.message}")
            }
        }
    }
}
