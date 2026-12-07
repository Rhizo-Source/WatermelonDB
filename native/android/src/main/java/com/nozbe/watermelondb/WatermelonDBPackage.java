package com.nozbe.watermelondb;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.facebook.react.BaseReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.module.model.ReactModuleInfo;
import com.facebook.react.module.model.ReactModuleInfoProvider;
import com.nozbe.watermelondb.jsi.WatermelonDBJSIModule;
import java.util.HashMap;
import java.util.Map;

// The package found by autolinking: both adapter modules, as TurboModules created on first use.
public class WatermelonDBPackage extends BaseReactPackage {
    @Nullable
    @Override
    public NativeModule getModule(@NonNull String name, @NonNull ReactApplicationContext reactContext) {
        switch (name) {
            case NativeWMDatabaseBridgeSpec.NAME:
                return new WMDatabaseBridge(reactContext);
            case NativeWMDatabaseJSIBridgeSpec.NAME:
                return new WatermelonDBJSIModule(reactContext);
            default:
                return null;
        }
    }

    @NonNull
    @Override
    public ReactModuleInfoProvider getReactModuleInfoProvider() {
        return () -> {
            Map<String, ReactModuleInfo> modules = new HashMap<>();
            modules.put(NativeWMDatabaseBridgeSpec.NAME, turboModuleInfo(NativeWMDatabaseBridgeSpec.NAME, WMDatabaseBridge.class));
            modules.put(NativeWMDatabaseJSIBridgeSpec.NAME, turboModuleInfo(NativeWMDatabaseJSIBridgeSpec.NAME, WatermelonDBJSIModule.class));
            return modules;
        };
    }

    private static ReactModuleInfo turboModuleInfo(String name, Class<? extends NativeModule> moduleClass) {
        return new ReactModuleInfo(
                name,
                moduleClass.getName(),
                false, // canOverrideExistingModule
                false, // needsEagerInit
                false, // isCxxModule
                true); // isTurboModule
    }
}
