
#include <jni.h>

#include "DatabasePlatformAndroid.h"

extern "C" JNIEXPORT void JNICALL Java_com_nozbe_watermelondb_jsi_JSIInstaller_provideSyncJson(JNIEnv *env, jclass clazz, jint id, jbyteArray array) {
    watermelondb::platform::provideJson(id, array);
}

extern "C" JNIEXPORT void JNICALL Java_com_nozbe_watermelondb_jsi_JSIInstaller_destroy(JNIEnv *env, jclass clazz) {
    watermelondb::platform::destroy();
}
