package com.nozbe.watermelondb;

import android.content.Context;
import android.os.Trace;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReadableArray;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;
import com.nozbe.watermelondb.utils.MigrationSet;
import com.nozbe.watermelondb.utils.Schema;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.logging.Logger;
import java.security.SecureRandom;

// TurboModule: the interface (NativeWMDatabaseBridgeSpec) is generated from
// src/specs/NativeWMDatabaseBridge.js. Codegen passes JS numbers as doubles; tags, versions and
// sync ids are small integers.
public class WMDatabaseBridge extends NativeWMDatabaseBridgeSpec {
    ReactApplicationContext reactContext;

    public WMDatabaseBridge(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }



    private final Map<Integer, Connection> connections = new HashMap<>();

    @Override
    public void initialize(final double tagValue, final String databaseName, final double schemaVersionValue, final boolean unsafeNativeReuse, final Promise promise) {
        final int tag = (int) tagValue;
        final int schemaVersion = (int) schemaVersionValue;
        if (connections.containsKey(tag)) {
            throw new IllegalStateException("A driver with tag " + tag + " already set up");
        }
        final WritableMap promiseMap = Arguments.createMap();
        try {
            connections.put(tag, new Connection.Connected(new WMDatabaseDriver((Context) reactContext, databaseName, schemaVersion, unsafeNativeReuse)));
            promiseMap.putString("code", "ok");
            promise.resolve(promiseMap);
        } catch (SchemaNeededError e) {
            connections.put(tag, new Connection.Waiting(new ArrayList<>()));
            promiseMap.putString("code", "schema_needed");
            promise.resolve(promiseMap);
        } catch (MigrationNeededError e) {
            connections.put(tag, new Connection.Waiting(new ArrayList<>()));
            promiseMap.putString("code", "migrations_needed");
            promiseMap.putInt("databaseVersion", e.databaseVersion);
            promise.resolve(promiseMap);
        } catch (Exception e) {
            promise.reject(e);
        }
    }

    @Override
    public void setUpWithSchema(final double tag, final String databaseName, final String schema, final double schemaVersion, final boolean unsafeNativeReuse, final Promise promise) {
        connectDriver((int) tag, new WMDatabaseDriver(reactContext, databaseName, new Schema((int) schemaVersion, schema), unsafeNativeReuse), promise);
    }

    @Override
    public void setUpWithMigrations(final double tag, final String databaseName, final String migrations, final double fromVersion, final double toVersion, final boolean unsafeNativeReuse, final Promise promise) {
        try {
            connectDriver((int) tag, new WMDatabaseDriver(reactContext, databaseName, new MigrationSet((int) fromVersion, (int) toVersion, migrations), unsafeNativeReuse), promise);
        } catch (Exception e) {
            disconnectDriver((int) tag);
            promise.reject(e);
        }
    }

    @Override
    public void find(double tag, String table, String id, Promise promise) {
        withDriver((int) tag, promise, (driver) -> driver.find(table, id), "find " + id);
    }

    @Override
    public void query(double tag, String table, String query, ReadableArray args, Promise promise) {
        withDriver((int) tag, promise, (driver) -> driver.cachedQuery(table, query, args.toArrayList().toArray()), "query");
    }

    @Override
    public void queryIds(double tag, String query, ReadableArray args, Promise promise) {
        withDriver((int) tag, promise, (driver) -> driver.queryIds(query, args.toArrayList().toArray()), "queryIds");
    }

    @Override
    public void unsafeQueryRaw(double tag, String query, ReadableArray args, Promise promise) {
        withDriver((int) tag, promise, (driver) -> driver.unsafeQueryRaw(query, args.toArrayList().toArray()), "unsafeQueryRaw");
    }

    @Override
    public void count(double tag, String query, ReadableArray args, Promise promise) {
        withDriver((int) tag, promise, (driver) -> driver.count(query, args.toArrayList().toArray()), "count");
    }

    @Override
    public void batch(double tag, ReadableArray operations, Promise promise) {
        withDriver((int) tag, promise, (driver) -> {
            driver.batch(operations);
            return true;
        }, "batch");
    }

    @Override
    public void unsafeResetDatabase(double tag, String schema, double schemaVersion, Promise promise) {
        withDriver((int) tag, promise, (driver) -> {
            driver.unsafeResetDatabase(new Schema((int) schemaVersion, schema));
            return null;
        }, "unsafeResetDatabase");
    }

