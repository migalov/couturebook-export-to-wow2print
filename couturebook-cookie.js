// Run synchronously in HEAD, before the CMS can paint its cookie notice.
(function () {
	'use strict';
	if (window.__cbCookieConsent) return;
	window.__cbCookieConsent = true;
	var root = document.documentElement;
	function sync() {
		var accepted = false;
		try {
			accepted = document.cookie.split(';').some(function (part) {
				return part.trim() === 'agreeCookie=1';
			});
		} catch (error) { /* Keep the notice available if cookies are blocked. */ }
		root.setAttribute('data-cb-cookie-consent', accepted ? 'accepted' : 'required');
	}
	sync();
	window.addEventListener('pageshow', sync);
	// Capture also handles the live CMS banner, which has no data-cb-cookie.
	document.addEventListener('click', function (event) {
		if (!(event.target instanceof Element) || !event.target.closest('.cookie-container .agree-button')) return;
		try {
			document.cookie = 'agreeCookie=1; Max-Age=1296000; Path=/; SameSite=Lax' +
				(location.protocol === 'https:' ? '; Secure' : '');
		} catch (error) { /* Dismiss on this page even if persistence is blocked. */ }
		root.setAttribute('data-cb-cookie-consent', 'accepted');
	}, true);
})();
