package com.pushctl.capacitor;

import android.Manifest;
import android.app.NotificationChannel;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;

import androidx.annotation.RequiresApi;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.pushctl.sdk.Pushctl;
import com.pushctl.sdk.PushctlNotificationActionListener;
import com.pushctl.sdk.PushctlNotificationChannel;
import com.pushctl.sdk.PushctlNotificationListener;
import com.pushctl.sdk.PushctlOperationCallback;
import com.pushctl.sdk.PushctlRegistrationListener;
import com.pushctl.sdk.PushctlSubscriptionState;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "Pushctl",
    permissions = @Permission(alias = "notifications", strings = Manifest.permission.POST_NOTIFICATIONS)
)
public class PushctlPlugin extends Plugin {
    private volatile boolean bridgeActive;
    private final PushctlNotificationListener openedListener = notification -> emit("notificationOpened", PushctlNotificationJson.notification(notification), true);
    private final PushctlNotificationListener foregroundListener = notification -> emit("notificationWillDisplay", PushctlNotificationJson.notification(notification), false);
    private final PushctlNotificationListener backgroundListener = notification -> emit("notificationBackgroundReceived", PushctlNotificationJson.notification(notification), true);
    private final PushctlNotificationActionListener actionListener = action -> emit("notificationAction", PushctlNotificationJson.action(action), true);
    private final PushctlRegistrationListener registrationListener = new PushctlRegistrationListener() {
        @Override
        public void onRegistered(PushctlSubscriptionState state) {
            emit("subscriptionRegistered", subscriptionObject(state), true);
        }

        @Override
        public void onRegistrationFailed(Throwable error) {
            JSObject result = new JSObject();
            result.put("message", error.getLocalizedMessage());
            emit("registrationFailed", result, true);
        }
    };

    @Override
    public void load() {
        bridgeActive = true;
        Pushctl.addNotificationClickListener(openedListener);
        Pushctl.addForegroundNotificationListener(foregroundListener);
        Pushctl.addNotificationActionListener(actionListener);
        Pushctl.addBackgroundMessageListener(backgroundListener);
        Pushctl.addRegistrationListener(registrationListener);
        // A tap that started the app is delivered now, so JavaScript receives it without waiting for initialize().
        if (getActivity() != null) Pushctl.handleNotificationOpen(getActivity().getIntent());
    }

    @Override
    protected void handleOnDestroy() {
        bridgeActive = false;
        Pushctl.removeNotificationClickListener(openedListener);
        Pushctl.removeForegroundNotificationListener(foregroundListener);
        Pushctl.removeNotificationActionListener(actionListener);
        Pushctl.removeBackgroundMessageListener(backgroundListener);
        Pushctl.removeRegistrationListener(registrationListener);
        super.handleOnDestroy();
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        Pushctl.handleNotificationOpen(intent);
    }

    @PluginMethod
    public void initialize(PluginCall call) {
        String applicationKey = call.getString("applicationKey");
        if (isBlank(applicationKey)) {
            call.reject("applicationKey is required");
            return;
        }
        String apiUrl = call.getString("apiUrl", "https://pushctl.com/api/v1");
        Pushctl.initialize(getContext(), applicationKey, apiUrl);
        if (getActivity() != null) Pushctl.handleNotificationOpen(getActivity().getIntent());
        call.resolve();
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) {
            Pushctl.syncPermission();
            call.resolve(permissionResult());
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationPermissionCallback");
    }

    @PermissionCallback
    private void notificationPermissionCallback(PluginCall call) {
        Pushctl.syncPermission();
        call.resolve(permissionResult());
    }

    @PluginMethod
    public void login(PluginCall call) {
        String externalUserId = call.getString("externalUserId");
        if (isBlank(externalUserId)) {
            call.reject("externalUserId is required");
            return;
        }
        Pushctl.login(externalUserId, error -> {
            if (error == null) call.resolve();
            else call.reject("Unable to associate the Pushctl installation", asException(error));
        });
    }

    @PluginMethod
    public void logout(PluginCall call) {
        Pushctl.logout(error -> {
            if (error == null) call.resolve();
            else call.reject("Unable to remove the Pushctl installation association", asException(error));
        });
    }

