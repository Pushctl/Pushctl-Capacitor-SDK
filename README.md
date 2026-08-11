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

iOS requires the Push Notifications capability. For confirmed background `received` and `displayed` events, add the notification-service extension described in the [iOS SDK setup](https://github.com/Flowgistics/Pushctl-iOS-SDK#confirmed-delivery) and pass its App Group during initialization:

```ts
await Pushctl.initialize({
  applicationKey: 'push_live_your_mobile_key',
  appGroupIdentifier: 'group.com.example.app.pushctl',
});
```

Set `apiUrl` only when self-hosting Pushctl.
