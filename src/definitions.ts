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

export enum NotificationButtonBehavior {
  Open = 'open',
  Background = 'background',
}

export enum AndroidSemanticAction {
  None = 'none',
  Reply = 'reply',
  MarkAsRead = 'mark_as_read',
  MarkAsUnread = 'mark_as_unread',
  Delete = 'delete',
  Archive = 'archive',
  Mute = 'mute',
  Unmute = 'unmute',
  ThumbsUp = 'thumbs_up',
  ThumbsDown = 'thumbs_down',
  Call = 'call',
  Play = 'play',
  Pause = 'pause',
  Stop = 'stop',
}

export enum AndroidActionEmphasisHint {
  Auto = 'auto',
  Primary = 'primary',
  Secondary = 'secondary',
}

export enum AndroidActionStyleHint {
  Auto = 'auto',
  TextOnly = 'text_only',
  IconAndText = 'icon_and_text',
  IconOnly = 'icon_only',
}

export enum EditChoicesBeforeSending {
  Auto = 'auto',
  Disabled = 'disabled',
  Enabled = 'enabled',
}

export enum AndroidNotificationPriority {
  Unspecified = 'PRIORITY_UNSPECIFIED',
  Min = 'PRIORITY_MIN',
  Low = 'PRIORITY_LOW',
  Default = 'PRIORITY_DEFAULT',
  High = 'PRIORITY_HIGH',
  Max = 'PRIORITY_MAX',
}

export enum AndroidNotificationVisibility {
  Unspecified = 'VISIBILITY_UNSPECIFIED',
  Private = 'PRIVATE',
  Public = 'PUBLIC',
  Secret = 'SECRET',
}

export enum AndroidGroupAlertBehavior {
  All = 'all',
  Summary = 'summary',
  Children = 'children',
}

export enum AndroidBadgeIconType {
  None = 'none',
  Small = 'small',
  Large = 'large',
}

export enum AndroidNotificationCategory {
  Alarm = 'alarm',
  Call = 'call',
  Email = 'email',
  Error = 'err',
  Event = 'event',
  LocationSharing = 'location_sharing',
  Message = 'msg',
  MissedCall = 'missed_call',
  Navigation = 'navigation',
  Progress = 'progress',
  Promo = 'promo',
  Recommendation = 'recommendation',
  Reminder = 'reminder',
  Service = 'service',
  Social = 'social',
  Status = 'status',
  Stopwatch = 'stopwatch',
  Transport = 'transport',
  Voicemail = 'voicemail',
  Workout = 'workout',
}

export enum AndroidNotificationStyleType {
  BigText = 'big_text',
  BigPicture = 'big_picture',
  Inbox = 'inbox',
  Messaging = 'messaging',
  Call = 'call',
  Progress = 'progress',
  Metric = 'metric',
}

export enum AndroidCallKind {
  Incoming = 'incoming',
  Ongoing = 'ongoing',
  Screening = 'screening',
}

export enum AndroidLiveUpdateEvent {
  Start = 'start',
  Update = 'update',
  End = 'end',
}

export enum AndroidSemanticStyle {
  Unspecified = 'unspecified',
  Info = 'info',
  Safe = 'safe',
  Caution = 'caution',
  Danger = 'danger',
}

export enum AndroidMetricValueType {
  Integer = 'integer',
  Decimal = 'decimal',
  Text = 'text',
  Date = 'date',
  Time = 'time',
  Timer = 'timer',
  Stopwatch = 'stopwatch',
  PausedTimer = 'paused_timer',
  PausedStopwatch = 'paused_stopwatch',
}

export enum AndroidMetricFormat {
  Automatic = 'automatic',
  LongDate = 'long_date',
  ShortDate = 'short_date',
  Adaptive = 'adaptive',
  Chronometer = 'chronometer',
}

export enum AndroidCriticalMetric {
  Disabled = -1,
  First = 0,
  Second = 1,
  Third = 2,
}

export enum IosInterruptionLevel {
  Passive = 'passive',
  Active = 'active',
  TimeSensitive = 'time-sensitive',
  Critical = 'critical',
}

export interface NotificationButtonInput {
  placeholder?: string | null;
  buttonText?: string | null;
  /** Android reply choices. */
  choices?: string[];
  /** Android only. */
  allowFreeFormInput?: boolean;
  /** Android only. */
  editChoicesBeforeSending?: EditChoicesBeforeSending;
}

