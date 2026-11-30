package com.pushctl.capacitor;

import com.getcapacitor.JSObject;
import com.pushctl.sdk.PushctlAndroidNotificationActionOptions;
import com.pushctl.sdk.PushctlNotification;
import com.pushctl.sdk.PushctlNotificationAction;
import com.pushctl.sdk.PushctlNotificationButton;
import com.pushctl.sdk.PushctlNotificationTextInput;

import org.json.JSONArray;
import org.json.JSONObject;

final class PushctlNotificationJson {
    private PushctlNotificationJson() {}

    static JSObject notification(PushctlNotification notification) {
        JSONArray buttons = new JSONArray();
        for (PushctlNotificationButton button : notification.getButtons()) {
            buttons.put(button(button));
        }
        JSONObject data = new JSONObject(notification.getData());
        return new JSObject()
            .put("notificationId", notification.getNotificationId())
            .put("deliveryId", notification.getDeliveryId())
            .put("title", nullable(notification.getTitle()))
            .put("body", nullable(notification.getBody()))
            .put("imageUrl", nullable(notification.getImageUrl()))
            .put("actionUrl", nullable(notification.getActionUrl()))
            .put("data", data)
            .put("customData", new JSONObject(notification.getCustomData()))
            .put("buttons", buttons)
            .put("isBackground", notification.isBackgroundMessage())
            .put("android", notification.getAndroidOptions().toJson());
    }

    static JSObject action(PushctlNotificationAction action) {
        return new JSObject()
            .put("notification", notification(action.getNotification()))
            .put("actionId", action.getActionId())
            .put("inputText", nullable(action.getInputText()))
            .put("actionUrl", nullable(action.getActionUrl()))
            .put("opensApp", action.getOpensApp());
    }

    private static JSObject button(PushctlNotificationButton button) {
        PushctlNotificationTextInput input = button.getInput();
        PushctlAndroidNotificationActionOptions android = button.getAndroidOptions();
        JSObject result = new JSObject()
            .put("id", button.getId())
            .put("text", button.getText())
            .put("icon", nullable(button.getIcon()))
            .put("url", nullable(button.getUrl()))
            .put("behavior", button.getOpensApp() ? "open" : "background")
            .put("authenticationRequired", button.getAuthenticationRequired())
            .put("input", input == null ? JSONObject.NULL : input(input));
        if (android != null) {
            result.put("android", new JSObject()
                .put("semanticAction", android.getSemanticAction() == null ? null : android.getSemanticAction().getApiValue())
                .put("allowGeneratedReplies", android.getAllowGeneratedReplies())
                .put("contextual", android.getContextual())
                .put("emphasisHint", android.getEmphasisHint() == null ? null : android.getEmphasisHint().getApiValue())
                .put("styleHint", android.getStyleHint() == null ? null : android.getStyleHint().getApiValue()));
        }
        return result;
    }

    private static JSObject input(PushctlNotificationTextInput input) {
        return new JSObject()
            .put("placeholder", nullable(input.getPlaceholder()))
            .put("buttonText", nullable(input.getButtonText()))
            .put("choices", input.getChoices().isEmpty() ? null : new JSONArray(input.getChoices()))
            .put("allowFreeFormInput", input.getAllowFreeFormInput())
            .put("editChoicesBeforeSending", input.getEditChoicesBeforeSending() == null
                ? null : input.getEditChoicesBeforeSending().getApiValue());
    }

    static Object nullable(Object value) {
        return value == null ? JSONObject.NULL : value;
    }
}
