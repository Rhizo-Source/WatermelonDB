package com.nozbe.watermelondb.jsi;

import androidx.annotation.NonNull;
import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;

import java.util.Collections;
import java.util.List;

/**
 * @deprecated The JSI module is now provided by the autolinked WatermelonDBPackage. Kept empty so
 * that apps which still add this package by hand keep compiling without registering it twice.
 */
@Deprecated
public class WatermelonDBJSIPackage implements ReactPackage {

    @NonNull
    @Override
    public List<NativeModule> createNativeModules(@NonNull ReactApplicationContext reactAppContext) {
        return Collections.emptyList();
    }

    @NonNull
    @Override
    public List<ViewManager> createViewManagers(@NonNull ReactApplicationContext reactAppContext) {
        return Collections.emptyList();
    }

}
