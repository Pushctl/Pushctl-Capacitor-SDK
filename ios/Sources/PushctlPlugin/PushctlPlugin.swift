@preconcurrency import Capacitor
import Foundation
import Pushctl
import UIKit
import UserNotifications

@objc(PushctlPlugin)
public class PushctlPlugin: CAPPlugin, CAPBridgedPlugin, @unchecked Sendable {
    @MainActor private static weak var settingsEventRecipient: PushctlPlugin?
    @MainActor private static var pendingSettingsEvents: [PushctlNotification?] = []
    @MainActor private static let forwardSettingsEvents: Void = {
        let hostHandler = Pushctl.shared.notificationSettingsOpened
        Pushctl.shared.notificationSettingsOpened = { notification in
            hostHandler?(notification)
            if let settingsEventRecipient {
                settingsEventRecipient.notifySettingsOpened(notification)
            } else {
                pendingSettingsEvents = Array(pendingSettingsEvents.suffix(15)) + [notification]
            }
        }
    }()

    public let identifier = "PushctlPlugin"
    public let jsName = "Pushctl"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "initialize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "waitForRegistration", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "login", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "logout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getSubscriptionState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearAllNotifications", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "createNotificationChannel", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "createNotificationChannelGroup", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "registerNotificationCategory", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "subscribeToTopic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unsubscribeFromTopic", returnType: CAPPluginReturnPromise),
    ]

    public override func load() {
        Task { @MainActor [weak self] in
            if let self {
                Self.settingsEventRecipient = self
                _ = Self.forwardSettingsEvents
                let pending = Self.pendingSettingsEvents
                Self.pendingSettingsEvents.removeAll()
                for notification in pending {
                    self.notifySettingsOpened(notification)
                }
            }
            Pushctl.shared.notificationOpened = { [weak self] notification in
                self?.notifyListeners("notificationOpened", data: Self.notificationObject(notification), retainUntilConsumed: true)
            }
            Pushctl.shared.notificationWillDisplay = { [weak self] notification in
                self?.notifyListeners("notificationWillDisplay", data: Self.notificationObject(notification))
            }
            Pushctl.shared.notificationAction = { [weak self] action in
                self?.notifyListeners("notificationAction", data: Self.actionObject(action), retainUntilConsumed: true)
            }
            Pushctl.shared.notificationBackgroundReceived = { [weak self] notification in
                self?.notifyListeners("notificationBackgroundReceived", data: Self.notificationObject(notification), retainUntilConsumed: true)
            }
            Pushctl.shared.subscriptionRegistered = { [weak self] state in
                self?.notifyListeners("subscriptionRegistered", data: Self.subscriptionObject(state), retainUntilConsumed: true)
            }
            Pushctl.shared.registrationFailed = { [weak self] error in
                self?.notifyListeners("registrationFailed", data: ["message": error.localizedDescription], retainUntilConsumed: true)
            }
        }
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(didRegisterForRemoteNotifications(_:)),
            name: .capacitorDidRegisterForRemoteNotifications,
            object: nil
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(didFailToRegisterForRemoteNotifications(_:)),
            name: .capacitorDidFailToRegisterForRemoteNotifications,
            object: nil
        )
    }

    @objc func initialize(_ call: CAPPluginCall) {
        guard let applicationKey = call.getString("applicationKey"), !applicationKey.isEmpty else {
            call.reject("applicationKey is required")
            return
        }
        let apiURL = call.getString("apiUrl").flatMap(URL.init(string:)) ?? URL(string: "https://pushctl.com/api/v1")!
        let appGroupIdentifier = call.getString("appGroupIdentifier")
        Task { @MainActor in
            Pushctl.initialize(
                applicationKey: applicationKey,
                apiURL: apiURL,
                appGroupIdentifier: appGroupIdentifier
            )
            call.resolve()
        }
    }

    @MainActor private func notifySettingsOpened(_ notification: PushctlNotification?) {
        notifyListeners(
            "notificationSettingsOpened",
            data: ["notification": notification.map(Self.notificationObject) ?? NSNull()],
            retainUntilConsumed: true
        )
    }

    @objc func requestPermission(_ call: CAPPluginCall) {
        let options = Self.authorizationOptions(call)
        Task { @MainActor in
            do {
                let granted = try await Pushctl.shared.requestPermission(options: options)
                let status = Pushctl.shared.subscriptionState?.permission.rawValue ?? "unknown"
                call.resolve(["granted": granted, "status": status])
            } catch {
                call.reject("Unable to request notification permission", nil, error)
            }
        }
    }

    private static func authorizationOptions(_ call: CAPPluginCall) -> UNAuthorizationOptions {
        var options: UNAuthorizationOptions = []
        if call.getBool("alert", true) { options.insert(.alert) }
        if call.getBool("badge", true) { options.insert(.badge) }
        if call.getBool("sound", true) { options.insert(.sound) }
        if call.getBool("criticalAlert", false) { options.insert(.criticalAlert) }
        if call.getBool("provisional", false) { options.insert(.provisional) }
        if call.getBool("providesAppNotificationSettings", false) { options.insert(.providesAppNotificationSettings) }
        return options
    }

    @objc func login(_ call: CAPPluginCall) {
        guard let externalUserId = call.getString("externalUserId"), !externalUserId.isEmpty else {
            call.reject("externalUserId is required")
            return
        }
        Task { @MainActor in
            do {
                try await Pushctl.shared.login(externalUserId)
                call.resolve()
            } catch {
                call.reject("Unable to associate the Pushctl installation", nil, error)
            }
        }
    }

    @objc func logout(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                try await Pushctl.shared.logout()
                call.resolve()
            } catch {
                call.reject("Unable to remove the Pushctl installation association", nil, error)
            }
        }
    }

    @objc func waitForRegistration(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                try await Pushctl.shared.waitForRegistration()
                guard let state = Pushctl.shared.subscriptionState else {
                    call.reject("Call initialize first")
                    return
                }
                call.resolve(Self.subscriptionObject(state))
            } catch {
                call.reject(error.localizedDescription, nil, error)
            }
        }
    }

    @objc func getSubscriptionState(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard let state = Pushctl.shared.subscriptionState else {
                call.reject("Call initialize first")
                return
            }
            call.resolve(Self.subscriptionObject(state))
        }
    }

    @objc func clearAllNotifications(_ call: CAPPluginCall) {
        Task { @MainActor in
            await Pushctl.shared.clearAllNotifications()
            call.resolve()
        }
    }

    @objc func registerNotificationCategory(_ call: CAPPluginCall) {
        guard let identifier = call.getString("identifier"), !identifier.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              let rawButtons = call.getArray("buttons", JSObject.self) else {
            call.reject("Category identifier and a buttons array are required")
            return
        }
        let buttons = rawButtons.compactMap(Self.categoryButton)
        guard buttons.count == rawButtons.count, Set(buttons.map(\.id)).count == buttons.count else {
            call.reject("Buttons require a unique id, text, and valid options")
            return
        }
        var options: UNNotificationCategoryOptions = []
        if call.getBool("customDismissAction", false) { options.insert(.customDismissAction) }
        if call.getBool("hiddenPreviewsShowTitle", false) { options.insert(.hiddenPreviewsShowTitle) }
        if call.getBool("hiddenPreviewsShowSubtitle", false) { options.insert(.hiddenPreviewsShowSubtitle) }
        let intentIdentifiers = call.getArray("intentIdentifiers", String.self) ?? []
        let hiddenPreviewsBodyPlaceholder = call.getString("hiddenPreviewsBodyPlaceholder")
        let categorySummaryFormat = call.getString("categorySummaryFormat")
        Task { @MainActor in
            await Pushctl.shared.registerNotificationCategory(
                identifier: identifier,
                buttons: buttons,
                options: options,
                intentIdentifiers: intentIdentifiers,
                hiddenPreviewsBodyPlaceholder: hiddenPreviewsBodyPlaceholder,
                categorySummaryFormat: categorySummaryFormat
            )
            call.resolve()
        }
    }

    @objc func createNotificationChannel(_ call: CAPPluginCall) {
        call.unimplemented("Notification channels are available on Android.")
    }

    @objc func createNotificationChannelGroup(_ call: CAPPluginCall) {
        call.unimplemented("Notification channel groups are available on Android.")
    }

    @objc func subscribeToTopic(_ call: CAPPluginCall) {
        call.unimplemented("FCM topic subscriptions are available on Android.")
    }

    @objc func unsubscribeFromTopic(_ call: CAPPluginCall) {
        call.unimplemented("FCM topic subscriptions are available on Android.")
    }

    private static func categoryButton(_ value: JSObject) -> PushctlNotificationButton? {
        guard let id = value["id"] as? String, !id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              let text = value["text"] as? String, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              let behavior = PushctlNotificationActionBehavior(rawValue: value["behavior"] as? String ?? "open") else { return nil }
        let rawURL = value["url"] as? String
        let url = rawURL.flatMap(URL.init(string:))
        if rawURL != nil && url?.scheme == nil { return nil }
        let input = (value["input"] as? JSObject).map {
            PushctlNotificationInput(placeholder: $0["placeholder"] as? String, buttonText: $0["buttonText"] as? String)
        }
        return PushctlNotificationButton(
            id: id,
            text: text,
            icon: value["icon"] as? String,
            url: url,
            behavior: behavior,
            input: input,
            destructive: value["destructive"] as? Bool ?? false,
            authenticationRequired: value["authenticationRequired"] as? Bool ?? false
        )
    }

    @objc private func didRegisterForRemoteNotifications(_ notification: Notification) {
        guard let token = notification.object as? Data else { return }
        Task { @MainActor in
            try? await Pushctl.shared.register(deviceToken: token)
        }
    }

    @objc private func didFailToRegisterForRemoteNotifications(_ notification: Notification) {
        guard let error = notification.object as? Error else { return }
        Task { @MainActor in
            Pushctl.shared.reportRemoteNotificationRegistrationFailure(error)
        }
    }

    private static func subscriptionObject(_ state: PushctlSubscriptionState) -> JSObject {
        var result = JSObject()
        result["installationId"] = state.installationId
        result["externalUserId"] = state.externalUserId ?? NSNull()
        result["permission"] = state.permission.rawValue
        result["pushToken"] = state.pushToken ?? NSNull()
        result["registrationStatus"] = state.registrationStatus.rawValue
        result["registrationError"] = state.registrationError ?? NSNull()
        result["isRegistered"] = state.isRegistered
        return result
    }

    private static func notificationObject(_ notification: PushctlNotification) -> JSObject {
        var data = JSObject()
        notification.data.forEach { data[$0.key] = $0.value }
        var result = JSObject()
        result["notificationId"] = notification.notificationId
        result["deliveryId"] = notification.deliveryId
        result["title"] = notification.title ?? NSNull()
        result["body"] = notification.body ?? NSNull()
        result["imageUrl"] = notification.imageURL?.absoluteString ?? NSNull()
        result["actionUrl"] = notification.actionURL?.absoluteString ?? NSNull()
        result["data"] = data
        result["customData"] = notification.customData.mapValues(jsonValue)
        result["buttons"] = notification.buttons.map(buttonObject)
        result["isBackground"] = notification.isBackground
        let ios: JSObject = [
            "subtitle": notification.subtitle ?? NSNull(),
            "threadIdentifier": notification.threadIdentifier ?? NSNull(),
            "categoryIdentifier": notification.categoryIdentifier ?? NSNull(),
            "targetContentIdentifier": notification.targetContentIdentifier ?? NSNull(),
            "interruptionLevel": notification.interruptionLevel?.rawValue ?? NSNull(),
            "relevanceScore": notification.relevanceScore ?? NSNull(),
            "badge": notification.badge ?? NSNull(),
            "attachments": notification.attachments.map(attachmentObject),
            "allowsBackgroundDelivery": notification.allowsBackgroundDelivery,
            "apns": notification.apns.mapValues(jsonValue),
        ]
        result["ios"] = ios
        return result
    }

    private static func actionObject(_ action: PushctlNotificationActionEvent) -> JSObject {
        [
            "notification": notificationObject(action.notification),
            "actionId": action.actionId,
            "inputText": action.inputText ?? NSNull(),
            "actionUrl": action.actionURL?.absoluteString ?? NSNull(),
            "opensApp": action.opensApp ?? NSNull(),
        ]
    }

    private static func buttonObject(_ button: PushctlNotificationButton) -> JSObject {
        let input = button.input.map { input in
            ["placeholder": input.placeholder ?? NSNull(), "buttonText": input.buttonText ?? NSNull()] as JSObject
        }
        return [
            "id": button.id,
            "text": button.text,
            "icon": button.icon ?? NSNull(),
            "url": button.url?.absoluteString ?? NSNull(),
            "behavior": button.behavior.rawValue,
            "destructive": button.destructive,
            "authenticationRequired": button.authenticationRequired,
            "input": input ?? NSNull(),
        ]
    }

    private static func attachmentObject(_ attachment: PushctlNotificationAttachment) -> JSObject {
        let rect = attachment.thumbnailClippingRect.map {
            ["x": $0.x, "y": $0.y, "width": $0.width, "height": $0.height] as JSObject
        }
        return [
            "url": attachment.url.absoluteString,
            "id": attachment.id ?? NSNull(),
            "typeHint": attachment.typeHint ?? NSNull(),
            "thumbnailHidden": attachment.thumbnailHidden ?? NSNull(),
            "thumbnailTime": attachment.thumbnailTime ?? NSNull(),
            "thumbnailClippingRect": rect ?? NSNull(),
        ]
    }

    private static func jsonValue(_ value: PushctlJSONValue) -> JSValue {
        switch value {
        case .null: NSNull()
        case let .bool(value): value
        case let .integer(value): NSNumber(value: value)
        case let .number(value): value
        case let .string(value): value
        case let .array(value): value.map(jsonValue)
        case let .object(value): value.mapValues(jsonValue)
        }
    }
}
