// This is the shared Capacitor bootstrap used by both web templates and the native builds.
(function(){
	var C = window.Capacitor;
	var protocol = location.protocol;
	var host = (location.hostname || '').toLowerCase();
	var isLocalhostHost = host === 'localhost' || host === '127.0.0.1';
	var capPlatform = (typeof C?.getPlatform === 'function') ? C.getPlatform() : '';
	var capSaysNative = !!C && (
		(typeof C.isNativePlatform === 'function' && C.isNativePlatform()) ||
		(capPlatform === 'android' || capPlatform === 'ios')
	);
	var protocolImpliesNative = protocol === 'capacitor:' || protocol === 'ionic:' || protocol === 'file:';
	var localhostWebview = protocol === 'https:' && isLocalhostHost;
	var isNative = capSaysNative && (protocolImpliesNative || localhostWebview);
	// Public flags other scripts can check
	window.__CAP_MODE__ = !!isNative;
	if (window.__CAP_MODE__) {
		document.documentElement.classList.add('cap-mode');
		if (document.body) {
			document.body.classList.add('cap-mode');
		} else {
			document.addEventListener('DOMContentLoaded', function () {
				document.body.classList.add('cap-mode');
			}, { once: true });
		}
	}

	// Determine variant. A specific variant the page declared up-front
	// (window.MEMO_VARIANT, e.g. the planner sub-page) wins and is preserved —
	// the finance/default switcher below doesn't manage it. Otherwise fall back
	// to the stored/meta value.
	// The page's own identity is authoritative: an inline window.MEMO_VARIANT
	// (e.g. planner) wins, then the page's <meta name="memo-variant">, and only
	// then the stored value. localStorage is just a mirror for cross-page reads,
	// never an override — otherwise a stale value renders the wrong variant.
	var presetVariant = (window.MEMO_VARIANT || '').trim().toLowerCase();
	var variantMeta = document.querySelector('meta[name="memo-variant"]');
	var variantFromMeta = ((variantMeta && variantMeta.content) || '').trim().toLowerCase();
	var variantFromStorage = (localStorage.getItem('memo_variant') || '').trim().toLowerCase();
	var variant;
	if (presetVariant && presetVariant !== 'default') {
		variant = presetVariant;
	} else if (variantFromMeta === 'finance' || variantFromMeta === 'default') {
		variant = variantFromMeta;
	} else if (variantFromStorage === 'finance' || variantFromStorage === 'default') {
		variant = variantFromStorage;
	} else {
		variant = 'default';
	}
	// In the single-page shell the shell controller owns the active variant
	// (it flips memo/finance in place); don't let this reset it on native boot.
	if (!window.__MEMO_SPA__) {
		window.MEMO_VARIANT = variant;
		try { localStorage.setItem('memo_variant', variant); } catch (_ignored) {}
	}

	// No splash screen — the @capacitor/splash-screen plugin was removed
	// (mirroring ImageDB), so there is nothing to hide.
})();