export interface AndroidNotificationButtonOptions {
  semanticAction?: AndroidSemanticAction;
  allowGeneratedReplies?: boolean;
  contextual?: boolean;
  emphasisHint?: AndroidActionEmphasisHint;
  styleHint?: AndroidActionStyleHint;
}

export interface NotificationButton {
  id: string;
  text: string;
  icon?: string | null;
  url?: string | null;
  behavior?: NotificationButtonBehavior;
  input?: NotificationButtonInput | null;
  destructive?: boolean;
  authenticationRequired?: boolean;
  android?: AndroidNotificationButtonOptions;
}

export type AndroidSemanticTextSegment = {
  text: string;
  semantic_style?: AndroidSemanticStyle;
};

type AndroidTimeDifferenceFormat = AndroidMetricFormat.Adaptive | AndroidMetricFormat.Chronometer;

export type AndroidNotificationMetric = {
  label: string;
  semantic_style?: AndroidSemanticStyle;
} & (
  | { value_type: AndroidMetricValueType.Integer; value: number; unit?: string }
  | { value_type: AndroidMetricValueType.Decimal; value: number; unit?: string; min_fraction_digits?: number; max_fraction_digits?: number }
  | { value_type: AndroidMetricValueType.Text; value: string; unit?: string }
  | { value_type: AndroidMetricValueType.Date; value: string; format?: AndroidMetricFormat.Automatic | AndroidMetricFormat.LongDate | AndroidMetricFormat.ShortDate }
  | { value_type: AndroidMetricValueType.Time; value: string }
  | { value_type: AndroidMetricValueType.Timer | AndroidMetricValueType.Stopwatch; value: string; format?: AndroidTimeDifferenceFormat }
  | { value_type: AndroidMetricValueType.PausedTimer | AndroidMetricValueType.PausedStopwatch; value: number; format?: AndroidTimeDifferenceFormat }
);

type AndroidProgressMarker = {
  id?: number;
  color?: string;
  semantic_style?: AndroidSemanticStyle;
};

export type AndroidProgressPoint = AndroidProgressMarker & { position: number };
export type AndroidProgressSegment = AndroidProgressMarker & { length: number };

export type AndroidNotificationStyle = JsonObject & (
  | { type: Exclude<AndroidNotificationStyleType, AndroidNotificationStyleType.Progress | AndroidNotificationStyleType.Metric>; kind?: AndroidCallKind }
  | {
    type: AndroidNotificationStyleType.Progress;
    points?: AndroidProgressPoint[];
    segments?: AndroidProgressSegment[];
    styled_by_progress?: boolean;
    tracker_icon?: string;
    start_icon?: string;
    end_icon?: string;
  }
  | {
    type: AndroidNotificationStyleType.Metric;
    metrics: AndroidNotificationMetric[];
    critical_metric?: AndroidCriticalMetric;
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
  notification_priority?: AndroidNotificationPriority;
  visibility?: AndroidNotificationVisibility;
  category?: AndroidNotificationCategory;
  group_alert_behavior?: AndroidGroupAlertBehavior;
  badge_icon_type?: AndroidBadgeIconType;
  semantic_text?: AndroidSemanticTextSegment[];
  progress?: { max?: number; current?: number; indeterminate?: boolean };
  style?: AndroidNotificationStyle;
  live_update?: boolean | { event: AndroidLiveUpdateEvent; short_critical_text?: string };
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
  interruptionLevel: IosInterruptionLevel | null;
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
  /**
   * Resolves once the Pushctl API has confirmed the installation. Don't await it during startup: it rejects while
   * the API is unreachable for an installation that was never confirmed, and registration keeps retrying.
   */
  waitForRegistration(): Promise<SubscriptionState>;
  /**
   * Rejects when the API could not confirm the change. Pushctl keeps the user and applies it at the next
   * successful registration, unless the API refused it.
   */
  login(options: LoginOptions): Promise<void>;
  /** Rejects like `login()`. The change is applied at the next successful registration unless the API refused it. */
  logout(): Promise<void>;
  getSubscriptionState(): Promise<SubscriptionState>;
  /**
   * Removes the Pushctl notifications from Notification Center (iOS) or the notification drawer (Android).
   * Notifications posted by the app itself or by other plugins stay. On iOS it also clears the app icon badge.
   */
  clearAllNotifications(): Promise<void>;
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