    @PluginMethod
    public void waitForRegistration(PluginCall call) {
        Pushctl.waitForRegistration(error -> {
            if (error == null) call.resolve(subscriptionObject(Pushctl.subscriptionState()));
            else call.reject(error.getLocalizedMessage(), asException(error));
        });
    }

    @PluginMethod
    public void getSubscriptionState(PluginCall call) {
        call.resolve(subscriptionObject(Pushctl.subscriptionState()));
    }

    @PluginMethod
    public void clearAllNotifications(PluginCall call) {
        Pushctl.clearAllNotifications(getContext());
        call.resolve();
    }

    @PluginMethod
    public void createNotificationChannel(PluginCall call) {
        String id = call.getString("id");
        String name = call.getString("name");
        if (isBlank(id) || isBlank(name)) {
            call.reject("Channel id and name are required");
            return;
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            call.resolve();
            return;
        }

        try {
            String color = call.getString("lightColor");
            boolean silent = call.getBoolean("silent", false);
            Pushctl.createNotificationChannel(getContext(), new PushctlNotificationChannel(
                id,
                name,
                call.getInt("importance", 4),
                call.getString("description"),
                soundUri(call.getString("sound")),
                vibrationTimings(call.getArray("vibrationPattern"), "vibrationPattern"),
                color == null ? null : Color.parseColor(color),
                call.getBoolean("showBadge", true),
                silent,
                call.getString("groupId")
            ), channel -> customizeChannel(channel, call, silent));
            call.resolve();
        } catch (IllegalArgumentException error) {
            call.reject(error.getMessage(), error);
        }
    }

    @PluginMethod
    public void createNotificationChannelGroup(PluginCall call) {
        String id = call.getString("id");
        String name = call.getString("name");
        if (isBlank(id) || isBlank(name)) {
            call.reject("Channel group id and name are required");
            return;
        }
        Pushctl.createNotificationChannelGroup(getContext(), id, name, call.getString("description"));
        call.resolve();
    }

    @PluginMethod
    public void registerNotificationCategory(PluginCall call) {
        call.unimplemented("Notification categories are available on iOS.");
    }

    @PluginMethod
    public void subscribeToTopic(PluginCall call) {
        updateTopic(call, true);
    }

    @PluginMethod
    public void unsubscribeFromTopic(PluginCall call) {
        updateTopic(call, false);
    }

    private void updateTopic(PluginCall call, boolean subscribing) {
        String topic = call.getString("topic");
        if (isBlank(topic)) {
            call.reject("topic is required");
            return;
        }
        try {
            PushctlOperationCallback completion = error -> {
                if (error == null) call.resolve();
                else call.reject("Unable to update the FCM topic subscription", asException(error));
            };
            if (subscribing) Pushctl.subscribeToTopic(topic, completion);
            else Pushctl.unsubscribeFromTopic(topic, completion);
        } catch (IllegalArgumentException | IllegalStateException error) {
            call.reject(error.getMessage(), error);
        }
    }

    private Uri soundUri(String value) {
        if (value == null || value.equals("default")) return null;
        Uri uri = Uri.parse(value);
        return uri.getScheme() == null
            ? Uri.parse("android.resource://" + getContext().getPackageName() + "/raw/" + value)
            : uri;
    }

    @RequiresApi(Build.VERSION_CODES.O)
    private static void customizeChannel(NotificationChannel channel, PluginCall call, boolean silent) {
        Boolean soundEnabled = call.getBoolean("soundEnabled");
        JSObject soundAttributes = call.getObject("soundAudioAttributes");
        if (!silent && (Boolean.FALSE.equals(soundEnabled) || soundAttributes != null)) {
            AudioAttributes attributes = channel.getAudioAttributes();
            if (soundAttributes != null) {
                attributes = new AudioAttributes.Builder()
                    .setUsage(soundAttributes.getInteger("usage", AudioAttributes.USAGE_NOTIFICATION))
                    .setContentType(soundAttributes.getInteger("contentType", AudioAttributes.CONTENT_TYPE_UNKNOWN))
                    .setFlags(soundAttributes.getInteger("flags", 0))
                    .build();
            }
            channel.setSound(Boolean.FALSE.equals(soundEnabled) ? null : channel.getSound(), attributes);
        }

        if (!silent) {
            JSObject effect = call.getObject("vibrationEffect");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM && effect != null) {
                channel.setVibrationEffect(channelVibrationEffect(effect));
            }
            Boolean vibrationEnabled = call.getBoolean("vibrationEnabled");
            if (vibrationEnabled != null) channel.enableVibration(vibrationEnabled);
        }

