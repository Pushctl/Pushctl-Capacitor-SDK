# Pushctl for Capacitor

The native Pushctl iOS and Android SDKs behind one small TypeScript API.

Create a **Client** token in Pushctl for the mobile app. Never embed a Full or Server token. Capacitor 7 and 8 are supported.

```bash
npm install @pushctl/capacitor
npx cap sync
```

On iOS the plugin is distributed through Swift Package Manager only. CocoaPods trunk became read-only on 2 December 2026, so the plugin no longer ships a podspec. Capacitor 8 projects use SPM by default. Create a Capacitor 7 iOS project with `npx cap add ios --packagemanager SPM`, or move an existing CocoaPods project to SPM first. [Capacitor Swift Package Manager](https://capacitorjs.com/docs/ios/spm)

Initialize once when your app starts:

```ts
import { Capacitor } from '@capacitor/core';
import { Pushctl } from '@pushctl/capacitor';

if (Capacitor.getPlatform() === 'android') {
  await Pushctl.initialize({ applicationKey: 'push_live_your_mobile_key' });
}

await Pushctl.requestPermission();
```

Pushctl never blocks app startup. Registration, login and delivery events run in the background, and the SDK keeps working when the Pushctl API is unavailable. A confirmed installation stays registered and is retried with backoff. Delivery events are queued and sent once the API is reachable again. Don't `await waitForRegistration()` during startup, and never let a Pushctl error stop your app.

Associate notifications with your authenticated user. `login()` and `logout()` resolve after the Pushctl API accepts the change. They reject when the API could not confirm it. Pushctl then keeps the user locally and applies it at the next successful registration, unless the API refused it, so treat the rejection as non-fatal:

```ts
Pushctl.login({ externalUserId: user.id }).catch((error) => console.warn('Pushctl login not confirmed yet', error));
Pushctl.logout().catch((error) => console.warn('Pushctl logout not confirmed yet', error));
```

Handle notification opens and button actions separately. The bridges retain taps that arrive before the JavaScript listener is registered.

```ts
await Pushctl.addListener('notificationOpened', (notification) => {
  if (notification.actionUrl) router.push(notification.actionUrl);
});

await Pushctl.addListener('notificationAction', ({ notification, actionId, inputText, actionUrl }) => {
  if (actionId === 'view_order' && actionUrl) router.push(actionUrl);
  if (actionId === 'reply') saveOrderReply(notification.data.order_id, inputText);
});

await Pushctl.addListener('notificationBackgroundReceived', (notification) => {
  refreshOrder(notification.data.order_id);
});
```

The native SDKs automatically send `received`, `displayed`, `opened`, `dismissed`, and `actioned` events when observable. Button analytics contain the action ID. Inline input text stays with the application. The event includes `opensApp` when the native SDK can determine the configured behavior. Notification callbacks expose Android presentation options in `notification.android` and Apple content and attachments in `notification.ios`. The `data` object remains string-valued. Use `customData` for JSON values and custom keys that share a name with a notification display field. On older Android sends, `customData` contains the available FCM strings.

Android button callbacks expose the button's `android` options and inline reply settings under `input`. The selected reply choice or edited text arrives as `inputText` in the same `notificationAction` event.

Import notification enums from `@pushctl/capacitor` to inspect received options. For example, compare `notification.buttons?.[0]?.behavior` with `NotificationButtonBehavior.Background` or `notification.ios?.interruptionLevel` with `IosInterruptionLevel.TimeSensitive`.

### iOS notification settings

Use the iOS settings-link permission option and route the `notificationSettingsOpened` event to your settings screen.

```ts
if (Capacitor.getPlatform() === 'ios') {
  await Pushctl.addListener('notificationSettingsOpened', ({ notification }) => {
    openNotificationSettings(notification);
  });
  await Pushctl.requestPermission({ providesAppNotificationSettings: true });
}
```

The event includes the tracked notification for an inline settings request when available. It contains `{ notification: null }` when opened from iOS Settings or an untracked alert. The bridge retains requests until the listener registers. If your app also uses a native `Pushctl.shared.notificationSettingsOpened` handler, set it in the app delegate before the Capacitor bridge loads.

### Android channels and iOS categories

```ts
import { Capacitor } from '@capacitor/core';

if (Capacitor.getPlatform() === 'android') {
  await Pushctl.createNotificationChannel({ id: 'orders', name: 'Orders', importance: 3 });
}

if (Capacitor.getPlatform() === 'ios') {
  await Pushctl.registerNotificationCategory({
    identifier: 'ORDER_READY',
    buttons: [{ id: 'reply', text: 'Reply', input: { placeholder: 'Your reply', buttonText: 'Send' } }],
  });
}
```

Use `createNotificationChannelGroup`, `subscribeToTopic`, and `unsubscribeFromTopic` on Android. Channel groups can have a `description` on API 28 and later. `createNotificationChannel` supports independent `soundEnabled`, `vibrationEnabled`, and `lightsEnabled` options. Set `soundAudioAttributes` for custom playback attributes, or `soundEnabled: false` to keep vibration while disabling sound. `vibrationEffect` supports API 35 and later, with `vibrationPattern` available as an older-device fallback. Set `conversation` with the parent channel and shortcut IDs on API 30 and later. `bypassDnd` needs policy access, `allowBubbles` applies on Android 10, and `blockable` applies from API 33 when app-level permission is fixed. Android keeps the user's channel choices. [Android channel options](https://developer.android.com/reference/android/app/NotificationChannel)

On iOS, `registerNotificationCategory` supports `hiddenPreviewsShowTitle`, `hiddenPreviewsShowSubtitle`, `hiddenPreviewsBodyPlaceholder`, `categorySummaryFormat`, and `intentIdentifiers`. Set the registered ID in the notification's `aps.category`. `requestPermission({ criticalAlert: true })` needs the Apple entitlement and user approval. [Apple category options](https://developer.apple.com/documentation/usernotifications/unnotificationcategoryoptions)

On iOS the app icon badge is reset to 0 whenever the app becomes active. To keep it, set `PushctlDisableBadgeClearing` to `YES` in the app's `Info.plist`. Call `Pushctl.clearAllNotifications()`, for example at startup, to remove delivered Pushctl notifications from Notification Center or the Android notification drawer. Notifications posted by the app itself or by other plugins stay, and so do Android live updates that are still in progress.

JavaScript background listeners are available while the WebView bridge is running. Use a native handler for a background operation that must run with the app closed. On Android, register action and background listeners in `Application.onCreate`. On iOS, configure Pushctl early in your app target, set its native `notificationActionHandler` or `backgroundNotificationHandler`, enable the Remote notifications background mode, and forward background pushes from the app delegate to `Pushctl.shared.handleRemoteNotification(userInfo)`. See the [Android SDK](https://github.com/Pushctl/Pushctl-Android-SDK#action-buttons-and-background-messages) and [iOS SDK](https://github.com/Pushctl/Pushctl-iOS-SDK) for native setup.

`waitForRegistration()` resolves only after the native push identifier has been confirmed by the Pushctl API. Use it only for work that needs a confirmed installation, such as disabling another notification provider. It rejects when the API is unreachable for an installation that was never confirmed, or after its timeout. Registration keeps retrying in the background. The same state is available from `getSubscriptionState()` and through events:

```ts
await Pushctl.addListener('subscriptionRegistered', (state) => {
  console.log('Pushctl ready', state.installationId);
});

await Pushctl.addListener('registrationFailed', ({ message }) => {
  console.error('Pushctl registration failed', message);
});
```

## Native setup

Android uses Firebase Cloud Messaging. Add your Firebase `google-services.json` and apply the Google Services Gradle plugin to the app; the Pushctl messaging service is merged automatically.

The native Android SDK is resolved automatically from Maven Central. The app only needs its normal `google()` and `mavenCentral()` repositories. See the [Android SDK installation](https://github.com/Pushctl/Pushctl-Android-SDK#install) for Firebase setup.

For Android 16 native progress templates or Android 17 metrics, semantic colors, and action appearance hints, install the optional native styles adapter in the host Android app. Register it with `Pushctl.setNotificationCustomizer` from `Application.onCreate`. The same JavaScript `notificationAction` listener receives button taps. [Android native styles adapter](https://github.com/Pushctl/Pushctl-Android-SDK/tree/master/examples/android-17-notifications)

In a JavaScript notification callback, use `notification.android?.style?.type` to read the typed `metric` or `progress` options. The body fragments are available as `notification.android?.semantic_text`. These fields describe the received payload, even on devices that render the fallback.

Set the iOS app's deployment target to 15.0 or later before running `npx cap sync ios`. A new Capacitor 7 project may start at iOS 14. Capacitor 8 requires Xcode 26 or later. [Capacitor 8 iOS requirements](https://capacitorjs.com/docs/updating/8-0#upgrade-xcode)

iOS requires the Push Notifications capability. Set `ios.handleApplicationNotifications` to `false` in `capacitor.config.ts` and run `npx cap sync ios`. Initialize Pushctl from the app delegate before the launch method returns. iOS can then deliver a notification response before the WebView is ready. [Capacitor configuration](https://capacitorjs.com/docs/config) · [Apple notification delegate requirements](https://developer.apple.com/documentation/usernotifications/unusernotificationcenterdelegate)

```swift
import Pushctl

func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
) -> Bool {
    Pushctl.initialize(applicationKey: "push_live_your_mobile_key")
    return true
}

func application(
    _ application: UIApplication,
    didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
) {
    Pushctl.shared.setDeviceToken(deviceToken)
}

func application(
    _ application: UIApplication,
    didFailToRegisterForRemoteNotificationsWithError error: Error
) {
    Pushctl.shared.reportRemoteNotificationRegistrationFailure(error)
}
```

Add the initialization call to your existing launch method. The two registration callbacks let `waitForRegistration()` report the registration result to JavaScript. The plugin delivers retained notification responses once your listeners are ready.

For delivery events, per-notification buttons, and rich attachments, add the notification-service extension described in the [iOS SDK setup](https://github.com/Pushctl/Pushctl-iOS-SDK) and pass its App Group to the native initialization call.

```swift
Pushctl.initialize(
    applicationKey: "push_live_your_mobile_key",
    appGroupIdentifier: "group.com.example.app.pushctl"
)
```

Set the Android `apiUrl` option or the iOS `apiURL` argument when self-hosting Pushctl.

### Optional Firebase on iOS

Use the APNs setup above for ordinary iOS delivery. To also receive FCM sends on iOS, link `FirebaseMessaging` in the host app and add its `GoogleService-Info.plist`. Upload your APNs key to the Firebase app for the same bundle ID, and configure that Firebase project's credentials for the iOS platform in Pushctl. Firebase setup happens in the native app so registration and identifier rotation work before the WebView starts. [Firebase Apple setup](https://firebase.google.com/docs/cloud-messaging/ios/get-started)

The example uses Firebase Messaging 12.19 or later. Set `FirebaseAppDelegateProxyEnabled` to the Boolean `NO` in the app's `Info.plist` for the manual token forwarding below. Set `FirebaseMessagingInstallationIdEnabled` to the Boolean `YES` to register a Firebase Installation ID (FID). Omit that key or set it to `NO` to use a legacy FCM registration token.

Merge these changes into your app delegate and keep forwarding APNs registration failures to Pushctl.

```swift
import FirebaseCore
import FirebaseMessaging
import Pushctl
import UIKit

// Inside your existing AppDelegate.
func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
) -> Bool {
    if FirebaseApp.app() == nil { FirebaseApp.configure() }
    Pushctl.initialize(applicationKey: "push_live_your_mobile_key")
    Messaging.messaging().delegate = self
    return true
}

func application(
    _ application: UIApplication,
    didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
) {
    Pushctl.shared.setDeviceToken(deviceToken)
    let messaging = Messaging.messaging()
    messaging.apnsToken = deviceToken
    if messaging.isInstallationIdEnabled {
        messaging.register { error in
            if let error { NSLog("Firebase registration failed: %@", error.localizedDescription) }
        }
    }
}

// Outside the AppDelegate class.
extension AppDelegate: MessagingDelegate {
    nonisolated func messaging(_ messaging: Messaging, didReceiveRegistration installationID: String?) {
        guard let installationID else { return }
        Task { @MainActor in
            do { try await Pushctl.shared.registerFCMInstallationId(installationID) }
            catch { NSLog("Pushctl FCM registration failed: %@", error.localizedDescription) }
        }
    }

    nonisolated func messaging(_ messaging: Messaging, didReceiveRegistrationToken token: String?) {
        guard let token else { return }
        Task { @MainActor in
            do { try await Pushctl.shared.registerFCMToken(token) }
            catch { NSLog("Pushctl FCM registration failed: %@", error.localizedDescription) }
        }
    }
}
```

For FID mode, forward the identifier from Firebase Messaging's registration callback so Firebase has associated it with the app for messaging. Keep the Pushctl notification delegate and use the same JavaScript notification listeners. `waitForRegistration()` reports the primary APNs registration. Handle Firebase and secondary Pushctl registration errors in the native app.

If you use Firebase Analytics, configure `Pushctl.shared.remoteNotificationObserver` to call `Messaging.messaging().appDidReceiveMessage(userInfo)` for Firebase messages. This forwards the raw payload while Pushctl handles notification presentation, taps, and actions. [Firebase receive behavior](https://firebase.google.com/docs/cloud-messaging/ios/receive-messages)

To detach the Firebase identifier from Pushctl, stop forwarding Firebase registration updates and call `try await Pushctl.shared.unregisterFCM()`. Your app can still receive notifications through its primary APNs registration. [Firebase Messaging Swift API](https://firebase.google.com/docs/reference/swift/firebasemessaging/api/reference/Classes/Messaging)

## Releasing

Keep the Capacitor version in `package.json` and `android/build.gradle` aligned. Publish the required Android Maven Central and iOS SwiftPM versions first, so user projects can resolve the native packages referenced by this release. The matching Capacitor tag verifies the plugin, publishes it to npm and GitHub Packages, and creates a GitHub release:

```shell
git tag v0.5.1
git push origin v0.5.1
```
