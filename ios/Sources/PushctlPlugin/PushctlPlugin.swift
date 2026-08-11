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
        }
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(didRegisterForRemoteNotifications(_:)),
            name: .capacitorDidRegisterForRemoteNotifications,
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
            Pushctl.shared.login(externalUserId)
            call.resolve()
        }
    }

    @objc func logout(_ call: CAPPluginCall) {
        Task { @MainActor in
            Pushctl.shared.logout()
            call.resolve()
        }
    }

    @objc func getSubscriptionState(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard let state = Pushctl.shared.subscriptionState else {
                call.reject("Call initialize first")
                return
            }
            var result = JSObject()
            result["installationId"] = state.installationId
            result["externalUserId"] = state.externalUserId ?? NSNull()
            result["permission"] = state.permission.rawValue
            result["pushToken"] = state.pushToken ?? NSNull()
            call.resolve(result)
        }
    }

    @objc private func didRegisterForRemoteNotifications(_ notification: Notification) {
        guard let token = notification.object as? Data else { return }
        Task { @MainActor in Pushctl.shared.setDeviceToken(token) }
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
