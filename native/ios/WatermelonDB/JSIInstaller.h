#pragma once

#import <React/RCTBridge.h>

// RCTCxxBridge was removed together with the legacy architecture. In bridgeless mode, legacy
// modules receive an RCTBridgeProxy which still exposes the JSI runtime through -runtime.
@protocol WMBridgeWithRuntime <NSObject>
- (void *)runtime;
@end

#ifdef __cplusplus
extern "C"
{
#endif

void installWatermelonJSI(RCTBridge *bridge);
void watermelondbProvideSyncJson(int id, NSData *json, NSError **errorPtr);

#ifdef __cplusplus
} // extern "C"
#endif
