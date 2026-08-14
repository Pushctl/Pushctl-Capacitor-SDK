# Pushctl for Capacitor

The native Pushctl iOS and Android SDKs behind one small TypeScript API.

Create a **Client** token in Pushctl for the mobile app. Never embed a Full or Server token. Capacitor 7 and 8 are supported.

```bash
npm install @pushctl/capacitor
npx cap sync
```

Initialize once when your app starts:

```ts
import { Pushctl } from '@pushctl/capacitor';

await Pushctl.initialize({
  applicationKey: 'push_live_your_mobile_key',
});

await Pushctl.requestPermission();
const subscription = await Pushctl.waitForRegistration();

if (!subscription.isRegistered) {
  throw new Error('Pushctl is not ready');
}
```

Associate notifications with your authenticated user. `login()` and `logout()` now resolve only after the Pushctl API accepts the change, and reject on registration or API errors:

```ts
await Pushctl.login({ externalUserId: user.id });
await Pushctl.logout();
```

Handle notification opens:

```ts
await Pushctl.addListener('notificationOpened', (notification) => {
  if (notification.actionUrl) router.push(notification.actionUrl);
});
```

`received`, `displayed`, `opened`, and `dismissed` lifecycle events are handled by the native SDKs and sent automatically.

`waitForRegistration()` resolves only after the native push identifier has been confirmed by the Pushctl API. Use it before disabling another notification provider. The same state is available from `getSubscriptionState()` and through events:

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

iOS requires the Push Notifications capability. Capacitor does not automatically forward APNs registration callbacks, so add both methods below to the host application's `AppDelegate.swift`. These notifications are also compatible with Capacitor's Push Notifications plugin and can coexist with another provider during migration:

```swift
func application(
    _ application: UIApplication,
    didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
) {
    NotificationCenter.default.post(
        name: .capacitorDidRegisterForRemoteNotifications,
        object: deviceToken
    )
}

func application(
    _ application: UIApplication,
    didFailToRegisterForRemoteNotificationsWithError error: Error
) {
    NotificationCenter.default.post(
        name: .capacitorDidFailToRegisterForRemoteNotifications,
        object: error
    )
}
```

Without these callbacks, `waitForRegistration()` rejects after 15 seconds with an actionable error instead of silently reporting readiness.

For confirmed background `received` and `displayed` events, add the notification-service extension described in the [iOS SDK setup](https://github.com/Pushctl/Pushctl-iOS-SDK#confirmed-delivery) and pass its App Group during initialization:

```ts
await Pushctl.initialize({
  applicationKey: 'push_live_your_mobile_key',
  appGroupIdentifier: 'group.com.example.app.pushctl',
});
```

Set `apiUrl` only when self-hosting Pushctl.

## Releasing

Keep the Capacitor version in `package.json`, `PushctlCapacitor.podspec`, and `android/build.gradle` aligned. The Android, SwiftPM, and CocoaPods dependency constraints may remain on an earlier compatible native SDK release. Push the matching semantic-version tag to verify the plugin, publish it to npm and GitHub Packages, and create a GitHub release:

```shell
git tag v0.3.0
git push origin v0.3.0
```
