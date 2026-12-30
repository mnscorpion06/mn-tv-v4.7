package com.mntv.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            Log.i("MnTvBoot", "BOOT_COMPLETED received — ensuring launcher ready")
            try {
                Thread {
                    try {
                        ProcessBuilder("su", "0", "sh", "/vendor/bin/mntv_power_fix.sh")
                            .redirectErrorStream(true)
                            .start()
                            .waitFor()
                    } catch (_: Exception) {
                    }
                }.start()
            } catch (_: Exception) {
            }
        }
    }
}
