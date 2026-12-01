import { readFileSync } from 'node:fs';

import { describe, expect, expectTypeOf, it } from 'vitest';

import {
  AndroidActionEmphasisHint,
  AndroidActionStyleHint,
  AndroidMetricValueType,
  AndroidNotificationStyleType,
  AndroidSemanticAction,
  AndroidSemanticStyle,
  EditChoicesBeforeSending,
  NotificationButtonBehavior,
} from '../src/definitions';

import type {
  AndroidNotificationChannelOptions,
  AndroidNotificationDetails,
  InitializeOptions,
  IosNotificationCategoryOptions,
  IosRequestPermissionOptions,
  NotificationActionEvent,
  NotificationSettingsEvent,
  PushctlNotification,
  PushctlPlugin,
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
      customData: { accountId: 42, flags: [false, null], title: 'Custom data' },
    };

    expect(state.permission).toBe('authorized');
    expect(state.isRegistered).toBe(true);
    expect(notification.deliveryId).toBe('delivery-1');
    expect(notification.data.accountId).toBe('42');
    expect(notification.customData?.accountId).toBe(42);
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
      buttons: [{
        id: 'reply',
        text: 'Reply',
        behavior: NotificationButtonBehavior.Background,
        input: { choices: ['Thanks'], allowFreeFormInput: false, editChoicesBeforeSending: EditChoicesBeforeSending.Disabled },
        android: { semanticAction: AndroidSemanticAction.Play, allowGeneratedReplies: false, contextual: true, emphasisHint: AndroidActionEmphasisHint.Primary, styleHint: AndroidActionStyleHint.IconOnly },
      }],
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
    expect(action.notification.buttons?.[0]?.input?.choices).toEqual(['Thanks']);
    expect(action.notification.buttons?.[0]?.android?.allowGeneratedReplies).toBe(false);
    expect(action.notification.buttons?.[0]?.android?.styleHint).toBe('icon_only');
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

  it('accepts independent Android channel sound, vibration, lights, and conversation options', () => {
    const channel: AndroidNotificationChannelOptions = {
      id: 'updates-19',
      name: 'Updates',
      groupId: 'accounts',
      soundEnabled: false,
      vibrationEnabled: true,
      vibrationPattern: [0, 100],
      vibrationEffect: { timings: [0, 100], amplitudes: [0, 128] },
      lightsEnabled: true,
      conversation: { parentChannelId: 'updates', conversationId: 'shortcut-19' },
    };

    expect(channel.soundEnabled).toBe(false);
    expect(channel.vibrationEffect?.amplitudes).toEqual([0, 128]);
    expect(channel.conversation?.conversationId).toBe('shortcut-19');
  });

  it('represents hidden-preview behavior for iOS categories', () => {
    const category = {
      identifier: 'STATUS_UPDATE',
      buttons: [],
      hiddenPreviewsShowTitle: true,
      hiddenPreviewsShowSubtitle: false,
      hiddenPreviewsBodyPlaceholder: 'New update',
      categorySummaryFormat: '%u updates',
      intentIdentifiers: ['INSendMessageIntent'],
    } satisfies IosNotificationCategoryOptions;
    expect(category.hiddenPreviewsShowTitle).toBe(true);
    expect(category.hiddenPreviewsBodyPlaceholder).toBe('New update');
    expectTypeOf<typeof category>().toExtend<Parameters<PushctlPlugin['registerNotificationCategory']>[0]>();
  });

  it('represents opt-in iOS settings opens with or without a tracked notification', () => {
    const options: IosRequestPermissionOptions = { providesAppNotificationSettings: true };
    const systemSettings: NotificationSettingsEvent = { notification: null };

    expect(options.providesAppNotificationSettings).toBe(true);
    expect(systemSettings).toEqual({ notification: null });
    expectTypeOf<NotificationSettingsEvent['notification']>().toEqualTypeOf<PushctlNotification | null>();
    expectTypeOf<PushctlPlugin['addListener']>().toExtend<(
      name: 'notificationSettingsOpened',
      listener: (event: NotificationSettingsEvent) => void,
    ) => Promise<unknown>>();
  });

  it('represents Android metrics, semantic text, and segmented progress', () => {
    const metric = {
      semantic_text: [{ text: 'On time', semantic_style: AndroidSemanticStyle.Safe }, { text: ' · 2.5 km' }],
      style: {
        type: AndroidNotificationStyleType.Metric,
        metrics: [{ label: 'Distance', value_type: AndroidMetricValueType.Decimal, value: 2.5, unit: 'km', max_fraction_digits: 1 }],
        critical_metric: -1,
      },
    } satisfies AndroidNotificationDetails;
    const progress = {
      progress: { max: 100, current: 75, indeterminate: false },
      style: {
        type: AndroidNotificationStyleType.Progress,
        segments: [{ length: 100, semantic_style: AndroidSemanticStyle.Safe }],
        points: [{ id: 0, position: 60, color: '#1565C0', semantic_style: AndroidSemanticStyle.Caution }],
        styled_by_progress: false,
        tracker_icon: 'progress_tracker',
      },
    } satisfies AndroidNotificationDetails;
    const indeterminate = { progress: { indeterminate: true } } satisfies AndroidNotificationDetails;

    expect(metric.style.metrics[0]?.value).toBe(2.5);
    expect(metric.style.critical_metric).toBe(-1);
    expect(metric.semantic_text[0]?.semantic_style).toBe('safe');
    expect(progress.style.points[0]?.id).toBe(0);
    expect(progress.style.styled_by_progress).toBe(false);
    expect(indeterminate.progress.indeterminate).toBe(true);
  });
});
