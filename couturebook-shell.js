(function () {
  'use strict';

  // Same cookie name and lifetime as the live website; no jQuery required.
  var notice = document.querySelector('[data-cb-cookie]');
  if (notice && !notice.dataset.initialized) {
    notice.dataset.initialized = 'true';
    var accepted = false;
    try {
      accepted = document.cookie.split(';').some(function (part) {
        return part.trim() === 'agreeCookie=1';
      });
    } catch (error) { /* Show the notice when cookie access is unavailable. */ }
    notice.hidden = accepted;
    notice.querySelector('.agree-button').addEventListener('click', function () {
      try {
        document.cookie = 'agreeCookie=1; Max-Age=1296000; Path=/; SameSite=Lax' +
          (location.protocol === 'https:' ? '; Secure' : '');
      } catch (error) { /* Dismiss for this page even if persistence is blocked. */ }
      notice.hidden = true;
    });
  }

  // Install independently of the loader: the CMS may have already loaded Bitrix.
  if (!window.__cbChatPositioning) {
    window.__cbChatPositioning = true;
    var mobileChat = window.matchMedia('(max-width: 1100px)');
    var blockers = [];
    var positionFrame = 0;
    var scanRequired = true;
    var root = document.documentElement;
    var layerSelectors = [
      '.cbh-mobile-dock, .cb-prehead-menu, [data-cb-bottom-layer="navigation"]',
      '.ny-sticky-actions, [data-cb-bottom-layer="actions"]',
      '.cookie-container, [data-cb-cookie], [data-cb-bottom-layer="cookie"]'
    ];
    var stackSelector = layerSelectors.join(', ');
    var offsetProperties = ['--cb-actions-bottom', '--cb-cookie-bottom'];

    function visiblePanel(node, viewportBottom, viewportRight) {
      if (!node.isConnected || node.closest('[hidden], [inert], [aria-hidden="true"]')) return null;
      var style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return null;
      if (node.checkVisibility && !node.checkVisibility({opacityProperty: true, visibilityProperty: true})) return null;
      var rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || rect.top >= viewportBottom || rect.bottom <= 0 ||
          rect.right <= 0 || rect.left >= viewportRight) return null;
      return rect;
    }

    function queuePosition(scan) {
      scanRequired = scanRequired || scan === true;
      if (!positionFrame) positionFrame = requestAnimationFrame(positionChat);
    }

    function positionChat() {
      positionFrame = 0;
      if (!mobileChat.matches) {
        root.style.removeProperty('--cb-chat-bottom');
        root.style.removeProperty('--cb-navigation-bottom');
        offsetProperties.forEach(function (property) { root.style.removeProperty(property); });
        root.removeAttribute('data-cb-bottom-stack');
        return;
      }
      if (scanRequired) {
        // Include future CMS bottom bars without a hardcoded height per page.
        blockers = Array.from(document.querySelectorAll('body *')).filter(function (node) {
          if (node.closest('.b24-widget-button-wrapper')) return false;
          var position = getComputedStyle(node).position;
          return position === 'fixed' || position === 'sticky' || node.hasAttribute('data-cb-chat-obstacle');
        });
        scanRequired = false;
        blockerResize.disconnect();
        blockers.forEach(function (node) { blockerResize.observe(node); });
      }
      var viewport = window.visualViewport;
      var viewportBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      var viewportRight = viewport ? viewport.offsetLeft + viewport.width : window.innerWidth;
      var animating = false;
      var occupied = Math.max(0, window.innerHeight - viewportBottom);
      var changed = false;

      function setOffset(property, offset) {
        var value = offset + 'px';
        if (root.style.getPropertyValue(property) !== value) {
          root.style.setProperty(property, value);
          changed = true;
        }
      }

      // Navigation stays at the CSS fixed edge. Browser chrome and the keyboard
      // can change visualViewport without changing the fixed containing block.
      // Never turn that difference into a second bottom offset for navigation.
      root.style.removeProperty('--cb-navigation-bottom');
      // Pack the known bands in order; an absent band contributes zero height.
      layerSelectors.forEach(function (selector, index) {
        if (index === 0) {
          document.querySelectorAll(selector).forEach(function (node) {
            var position = getComputedStyle(node).position;
            if (position !== 'fixed' && position !== 'sticky') return;
            var rect = visiblePanel(node, viewportBottom, viewportRight);
            if (rect) occupied = Math.max(occupied, window.innerHeight - rect.top);
          });
          return;
        }
        setOffset(offsetProperties[index - 1], occupied);
        var height = 0;
        document.querySelectorAll(selector).forEach(function (node) {
          var position = getComputedStyle(node).position;
          if (position !== 'fixed' && position !== 'sticky') return;
          if (node.getAnimations().some(function (animation) { return animation.playState === 'running'; })) animating = true;
          var rect = visiblePanel(node, viewportBottom, viewportRight);
          if (rect) height = Math.max(height, rect.height);
        });
        occupied += height;
      });
      root.setAttribute('data-cb-bottom-stack', '');
      var top = window.innerHeight - occupied;
      blockers.forEach(function (node) {
        if (node.closest(stackSelector)) return;
        var rect = visiblePanel(node, viewportBottom, viewportRight);
        if (!rect) return;
        // Only lower panels crossing the launcher's right-hand column.
        if (rect.width <= 0 || rect.height <= 0 || rect.height > window.innerHeight * .6 ||
            rect.top < viewportBottom * .35 || rect.top >= viewportBottom ||
            rect.bottom <= viewportBottom * .5 || rect.right < viewportRight - 66 || rect.left >= viewportRight) return;
        top = Math.min(top, rect.top);
        if (node.getAnimations().some(function (animation) { return animation.playState === 'running'; })) animating = true;
      });
      setOffset('--cb-chat-bottom', Math.ceil(window.innerHeight - top + 12));
      if (animating || changed) queuePosition();
    }

    var blockerResize = new ResizeObserver(function () { queuePosition(); });
    new MutationObserver(function (records) {
      var relevant = records.some(function (record) {
        return record.target !== root && !record.target.closest?.('.b24-widget-button-wrapper');
      });
      if (relevant) queuePosition(true);
    }).observe(document.body, {subtree: true, childList: true, attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'inert', 'aria-hidden', 'data-cb-chat-obstacle', 'data-cb-bottom-layer']});
    window.addEventListener('resize', function () { queuePosition(true); }, {passive: true});
    window.addEventListener('scroll', queuePosition, {passive: true, capture: true});
    document.addEventListener('transitionrun', function () { queuePosition(); }, true);
    document.addEventListener('transitionend', function () { queuePosition(); }, true);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () { queuePosition(); });
      window.visualViewport.addEventListener('scroll', function () { queuePosition(); });
    }
    queuePosition(true);
  }

  // Original Couture Book Bitrix24 widget. Its launcher is rendered by Bitrix.
  var loader = 'https://cdn-ru.bitrix24.ru/b35515002/crm/site_button/loader_5_eeeif0.js';
  if (window.__cbChatLoading || window.Bitrix24Widget || document.querySelector('script[src*="/crm/site_button/loader_"]')) return;
  window.__cbChatLoading = true;
  var script = document.createElement('script');
  script.async = true;
  script.src = loader + '?' + Math.floor(Date.now() / 60000);
  document.head.appendChild(script);
})();
