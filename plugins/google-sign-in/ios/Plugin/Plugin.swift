import Foundation
import Capacitor
import GoogleSignIn

/// Hands the web layer a Google ID token using the system account picker.
///
/// Google refuses to run OAuth inside an embedded WebView, so the JS Firebase
/// popup/redirect flow can never complete on a native build. This plugin runs
/// the real GoogleSignIn-iOS flow instead and the caller exchanges the returned
/// ID token with `signInWithCredential`.
@objc(JansetuGoogleSignIn)
public class JansetuGoogleSignIn: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "JansetuGoogleSignIn"
    public let jsName = "JansetuGoogleSignIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signOut", returnType: CAPPluginReturnPromise)
    ]

    @objc func signIn(_ call: CAPPluginCall) {
        NSLog("[JansetuGoogleSignIn] signIn called")
        DispatchQueue.main.async {
            guard let presenting = self.presentingViewController() else {
                NSLog("[JansetuGoogleSignIn] no presenting view controller")
                call.reject("No view controller available to present Google sign-in.")
                return
            }

            // The client ID lives in the app's Info.plist (GIDClientID) so the
            // native config and the web config cannot drift apart silently.
            if GIDSignIn.sharedInstance.configuration == nil,
               let clientID = Bundle.main.object(forInfoDictionaryKey: "GIDClientID") as? String {
                NSLog("[JansetuGoogleSignIn] configuring client id %@", clientID)
                GIDSignIn.sharedInstance.configuration = GIDConfiguration(clientID: clientID)
            }

            GIDSignIn.sharedInstance.signIn(withPresenting: presenting) { result, error in
                if let error = error {
                    NSLog("[JansetuGoogleSignIn] signIn failed: %@", error.localizedDescription)
                    call.reject(error.localizedDescription)
                    return
                }
                guard let user = result?.user else {
                    NSLog("[JansetuGoogleSignIn] signIn returned no user")
                    call.reject("Google sign-in returned no user.")
                    return
                }
                guard let idToken = user.idToken?.tokenString else {
                    NSLog("[JansetuGoogleSignIn] signIn returned no id token")
                    call.reject("Google sign-in returned no ID token.")
                    return
                }
                NSLog("[JansetuGoogleSignIn] signIn succeeded for %@", user.profile?.email ?? "?")
                call.resolve([
                    "idToken": idToken,
                    "accessToken": user.accessToken.tokenString,
                    "userId": user.userID ?? "",
                    "email": user.profile?.email ?? "",
                    "name": user.profile?.name ?? ""
                ])
            }
        }
    }

    @objc func signOut(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            GIDSignIn.sharedInstance.signOut()
            call.resolve()
        }
    }

    /// `bridge.viewController` is the bridge's root controller, which is not
    /// always the one actually on screen (the WebView may be presented modally).
    /// Prefer the topmost presented controller so the sheet has a valid presenter.
    private func presentingViewController() -> UIViewController? {
        if let presented = bridge?.viewController?.presentedViewController {
            return presented
        }
        if let root = bridge?.viewController {
            return root
        }
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.first(where: { $0.activationState == .foregroundActive })?
            .keyWindow?.rootViewController
    }
}