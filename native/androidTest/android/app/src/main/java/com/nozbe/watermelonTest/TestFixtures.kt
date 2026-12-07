package com.nozbe.watermelonTest

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.turbomodule.core.interfaces.TurboModule
import java.io.File
import java.io.FileNotFoundException

// Installs database files shipped in the test APK assets where WatermelonDB looks for a
// database named `dbName`, so integration tests can open files written by older builds.
class TestFixtures(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "TestFixtures"

    @ReactMethod
    fun installDatabase(assetPath: String, dbName: String, promise: Promise) {
        try {
            // Same resolution as WatermelonDB (WMDatabase / JSIInstaller)
            val target = reactContext.getDatabasePath("$dbName.db").path.replace("/databases", "")
            for (suffix in listOf("-wal", "-shm")) {
                File(target + suffix).delete()
            }
            copyAsset("$assetPath.db", File(target))
            try {
                copyAsset("$assetPath.db-wal", File("$target-wal"))
            } catch (_: FileNotFoundException) {
                // Fixture without pending WAL content
            }
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("fixture_install_failed", e)
        }
    }

    // "turbo" when React Native runs the module as a TurboModule (its class implements
    // TurboModule, as codegen specs do), "legacy" when it goes through the interop layer.
    @ReactMethod(isBlockingSynchronousMethod = true)
    fun nativeModuleKind(name: String): String =
        when (reactContext.getNativeModule(name)) {
            null -> "missing"
            is TurboModule -> "turbo"
            else -> "legacy"
        }

    private fun copyAsset(assetPath: String, target: File) {
        reactContext.assets.open(assetPath).use { input ->
            target.outputStream().use { output -> input.copyTo(output) }
        }
    }
}
