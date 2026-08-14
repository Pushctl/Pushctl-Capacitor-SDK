package com.pushctl.capacitor;

import android.Manifest;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.pushctl.sdk.Pushctl;
import com.pushctl.sdk.PushctlNotification;
import com.pushctl.sdk.PushctlNotificationListener;
import com.pushctl.sdk.PushctlRegistrationListener;
import com.pushctl.sdk.PushctlSubscriptionState;

import java.util.Map;

@CapacitorPlugin(
    name = "Pushctl",
    permissions = @Permission(alias = "notifications", strings = Manifest.permission.POST_NOTIFICATIONS)
)
public class PushctlPlugin extends Plugin {
    private final PushctlNotificationListener openedListener = notification -> notifyListeners("notificationOpened", notificationObject(notification), true);
    private final PushctlNotificationListener foregroundListener = notification -> notifyListeners("notificationWillDisplay", notificationObject(notification));
    private final PushctlRegistrationListener registrationListener = new PushctlRegistrationListener() {
        @Override
        public void onRegistered(PushctlSubscriptionState state) {
            notifyListeners("subscriptionRegistered", subscriptionObject(state), true);
        }

        @Override
        public void onRegistrationFailed(Throwable error) {
            JSObject result = new JSObject();
            result.put("message", error.getLocalizedMessage());
            notifyListeners("registrationFailed", result, true);
        }
    };

    @Override
    public void load() {
        Pushctl.addNotificationClickListener(openedListener);
        Pushctl.addForegroundNotificationListener(foregroundListener);
        Pushctl.addRegistrationListener(registrationListener);
    }

    @PluginMethod
    public void initialize(PluginCall call) {
        String applicationKey = call.getString("applicationKey");
        if (applicationKey == null || applicationKey.isBlank()) {
            call.reject("applicationKey is required");
            return;
        }
        String apiUrl = call.getString("apiUrl", "https://pushctl.com/api/v1");
        Pushctl.initialize(getContext(), applicationKey, apiUrl);
        Pushctl.handleNotificationOpen(getActivity().getIntent());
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
        if (externalUserId == null || externalUserId.isBlank()) {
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

    private JSObject subscriptionObject(PushctlSubscriptionState state) {
        JSObject result = new JSObject();
        result.put("installationId", state.getInstallationId());
        result.put("externalUserId", state.getExternalUserId());
        result.put("permission", state.getPermission().getApiValue());
        result.put("pushToken", state.getPushToken());
        result.put("registrationStatus", state.getRegistrationStatus().getApiValue());
        result.put("registrationError", state.getRegistrationError());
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

    private JSObject notificationObject(PushctlNotification notification) {
        JSObject result = new JSObject();
        result.put("notificationId", notification.getNotificationId());
        result.put("deliveryId", notification.getDeliveryId());
        result.put("title", notification.getTitle());
        result.put("body", notification.getBody());
        result.put("imageUrl", notification.getImageUrl());
        result.put("actionUrl", notification.getActionUrl());
        JSObject data = new JSObject();
        for (Map.Entry<String, String> entry : notification.getData().entrySet()) {
            data.put(entry.getKey(), entry.getValue());
        }
        result.put("data", data);
        return result;
    }
}