        Boolean lightsEnabled = call.getBoolean("lightsEnabled");
        if (lightsEnabled != null) channel.enableLights(lightsEnabled);
        Boolean bypassDnd = call.getBoolean("bypassDnd");
        if (bypassDnd != null) channel.setBypassDnd(bypassDnd);

        Boolean allowBubbles = call.getBoolean("allowBubbles");
        if (Build.VERSION.SDK_INT == Build.VERSION_CODES.Q && allowBubbles != null) {
            channel.setAllowBubbles(allowBubbles);
        }
        Boolean blockable = call.getBoolean("blockable");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && blockable != null) {
            channel.setBlockable(blockable);
        }
        JSObject conversation = call.getObject("conversation");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && conversation != null) {
            String parent = conversation.getString("parentChannelId");
            String id = conversation.getString("conversationId");
            if (isBlank(parent) || isBlank(id)) {
                throw new IllegalArgumentException("Conversation channels require parentChannelId and conversationId");
            }
            channel.setConversationId(parent, id);
        }
    }

    @RequiresApi(Build.VERSION_CODES.O)
    private static VibrationEffect channelVibrationEffect(JSObject options) {
        long[] timings = vibrationTimings(options.optJSONArray("timings"), "vibrationEffect.timings");
        if (timings == null || timings.length == 0) {
            throw new IllegalArgumentException("vibrationEffect requires a timings array");
        }
        int repeat = options.getInteger("repeat", -1);
        if (options.isNull("amplitudes")) return VibrationEffect.createWaveform(timings, repeat);

        JSONArray values = options.optJSONArray("amplitudes");
        if (values == null || values.length() != timings.length) {
            throw new IllegalArgumentException("vibrationEffect.amplitudes must match the timings array");
        }
        int[] amplitudes = new int[values.length()];
        for (int index = 0; index < amplitudes.length; index++) {
            Object value = values.opt(index);
            if (!(value instanceof Number number) || number.doubleValue() != number.intValue()) {
                throw new IllegalArgumentException("vibrationEffect.amplitudes must contain whole numbers");
            }
            amplitudes[index] = number.intValue();
        }
        return VibrationEffect.createWaveform(timings, amplitudes, repeat);
    }

    private static long[] vibrationTimings(JSONArray values, String field) {
        if (values == null) return null;
        long[] pattern = new long[values.length()];
        for (int index = 0; index < pattern.length; index++) {
            Object value = values.opt(index);
            if (!(value instanceof Number number) || number.longValue() < 0 || number.doubleValue() != number.longValue()) {
                throw new IllegalArgumentException(field + " must contain nonnegative whole milliseconds");
            }
            pattern[index] = number.longValue();
        }
        return pattern;
    }

    private static boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private void emit(String name, JSObject value, boolean retainUntilConsumed) {
        if (!bridgeActive) return;
        getBridge().executeOnMainThread(() -> {
            if (bridgeActive) notifyListeners(name, value, retainUntilConsumed);
        });
    }

    private JSObject subscriptionObject(PushctlSubscriptionState state) {
        JSObject result = new JSObject();
        result.put("installationId", state.getInstallationId());
        result.put("externalUserId", PushctlNotificationJson.nullable(state.getExternalUserId()));
        result.put("permission", state.getPermission().getApiValue());
        result.put("pushToken", PushctlNotificationJson.nullable(state.getPushToken()));
        result.put("registrationStatus", state.getRegistrationStatus().getApiValue());
        result.put("registrationError", PushctlNotificationJson.nullable(state.getRegistrationError()));
        result.put("isRegistered", state.isRegistered());
        return result;
    }

    private JSObject permissionResult() {
        PushctlSubscriptionState state = Pushctl.subscriptionState();
        JSObject result = new JSObject();
        result.put("granted", "authorized".equals(state.getPermission().getApiValue()));
        result.put("status", state.getPermission().getApiValue());
        return result;
    }

    private Exception asException(Throwable error) {
        return error instanceof Exception ? (Exception) error : new Exception(error);
    }

}
