import type { PluginListenerHandle } from '@capacitor/core';

export interface InitializeOptions {
  applicationKey: string;
  apiUrl?: string;
  appGroupIdentifier?: string;
}

export interface LoginOptions {
  externalUserId: string;
}

export type PermissionStatus =
  | 'unknown'
  | 'not_determined'
  | 'authorized'
  | 'provisional'
  | 'ephemeral'
  | 'denied';

export interface PermissionResult {
  granted: boolean;
  status: PermissionStatus;
}

export interface SubscriptionState {
  installationId: string;
  externalUserId: string | null;
  permission: PermissionStatus;
  pushToken: string | null;
}

export interface PushctlNotification {
  notificationId: string;
  deliveryId: string;
  title: string | null;
  body: string | null;
  imageUrl: string | null;
  actionUrl: string | null;
  data: Record<string, string>;
}

export interface PushctlPlugin {
  initialize(options: InitializeOptions): Promise<void>;
  requestPermission(): Promise<PermissionResult>;
  login(options: LoginOptions): Promise<void>;
  logout(): Promise<void>;
  getSubscriptionState(): Promise<SubscriptionState>;
  addListener(
    eventName: 'notificationOpened',
    listenerFunc: (notification: PushctlNotification) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'notificationWillDisplay',
    listenerFunc: (notification: PushctlNotification) => void,
  ): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
}