    @Override
    public void getLocal(double tag, String key, Promise promise) {
        withDriver((int) tag, promise, (driver) -> driver.getLocal(key), "getLocal");
    }

    @Override
    public WritableArray unsafeGetLocalSynchronously(double tag, String key) {
        try {
            Connection connection = connections.get((int) tag);
            if (connection == null) {
                throw new Exception("No driver with tag " + tag + " available");
            }
            if (connection instanceof Connection.Connected) {
                String value = ((Connection.Connected) connection).driver.getLocal(key);
                WritableArray result = Arguments.createArray();
                result.pushString("result");
                result.pushString(value);
                return result;
            } else if (connection instanceof Connection.Waiting) {
                throw new Exception("Waiting connection unexpected for unsafeGetLocalSynchronously");
            }
        } catch (Exception e) {
            WritableArray result = Arguments.createArray();
            result.pushString("error");
            result.pushString(e.getMessage());
            return result;
        }
        return null;
    }

    private List<Runnable> getQueue(int connectionTag) {
        List<Runnable> queue;
        if (connections.containsKey(connectionTag)) {
            Connection connection = connections.get(connectionTag);
            if (connection != null) {
                queue = connection.getQueue();
            } else {
                queue = new ArrayList<>();
            }
        } else {
            queue = new ArrayList<>();
        }
        return queue;
    }

    interface ParamFunction {
        Object applyParamFunction(WMDatabaseDriver arg);
    }

    private void withDriver(final int tag, final Promise promise, final ParamFunction function, String functionName) {
        try {
            Trace.beginSection("WMDatabaseBridge." + functionName);
            Connection connection = connections.get(tag);
            if (connection == null) {
                promise.reject(new Exception("No driver with tag " + tag + " available"));
            } else if (connection instanceof Connection.Connected) {
                Object result = function.applyParamFunction(((Connection.Connected) connection).driver);
                promise.resolve(result == Void.TYPE ? true : result);
            } else if (connection instanceof Connection.Waiting) {
                // try again when driver is ready
                connection.getQueue().add(() -> withDriver(tag, promise, function, functionName));
                connections.put(tag, new Connection.Waiting(connection.getQueue()));
            }
        } catch (Exception e) {
            promise.reject(functionName, e);
        } finally {
            Trace.endSection();
        }
    }


    private void connectDriver(int connectionTag, WMDatabaseDriver driver, Promise promise) {
        List<Runnable> queue = getQueue(connectionTag);
        connections.put(connectionTag, new Connection.Connected(driver));

        for (Runnable operation : queue) {
            operation.run();
        }
        promise.resolve(true);
    }

    private void disconnectDriver(int connectionTag) {
        List<Runnable> queue = getQueue(connectionTag);

        connections.remove(connectionTag);

        for (Runnable operation : queue) {
            operation.run();
        }
    }

    @Override
    public void provideSyncJson(double id, String json, Promise promise) {
        // Note: WatermelonJSI is optional on Android, but we don't want users to have to set up
        // yet another NativeModule, so we're using Reflection to access it from here
        try {
            Class<?> clazz = Class.forName("com.nozbe.watermelondb.jsi.WatermelonJSI");
            Method method = clazz.getDeclaredMethod("provideSyncJson", int.class, byte[].class);
            method.invoke(null, (int) id, json.getBytes());
            promise.resolve(true);
        } catch (Exception e) {
            promise.reject(e);
        }
    }

    @Override
    public WritableArray getRandomBytes(double count) {
        if (count != 256) {
            throw new IllegalStateException("Expected getRandomBytes to be called with 256");
        }

        byte[] randomBytes = new byte[256];
        SecureRandom random = new SecureRandom();
        random.nextBytes(randomBytes);

        WritableArray result = Arguments.createArray();
        for (byte value : randomBytes) {
            result.pushInt(Byte.toUnsignedInt(value));
        }
        return result;
    }

    @Override
    public void invalidate() {
        // NOTE: See Database::install() for explanation
        super.invalidate();
        reactContext.runOnJSQueueThread(() -> {
            try {
                Class<?> clazz = Class.forName("com.nozbe.watermelondb.jsi.WatermelonJSI");
                Method method = clazz.getDeclaredMethod("onCatalystInstanceDestroy");
                method.invoke(null);
            } catch (Exception e) {
                if (WMDatabaseDriver.isDebuggable(reactContext)) {
                    Logger logger = Logger.getLogger("DB_Bridge");
                    logger.info("Could not find JSI onCatalystInstanceDestroy");
                }
            }
        });
    }
}
