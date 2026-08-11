import { describe, expect, it } from 'vitest';

import type { InitializeOptions, PushctlNotification, SubscriptionState } from '../src/definitions';

describe('public contract', () => {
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
    expect(notification.deliveryId).toBe('delivery-1');
  });
});
