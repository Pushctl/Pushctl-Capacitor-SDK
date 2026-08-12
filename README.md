# Pushctl for Capacitor

The native Pushctl iOS and Android SDKs behind one small TypeScript API.

Create a **Client** token in Pushctl for the mobile app. Never embed a Full or Server token. Capacitor 7 and 8 are supported.

The private npm package uses the Flowgistics GitHub organization scope. Create a GitHub personal access token (classic) with `read:packages`, then configure npm without committing the token:

```properties
# ~/.npmrc
@flowgistics:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
```

```bash
npm install @flowgistics/pushctl-capacitor
npx cap sync
```

Initialize once when your app starts:

```ts
import { Pushctl } from '@flowgistics/pushctl-capacitor';

await Pushctl.initialize({
  applicationKey: 'push_live_your_mobile_key',
});

await Pushctl.requestPermission();
```

Associate notifications with your authenticated user:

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

## Native setup

Android uses Firebase Cloud Messaging. Add your Firebase `google-services.json` and apply the Google Services Gradle plugin to the app; the Pushctl messaging service is merged automatically.

The native Android SDK is also private. Add the Flowgistics Maven registry to the app's dependency repositories and set `gpr.user` and `gpr.key` in `~/.gradle/gradle.properties`, as described in the [Android SDK installation](https://github.com/Flowgistics/Pushctl-Android-SDK#install).

iOS requires the Push Notifications capability. For confirmed background `received` and `displayed` events, add the notification-service extension described in the [iOS SDK setup](https://github.com/Flowgistics/Pushctl-iOS-SDK#confirmed-delivery) and pass its App Group during initialization:

```ts
await Pushctl.initialize({
  applicationKey: 'push_live_your_mobile_key',
  appGroupIdentifier: 'group.com.example.app.pushctl',
});
```

Set `apiUrl` only when self-hosting Pushctl.

## Releasing

Keep the Capacitor version in `package.json`, `PushctlCapacitor.podspec`, and `android/build.gradle` aligned. The Android, SwiftPM, and CocoaPods dependency constraints may remain on an earlier compatible native SDK release. Push the matching semantic-version tag to verify the plugin, publish it privately to GitHub's npm registry, and create a GitHub release:

```shell
git tag v0.1.2
git push origin v0.1.2
```
