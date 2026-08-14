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

export type RegistrationStatus = 'unregistered' | 'registering' | 'registered' | 'failed';

export interface RegistrationError {
  message: string;
}

export interface SubscriptionState {
  installationId: string;
  externalUserId: string | null;
  permission: PermissionStatus;
  pushToken: string | null;
  registrationStatus: RegistrationStatus;
  registrationError: string | null;
  isRegistered: boolean;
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
  waitForRegistration(): Promise<SubscriptionState>;
  login(options: LoginOptions): Promise<void>;
  logout(): Promise<void>;
  getSubscriptionState(): Promise<SubscriptionState>;
  addListener(
    eventName: 'subscriptionRegistered',
    listenerFunc: (state: SubscriptionState) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'registrationFailed',
    listenerFunc: (error: RegistrationError) => void,
  ): Promise<PluginListenerHandle>;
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
