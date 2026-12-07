#include <fbjni/fbjni.h>
#include <jsi/jsi.h>
#include <ReactCommon/BindingsInstallerHolder.h>

#include "Database.h"
#include "DatabasePlatformAndroid.h"

using namespace facebook;

namespace watermelondb {

// Native side of com.nozbe.watermelondb.jsi.WatermelonDBJSIModule (TurboModuleWithJSIBindings)
struct JSIModule : jni::JavaClass<JSIModule> {
    static constexpr auto kJavaDescriptor = "Lcom/nozbe/watermelondb/jsi/WatermelonDBJSIModule;";

    static jni::local_ref<react::BindingsInstallerHolder::javaobject> getBindingsInstaller(
        jni::alias_ref<JSIModule>) {
        return react::BindingsInstallerHolder::newObjectCxxArgs(
            [](jsi::Runtime &runtime, const std::shared_ptr<react::CallInvoker> &) {
                // Called by React Native on the JS thread of each new runtime
                platform::configureJNI(jni::Environment::current());
                Database::install(&runtime);
            });
    }

    static void registerNatives() {
        javaClassStatic()->registerNatives({
            makeNativeMethod("getBindingsInstaller", JSIModule::getBindingsInstaller),
        });
    }
};

} // namespace watermelondb

JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM *vm, void *) {
    return jni::initialize(vm, [] { watermelondb::JSIModule::registerNatives(); });
}
