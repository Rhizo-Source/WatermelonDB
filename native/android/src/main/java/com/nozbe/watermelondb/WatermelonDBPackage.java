package com.nozbe.watermelondb;

import androidx.annotation.NonNull;
import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;
import com.nozbe.watermelondb.jsi.WatermelonDBJSIModule;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

// The package found by autolinking: provides both the asynchronous and the JSI adapter modules.
public class WatermelonDBPackage implements ReactPackage {
    @NonNull
    @Override
    public List<NativeModule> createNativeModules(@NonNull ReactApplicationContext reactAppContext) {
        List<NativeModule> modules = new ArrayList<>();
        modules.add(new WMDatabaseBridge(reactAppContext));
        modules.add(new WatermelonDBJSIModule(reactAppContext));
        return modules;
    }

    @NonNull
    @Override
    public List<ViewManager> createViewManagers(@NonNull ReactApplicationContext reactAppContext) {
        return Collections.emptyList();
    }
}
