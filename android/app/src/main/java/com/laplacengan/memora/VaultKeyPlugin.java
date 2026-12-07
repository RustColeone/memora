package com.laplacengan.memora;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.security.KeyStore;

import javax.crypto.AEADBadTagException;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Fingerprint (or device PIN) unlock for the Vault.
 *
 * The web layer owns the Vault and its random 32-byte vault key. This plugin
 * only seals that key with an Android Keystore AES key that can be used once
 * per user authentication, and opens it again after a BiometricPrompt that is
 * bound to the cipher (a CryptoObject): without a successful fingerprint or
 * device credential the Keystore refuses to decrypt. Enrolling a new
 * fingerprint invalidates the key; the Vault then asks for its password once
 * and seals the key again. The sealed blob is stored by the web layer on this
 * device only; Keystore keys never leave the phone, so a restored backup can
 * only be opened with the Vault password.
 */
@CapacitorPlugin(name = "VaultKey")
public class VaultKeyPlugin extends Plugin {

    // Two Keystore slots. The active one seals the blob the web layer holds;
    // protect() makes its new key in the other slot and switches only after
    // the user authenticated and the new blob exists, so a cancelled prompt
    // leaves the old key and blob working.
    private static final String KEY_ALIAS = "memora_vault_key";
    private static final String KEY_ALIAS_B = "memora_vault_key_b";
    private static final String PREFS = "memora_vault_key";
    private static final String PREF_ACTIVE = "active_alias";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";

    private final Object promptLock = new Object();
    private PluginCall pendingCall;
    private Runnable pendingAbandon;

