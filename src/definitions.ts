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

export interface IosRequestPermissionOptions {
  alert?: boolean;
  badge?: boolean;
  sound?: boolean;
  carPlay?: boolean;
  criticalAlert?: boolean;
  provisional?: boolean;
  /** Shows the link to your app's notification settings. Listen for notificationSettingsOpened. */
  providesAppNotificationSettings?: boolean;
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

export type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;

export interface JsonObject {
  [key: string]: JsonValue;
}

export interface NotificationButtonInput {
  placeholder?: string | null;
  buttonText?: string | null;
  /** Android reply choices. */
  choices?: string[];
  /** Android only. */
  allowFreeFormInput?: boolean;
  /** Android only. */
  editChoicesBeforeSending?: 'auto' | 'disabled' | 'enabled';
}

export interface AndroidNotificationButtonOptions {
  semanticAction?:
    | 'none'
    | 'reply'
    | 'mark_as_read'
    | 'mark_as_unread'
    | 'delete'
    | 'archive'
    | 'mute'
    | 'unmute'
    | 'thumbs_up'
    | 'thumbs_down'
    | 'call'
    | 'play'
    | 'pause'
    | 'stop';
  allowGeneratedReplies?: boolean;
  contextual?: boolean;
  emphasisHint?: 'auto' | 'primary' | 'secondary';
  styleHint?: 'auto' | 'text_only' | 'icon_and_text' | 'icon_only';
}

export interface NotificationButton {
  id: string;
  text: string;
  icon?: string | null;
  url?: string | null;
  behavior?: 'open' | 'background';
  input?: NotificationButtonInput | null;
  destructive?: boolean;
  authenticationRequired?: boolean;
  android?: AndroidNotificationButtonOptions;
}

export type AndroidSemanticStyle = 'unspecified' | 'info' | 'safe' | 'caution' | 'danger';

export type AndroidSemanticTextSegment = {
  text: string;
  semantic_style?: AndroidSemanticStyle;
};

type AndroidTimeDifferenceFormat = 'adaptive' | 'chronometer';

export type AndroidNotificationMetric = {
  label: string;
  semantic_style?: AndroidSemanticStyle;
} & (
  | { value_type: 'integer'; value: number; unit?: string }
  | { value_type: 'decimal'; value: number; unit?: string; min_fraction_digits?: number; max_fraction_digits?: number }
  | { value_type: 'text'; value: string; unit?: string }
  | { value_type: 'date'; value: string; format?: 'automatic' | 'long_date' | 'short_date' }
  | { value_type: 'time'; value: string }
  | { value_type: 'timer' | 'stopwatch'; value: string; format?: AndroidTimeDifferenceFormat }
  | { value_type: 'paused_timer' | 'paused_stopwatch'; value: number; format?: AndroidTimeDifferenceFormat }
);

type AndroidProgressMarker = {
  id?: number;
  color?: string;
  semantic_style?: AndroidSemanticStyle;
};

export type AndroidProgressPoint = AndroidProgressMarker & { position: number };
export type AndroidProgressSegment = AndroidProgressMarker & { length: number };

export type AndroidNotificationStyle = JsonObject & (
  | { type: 'big_text' | 'big_picture' | 'inbox' | 'messaging' | 'call' }
  | {
    type: 'progress';
    points?: AndroidProgressPoint[];
    segments?: AndroidProgressSegment[];
    styled_by_progress?: boolean;
    tracker_icon?: string;
    start_icon?: string;
    end_icon?: string;
  }
  | {
    type: 'metric';
    metrics: AndroidNotificationMetric[];
    critical_metric?: -1 | 0 | 1 | 2;
  }
);

export interface AndroidNotificationDetails {
  [key: string]: JsonValue | undefined;
  id?: number;
  tag?: string;
  channel_id?: string;
  subtitle?: string;
  icon?: string;
  large_icon?: string;
  color?: string;
  image?: string;
  sound?: string;
  notification_count?: number;
  group?: string;
  group_summary?: boolean;
  visibility?: 'VISIBILITY_UNSPECIFIED' | 'PRIVATE' | 'PUBLIC' | 'SECRET';
  semantic_text?: AndroidSemanticTextSegment[];
  progress?: { max?: number; current?: number; indeterminate?: boolean };
  style?: AndroidNotificationStyle;
  live_update?: boolean | { event: 'start' | 'update' | 'end'; short_critical_text?: string };
}

export interface IosNotificationAttachment {
  url: string;
  id: string | null;
  typeHint: string | null;
  thumbnailHidden: boolean | null;
  thumbnailTime: number | null;
  thumbnailClippingRect: { x: number; y: number; width: number; height: number } | null;
}

export interface IosNotificationDetails {
  subtitle: string | null;
  threadIdentifier: string | null;
  categoryIdentifier: string | null;
  targetContentIdentifier: string | null;
  interruptionLevel: 'passive' | 'active' | 'time-sensitive' | 'critical' | null;
  relevanceScore: number | null;
  badge: number | null;
  attachments: IosNotificationAttachment[];
  allowsBackgroundDelivery: boolean;
  apns: JsonObject;
}

export interface PushctlNotification {
  notificationId: string;
  deliveryId: string;
  title: string | null;
  body: string | null;
  imageUrl: string | null;
  actionUrl: string | null;
  data: Record<string, string>;
  customData?: JsonObject;
  buttons?: NotificationButton[];
  isBackground?: boolean;
  android?: AndroidNotificationDetails;
  ios?: IosNotificationDetails;
}

export interface NotificationActionEvent {
  notification: PushctlNotification;
  actionId: string;
  inputText: string | null;
  actionUrl: string | null;
  opensApp: boolean | null;
}

export interface NotificationSettingsEvent {
  notification: PushctlNotification | null;
}

export interface AndroidNotificationChannelGroupOptions {
  id: string;
  name: string;
  description?: string;
}

export interface AndroidNotificationChannelOptions extends AndroidNotificationChannelGroupOptions {
  importance?: 0 | 1 | 2 | 3 | 4;
  sound?: string;
  soundEnabled?: boolean;
  soundAudioAttributes?: { usage?: number; contentType?: number; flags?: number };
  vibrationPattern?: number[];
  vibrationEnabled?: boolean;
  /** Android 15+. Set vibrationPattern for older versions. */
  vibrationEffect?: { timings: number[]; amplitudes?: number[]; repeat?: number };
  lightColor?: string;
  lightsEnabled?: boolean;
  showBadge?: boolean;
  silent?: boolean;
  groupId?: string;
  bypassDnd?: boolean;
  /** Android 10 only. Newer versions use app and user bubble preferences. */
  allowBubbles?: boolean;
  /** Android 13+. Applies when package-level notification permission is fixed. */
  blockable?: boolean;
  /** Android 11+. Requires an existing parent channel and conversation shortcut. */
  conversation?: { parentChannelId: string; conversationId: string };
}

export interface IosNotificationCategoryOptions {
  identifier: string;
  buttons: NotificationButton[];
  customDismissAction?: boolean;
  allowInCarPlay?: boolean;
  hiddenPreviewsShowTitle?: boolean;
  hiddenPreviewsShowSubtitle?: boolean;
  hiddenPreviewsBodyPlaceholder?: string;
  categorySummaryFormat?: string;
  intentIdentifiers?: string[];
}

export interface AndroidTopicOptions {
  topic: string;
}

export interface PushctlPlugin {
  initialize(options: InitializeOptions): Promise<void>;
  /** Options apply on iOS. Android requests its notification permission. */
  requestPermission(options?: IosRequestPermissionOptions): Promise<PermissionResult>;
  waitForRegistration(): Promise<SubscriptionState>;
  login(options: LoginOptions): Promise<void>;
  logout(): Promise<void>;
  getSubscriptionState(): Promise<SubscriptionState>;
  /** Android only. */
  createNotificationChannel(options: AndroidNotificationChannelOptions): Promise<void>;
  /** Android only. */
  createNotificationChannelGroup(options: AndroidNotificationChannelGroupOptions): Promise<void>;
  /** iOS only. */
  registerNotificationCategory(options: IosNotificationCategoryOptions): Promise<void>;
  /** Android only. */
  subscribeToTopic(options: AndroidTopicOptions): Promise<void>;
  /** Android only. */
  unsubscribeFromTopic(options: AndroidTopicOptions): Promise<void>;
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
  addListener(
    eventName: 'notificationAction',
    listenerFunc: (event: NotificationActionEvent) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'notificationBackgroundReceived',
    listenerFunc: (notification: PushctlNotification) => void,
  ): Promise<PluginListenerHandle>;
  /** iOS only. */
  addListener(
    eventName: 'notificationSettingsOpened',
    listenerFunc: (event: NotificationSettingsEvent) => void,
  ): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
}
