@preconcurrency import Capacitor
import Foundation
import Pushctl
import UIKit

@objc(PushctlPlugin)
public class PushctlPlugin: CAPPlugin, CAPBridgedPlugin, @unchecked Sendable {
    public let identifier = "PushctlPlugin"
    public let jsName = "Pushctl"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "initialize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "waitForRegistration", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "login", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "logout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getSubscriptionState", returnType: CAPPluginReturnPromise),
    ]

    public override func load() {
        Task { @MainActor [weak self] in
            Pushctl.shared.notificationOpened = { [weak self] notification in
                self?.notifyListeners("notificationOpened", data: Self.notificationObject(notification))
            }
            Pushctl.shared.notificationWillDisplay = { [weak self] notification in
                self?.notifyListeners("notificationWillDisplay", data: Self.notificationObject(notification))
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

    @objc func requestPermission(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                let granted = try await Pushctl.shared.requestPermission()
                let status = Pushctl.shared.subscriptionState?.permission.rawValue ?? "unknown"
                call.resolve(["granted": granted, "status": status])
            } catch {
                call.reject("Unable to request notification permission", nil, error)
            }
        }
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
        return result
    }
}
