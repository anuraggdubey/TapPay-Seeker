/**
 * VisionCamera 4.7.3 can export an empty device snapshot on Android's new
 * architecture before CameraX finishes initializing. Await initialization when
 * the scanner requests a fresh snapshot, and notify existing device listeners.
 * Keep this patch version-checked and reproducible after npm ci/install.
 */
const fs = require('fs');
const path = require('path');
const root = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-vision-camera',
);
const manifest = path.join(root, 'package.json');
if (!fs.existsSync(manifest)) {
  console.warn('[patch-vision-camera] package not installed, skipping');
} else {
  if (JSON.parse(fs.readFileSync(manifest, 'utf8')).version !== '4.7.3') {
    throw new Error(
      'Review the camera discovery patch before changing VisionCamera versions',
    );
  }
  const file = path.join(
    root,
    'android/src/main/java/com/mrousavy/camera/react/CameraDevicesManager.kt',
  );
  const original = fs.readFileSync(file, 'utf8');
  if (!original.includes('fun refreshCameraDevices(promise: Promise)')) {
    let source = original.replace(/\r\n/g, '\n');
    const replace = (from, to) => {
      if (!source.includes(from))
        throw new Error('VisionCamera patch no longer matches: ' + from);
      source = source.replace(from, to);
    };
    replace(
      'import com.facebook.react.bridge.Arguments',
      'import com.facebook.react.bridge.Promise\nimport com.facebook.react.bridge.Arguments',
    );
    replace(
      'import kotlinx.coroutines.launch',
      'import kotlinx.coroutines.launch\nimport kotlinx.coroutines.withTimeout',
    );
    replace(
      '  init {\n    coroutineScope.launch {',
      '  private val initialization = coroutineScope.launch {',
    );
    replace(
      '        Log.i(TAG, "Successfully initialized!")',
      '        Log.i(TAG, "Successfully initialized!")\n        if (reactContext.hasActiveReactInstance()) sendAvailableDevicesChangedEvent()',
    );
    replace(
      '    }\n  }\n\n  // Note: initialize()',
      '  }\n\n  // A Promise gives JS a fresh snapshot even when an early event was missed.\n  @ReactMethod\n  fun refreshCameraDevices(promise: Promise) {\n    coroutineScope.launch {\n      try {\n        withTimeout(10_000) { initialization.join() }\n        promise.resolve(getDevicesJson())\n      } catch (error: Throwable) {\n        promise.reject("camera/discovery-failed", "Could not discover camera devices", error)\n      }\n    }\n  }\n\n  // Note: initialize()',
    );
    fs.writeFileSync(file, source);
    console.log(
      '[patch-vision-camera] fixed asynchronous Android camera discovery',
    );
  }
}
