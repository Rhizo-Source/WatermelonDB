package com.nozbe.watermelonTest

import android.util.Log
import androidx.test.core.app.launchActivity
import com.facebook.react.ReactApplication
import org.junit.Assert
import org.junit.Test

class BridgeTest {
    @Test
    fun testBridge() {
        BridgeTestReporter.startPhase(BridgeTestReporter.PHASE_MAIN)
        launchActivity<MainActivity>().use { scenario ->
            assertPassed("integration suite", BridgeTestReporter.awaitResult(timeoutMinutes = 5))

            // Reload the JS runtime as a dev reload or an over-the-air update does: the native
            // databases bound to the old runtime are torn down and JSI is installed again.
            BridgeTestReporter.startPhase(BridgeTestReporter.PHASE_AFTER_RELOAD)
            scenario.onActivity { activity ->
                (activity.application as ReactApplication).reactHost!!
                    .reload("WatermelonDB integration tests: runtime reload")
            }
            assertPassed("suite after a runtime reload", BridgeTestReporter.awaitResult(timeoutMinutes = 2))
        }
    }

    private fun assertPassed(suite: String, result: BridgeTestReporter.Result?) {
        when (result) {
            is BridgeTestReporter.Result.Success ->
                result.result.filter { it.isNotEmpty() }.forEach { Log.d("BridgeTest", it) }
            is BridgeTestReporter.Result.Failure ->
                Assert.fail("$suite:\n" + result.errors.filter { it.isNotEmpty() }.joinToString("\n"))
            null ->
                Assert.fail("$suite timed out without a report: either the JS could not run at all or one of the asynchronous tests never settled")
        }
    }
}
