package com.nozbe.watermelondb.jsi;

import com.facebook.proguard.annotations.DoNotStrip;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.module.annotations.ReactModule;
import com.facebook.react.turbomodule.core.interfaces.BindingsInstallerHolder;
import com.facebook.react.turbomodule.core.interfaces.TurboModuleWithJSIBindings;
import com.nozbe.watermelondb.NativeWMDatabaseJSIBridgeSpec;

// TurboModule (interface generated from src/specs/NativeWMDatabaseJSIBridge.js) that installs the
// JSI adapter itself: React Native calls getBindingsInstaller() and runs the returned installer on
// the JS thread of every runtime it creates, reloads included (see JSIModule.cpp).
@ReactModule(name = NativeWMDatabaseJSIBridgeSpec.NAME)
public class WatermelonDBJSIModule extends NativeWMDatabaseJSIBridgeSpec
        implements TurboModuleWithJSIBindings {

    public WatermelonDBJSIModule(ReactApplicationContext reactContext) {
        super(reactContext);
        // Also loads libwatermelondb-jsi, which registers getBindingsInstaller
        JSIInstaller.setContext(reactContext);
    }

    // The bindings are installed when React Native creates this module, before JS can call it.
    // Kept for callers that still install JSI explicitly.
    @Override
    public boolean install() {
        return true;
    }

    @DoNotStrip
    @Override
    public native BindingsInstallerHolder getBindingsInstaller();
}