    /** Strong biometrics everywhere; on Android 11+ the device credential too. */
    private static int promptAuthenticators() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            return BiometricManager.Authenticators.BIOMETRIC_STRONG
                    | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        }
        return BiometricManager.Authenticators.BIOMETRIC_STRONG;
    }

    private int availability() {
        return BiometricManager.from(getContext()).canAuthenticate(promptAuthenticators());
    }

    private static KeyStore keyStore() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        return store;
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private String activeAlias() {
        return KEY_ALIAS_B.equals(prefs().getString(PREF_ACTIVE, KEY_ALIAS)) ? KEY_ALIAS_B : KEY_ALIAS;
    }

    private static String otherAlias(String alias) {
        return KEY_ALIAS.equals(alias) ? KEY_ALIAS_B : KEY_ALIAS;
    }

    private static SecretKey existingKey(String alias) throws Exception {
        KeyStore.Entry entry = keyStore().getEntry(alias, null);
        return entry instanceof KeyStore.SecretKeyEntry ? ((KeyStore.SecretKeyEntry) entry).getSecretKey() : null;
    }

    private static SecretKey createKey(String alias) throws Exception {
        KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(alias,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setUserAuthenticationRequired(true)
                .setInvalidatedByBiometricEnrollment(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            // 0 = every use needs its own authentication (the CryptoObject).
            spec.setUserAuthenticationParameters(0,
                    KeyProperties.AUTH_BIOMETRIC_STRONG | KeyProperties.AUTH_DEVICE_CREDENTIAL);
        }
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(spec.build());
        return generator.generateKey();
    }

    private static void deleteKey(String alias) {
        try { keyStore().deleteEntry(alias); } catch (Exception ignored) { }
    }

    @PluginMethod
    public void status(PluginCall call) {
        int status = availability();
        JSObject result = new JSObject();
        result.put("available", status == BiometricManager.BIOMETRIC_SUCCESS);
        result.put("status", status);
        boolean hasKey;
        try { hasKey = existingKey(activeAlias()) != null; } catch (Exception e) { hasKey = false; }
        result.put("hasKey", hasKey);
        call.resolve(result);
    }

    /** Seal { secret: base64 } after authentication; resolves { iv, data } (base64). */
    @PluginMethod
    public void protect(PluginCall call) {
        String secret = call.getString("secret");
        if (secret == null || secret.isEmpty()) { call.reject("secret is required"); return; }
        final byte[] plain;
        try { plain = Base64.decode(secret, Base64.NO_WRAP); } catch (IllegalArgumentException e) { call.reject("secret must be base64"); return; }
        // A fresh key each time protection is turned on, so an old sealed blob
        // can never be opened again once it is replaced. It goes into the
        // spare slot: the current key stays until the new one has sealed.
        final String current = activeAlias();
        final String next = otherAlias(current);
        Cipher cipher;
        try {
            deleteKey(next);
            cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, createKey(next));
        } catch (Exception error) {
            deleteKey(next);
            call.reject("Fingerprint unlock is not available: " + error.getMessage(), "VAULT_KEY_UNAVAILABLE");
            return;
        }
        final Cipher sealing = cipher;
        prompt(call, sealing, call.getString("title", "Use fingerprint for the Vault"), (authenticated) -> {
            byte[] sealed = authenticated.doFinal(plain);
            JSObject result = new JSObject();
            result.put("iv", Base64.encodeToString(authenticated.getIV(), Base64.NO_WRAP));
            result.put("data", Base64.encodeToString(sealed, Base64.NO_WRAP));
            // Authenticated and sealed: the new key becomes the active one.
            if (!prefs().edit().putString(PREF_ACTIVE, next).commit()) throw new IllegalStateException("Could not save the key choice");
            deleteKey(current);
            return result;
        }, () -> deleteKey(next));
    }

    /** Open { iv, data } after authentication; resolves { secret } or { invalidated: true }. */
    @PluginMethod
    public void reveal(PluginCall call) {
        String iv = call.getString("iv"), data = call.getString("data");
        if (iv == null || data == null) { call.reject("iv and data are required"); return; }
        final byte[] sealed;
        final String alias = activeAlias();
        Cipher cipher;
        try {
            sealed = Base64.decode(data, Base64.NO_WRAP);
            SecretKey key = existingKey(alias);
            if (key == null) { resolveInvalidated(call); return; }
            cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
        } catch (KeyPermanentlyInvalidatedException invalidated) {
            // A fingerprint was added or the screen lock removed: the key is gone for good.
            deleteKey(alias);
            resolveInvalidated(call);
            return;
        } catch (Exception error) {
            call.reject("Fingerprint unlock failed: " + error.getMessage(), "VAULT_KEY_UNAVAILABLE");
            return;
        }
        prompt(call, cipher, call.getString("title", "Unlock the Vault"), (authenticated) -> {
            JSObject result = new JSObject();
            try {
                result.put("secret", Base64.encodeToString(authenticated.doFinal(sealed), Base64.NO_WRAP));
            } catch (AEADBadTagException mismatch) {
                // The blob was sealed by another key (an older build replaced the
                // key, then the prompt was cancelled): it can never open again.
                // The web layer then asks for the Vault password and seals anew.
                result.put("invalidated", true);
            }
            return result;
        }, null);
    }

    @PluginMethod
    public void forget(PluginCall call) {
        deleteKey(KEY_ALIAS);
        deleteKey(KEY_ALIAS_B);
        prefs().edit().remove(PREF_ACTIVE).apply();
        call.resolve();
    }

    private static void resolveInvalidated(PluginCall call) {
        JSObject result = new JSObject();
        result.put("invalidated", true);
        call.resolve(result);
    }

    private interface CipherWork { JSObject run(Cipher cipher) throws Exception; }

    /** abandon (may be null) runs when the prompt ends without the work succeeding. */
    private void prompt(PluginCall call, Cipher cipher, String title, CipherWork work, Runnable abandon) {
        Runnable onAbandon = abandon != null ? abandon : () -> { };
        FragmentActivity activity = getActivity() instanceof FragmentActivity ? (FragmentActivity) getActivity() : null;
        if (activity == null) { onAbandon.run(); call.reject("Fingerprint unlock needs an active screen"); return; }
        if (availability() != BiometricManager.BIOMETRIC_SUCCESS) {
            onAbandon.run();
            call.reject("Set up a fingerprint or screen lock to use this", "VAULT_KEY_UNAVAILABLE");
            return;
        }
        synchronized (promptLock) {
            if (pendingCall != null) { onAbandon.run(); call.reject("Another unlock is already in progress"); return; }
            pendingCall = call;
            pendingAbandon = onAbandon;
        }
        BiometricPrompt prompt = new BiometricPrompt(activity, ContextCompat.getMainExecutor(activity),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        PluginCall finished = takePending();
                        if (finished == null) return;
                        BiometricPrompt.CryptoObject crypto = result.getCryptoObject();
                        try {
                            if (crypto == null || crypto.getCipher() == null) throw new IllegalStateException("No unlocked key");
                            finished.resolve(work.run(crypto.getCipher()));
                        } catch (Exception error) {
                            onAbandon.run();
                            finished.reject("Fingerprint unlock failed: " + error.getMessage(), "VAULT_KEY_FAILED");
                        }
                    }

                    @Override
                    public void onAuthenticationError(int errorCode, CharSequence message) {
                        PluginCall finished = takePending();
                        if (finished == null) return;
                        onAbandon.run();
                        JSObject result = new JSObject();
                        result.put("cancelled", true);
                        result.put("errorCode", errorCode);
                        result.put("errorMessage", String.valueOf(message));
                        finished.resolve(result);
                    }
                });
        activity.runOnUiThread(() -> {
            BiometricPrompt.CryptoObject crypto = new BiometricPrompt.CryptoObject(cipher);
            try {
                prompt.authenticate(promptInfo(title, promptAuthenticators()), crypto);
            } catch (IllegalArgumentException unsupported) {
                // Some versions refuse a device credential with a CryptoObject:
                // fall back to strong biometrics only (the key accepts both).
                try {
                    prompt.authenticate(promptInfo(title, BiometricManager.Authenticators.BIOMETRIC_STRONG), crypto);
                } catch (Exception error) {
                    PluginCall finished = takePending();
                    if (finished != null) { onAbandon.run(); finished.reject("Unable to start fingerprint unlock: " + error.getMessage()); }
                }
            } catch (Exception error) {
                PluginCall finished = takePending();
                if (finished != null) { onAbandon.run(); finished.reject("Unable to start fingerprint unlock: " + error.getMessage()); }
            }
        });
    }

    private BiometricPrompt.PromptInfo promptInfo(String title, int authenticators) {
        BiometricPrompt.PromptInfo.Builder info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(title)
                .setConfirmationRequired(false)
                .setAllowedAuthenticators(authenticators);
        // A negative button is required whenever the device credential is not allowed.
        if ((authenticators & BiometricManager.Authenticators.DEVICE_CREDENTIAL) == 0) {
            info.setNegativeButtonText(getContext().getString(android.R.string.cancel));
        }
        return info.build();
    }

    @Override
    protected void handleOnDestroy() {
        Runnable abandon;
        PluginCall pending;
        synchronized (promptLock) {
            abandon = pendingAbandon;
            pending = takePending();
        }
        if (pending != null) {
            if (abandon != null) abandon.run();
            pending.reject("Fingerprint unlock was interrupted");
        }
        super.handleOnDestroy();
    }

    private PluginCall takePending() {
        synchronized (promptLock) {
            PluginCall call = pendingCall;
            pendingCall = null;
            pendingAbandon = null;
            return call;
        }
    }
}
