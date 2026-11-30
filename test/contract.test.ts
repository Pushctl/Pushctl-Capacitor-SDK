import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import type {
  AndroidNotificationChannelOptions,
  InitializeOptions,
  IosNotificationCategoryOptions,
  NotificationActionEvent,
  PushctlNotification,
  SubscriptionState,
} from '../src/definitions';

describe('public contract', () => {
  it('exposes native projects to Capacitor sync', () => {
    const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
      capacitor?: { android?: { src?: string }; ios?: { src?: string } };
    };

    expect(packageJson.capacitor?.android?.src).toBe('android');
    expect(packageJson.capacitor?.ios?.src).toBe('ios');
  });

  it('keeps initialization minimal', () => {
    const options: InitializeOptions = { applicationKey: 'push_live_mobile_key' };
    expect(Object.keys(options)).toEqual(['applicationKey']);
  });

  it('represents native subscription and notification payloads', () => {
    const state: SubscriptionState = {
      installationId: 'installation-1',
      externalUserId: null,
      permission: 'authorized',
      pushToken: 'token',
      registrationStatus: 'registered',
      registrationError: null,
      isRegistered: true,
    };
    const notification: PushctlNotification = {
      notificationId: 'notification-1',
      deliveryId: 'delivery-1',
      title: 'Hello',
      body: 'World',
      imageUrl: null,
      actionUrl: 'myapp://inbox',
      data: { accountId: '42' },
    };

    expect(state.permission).toBe('authorized');
    expect(state.isRegistered).toBe(true);
    expect(notification.deliveryId).toBe('delivery-1');
  });

  it('routes body taps and text-reply button actions independently', () => {
    const notification: PushctlNotification = {
      notificationId: 'notification-1',
      deliveryId: 'delivery-1',
      title: 'Order ready',
      body: null,
      imageUrl: null,
      actionUrl: 'myapp://orders/42',
      data: { order_id: '42' },
      android: { tag: 'order-42', id: 0, channel_id: 'orders' },
      buttons: [{ id: 'reply', text: 'Reply', behavior: 'background', input: { placeholder: 'Message' } }],
    };
    const action: NotificationActionEvent = {
      notification,
      actionId: 'reply',
      inputText: 'Thanks',
      actionUrl: null,
      opensApp: false,
    };

    expect(notification.actionUrl).toBe('myapp://orders/42');
    expect(action.notification.android?.id).toBe(0);
    expect(action.notification.buttons?.find((button) => button.id === action.actionId)?.behavior).toBe('background');
    expect(action.inputText).toBe('Thanks');
    expect(action.opensApp).toBe(false);
  });

  it('keeps Android channels and iOS categories distinct', () => {
    const channel: AndroidNotificationChannelOptions = { id: 'orders', name: 'Orders', importance: 0, showBadge: false };
    const category: IosNotificationCategoryOptions = {
      identifier: 'ORDER_READY',
      buttons: [{ id: 'reply', text: 'Reply', input: { buttonText: 'Send' } }],
    };
    expect(channel.importance).toBe(0);
    expect(channel.showBadge).toBe(false);
    expect(category.buttons[0]?.input?.buttonText).toBe('Send');
  });
});
