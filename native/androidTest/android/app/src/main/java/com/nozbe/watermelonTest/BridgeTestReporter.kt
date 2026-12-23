package com.nozbe.watermelonTest

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.logging.Logger

class BridgeTestReporter(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    sealed class Result {
        class Success(val result: List<String>) : Result()
        class Failure(val errors: List<String>) : Result()
    }

    override fun getName() = "BridgeTestReporter"

    // Tells the JS which suite to run: the instrumented test reloads the JS runtime between two
    // phases, and the module (with its constants) is created again for each runtime.
    override fun getConstants(): Map<String, Any> = mapOf("phase" to phase)

    companion object {
        const val PHASE_MAIN = "main"
        const val PHASE_AFTER_RELOAD = "afterReload"

        @Volatile private var phase = PHASE_MAIN
        @Volatile private var result: Result? = null
        @Volatile private var finished = CountDownLatch(1)

        fun startPhase(newPhase: String) {
            result = null
            finished = CountDownLatch(1)
            phase = newPhase
        }

        // Null when the JS never reported (it could not run, or a test never settled)
        fun awaitResult(timeoutMinutes: Long): Result? {
            finished.await(timeoutMinutes, TimeUnit.MINUTES)
            return result
        }
    }

    @Suppress("UNCHECKED_CAST")
    @ReactMethod
    fun testsFinished(report: ReadableMap) {
        Logger.getLogger(name).info(report.toString())
        val tempResult = report.toHashMap()["results"] as ArrayList<HashMap<String, Any>>
        result = if (report.getInt("errorCount") > 0) {
            val messages = tempResult.map {
                if (!(it["passed"] as Boolean)) {
                    it["message"] as String? ?: ""
                } else {
                    ""
                }
            }
            Result.Failure(messages)
        } else {
            val messages = tempResult.map {
                if (it["passed"] as Boolean) {
                    it["message"] as String? ?: ""
                } else {
                    ""
                }
            }
            Result.Success(messages)
        }
        finished.countDown()
    }
}
