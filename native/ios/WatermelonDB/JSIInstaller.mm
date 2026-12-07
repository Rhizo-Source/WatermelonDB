#import "JSIInstaller.h"
#import "Database.h"

extern "C" void installWatermelonJSI(RCTBridge *bridge) {
    void *runtimePtr = bridge == nil ? nullptr : [(id<WMBridgeWithRuntime>)bridge runtime];
    if (runtimePtr == nullptr) {
        return;
    }

    jsi::Runtime *runtime = (jsi::Runtime*) runtimePtr;
    assert(runtime != nullptr);
    watermelondb::Database::install(runtime);
}
