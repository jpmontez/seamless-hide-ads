// ==UserScript==
// @name         Seamless / GrubHub Ad Hider
// @namespace    https://github.com/jpmontez/seamless-hide-ads
// @version      1.0.0
// @description  Hides sponsored/ad restaurant listings on Seamless and GrubHub
// @author       Julian Montez
// @license      MIT
// @homepageURL  https://github.com/jpmontez/seamless-hide-ads
// @supportURL   https://github.com/jpmontez/seamless-hide-ads/issues
// @updateURL    https://raw.githubusercontent.com/jpmontez/seamless-hide-ads/main/seamless-hide-ads.user.js
// @downloadURL  https://raw.githubusercontent.com/jpmontez/seamless-hide-ads/main/seamless-hide-ads.user.js
// @icon         https://www.google.com/s2/favicons?sz=64&domain=seamless.com
// @match        *://www.seamless.com/*
// @match        *://seamless.com/*
// @match        *://www.grubhub.com/*
// @match        *://grubhub.com/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const DEBOUNCE_MS    = 250;
    const POLL_INTERVAL  = 300;
    const MAX_WAIT_MS    = 15000;

    let debounceTimer;
    let lastUrl = location.href;

    // Poll for selector before acting — more reliable than a fixed setTimeout
    // on an SPA where content arrives asynchronously after navigation.
    function waitForElement(selector, callback, interval = POLL_INTERVAL, maxWait = MAX_WAIT_MS) {
        const start = Date.now();
        const timer = setInterval(() => {
            const el = document.querySelector(selector);
            if (el) {
                clearInterval(timer);
                callback(el);
            } else if (Date.now() - start > maxWait) {
                clearInterval(timer);
            }
        }, interval);
    }

    function findAdSpans() {
        return [...document.querySelectorAll('span[color="secondaryText"]')]
            .filter(el => el.textContent.trim() === 'Ad');
    }

    // Homepage carousels flag sponsored entries directly on the card root via
    // a JSON-encoded `customvars` attribute containing "sponsored":"true". This
    // is more reliable than the Ad badge: it's present on the card itself and
    // doesn't depend on a child span rendering.
    function findSponsoredCustomVarCards() {
        return [...document.querySelectorAll('[customvars*=\'"sponsored":"true"\']')];
    }

    // Walk up the DOM to find the outermost card element for a given ad badge.
    // data-testid="sponsored-result" is the actual card root on Seamless/GrubHub.
    // Falls back to <li> or <article>. Flex/grid detection is intentionally omitted:
    // it fired on intermediate elements that the site itself hides (display:none),
    // causing the ancestor walk to stop too early and return the wrong node.
    function findCardAncestor(startEl) {
        let node = startEl;
        for (let depth = 0; depth < 25; depth++) {
            node = node.parentElement;
            if (!node || node === document.body) return null;
            if (node.dataset.testid === 'sponsored-result' ||
            node.dataset.testid === 'featured-topic-cards') return node;
            const tag = node.tagName.toLowerCase();
            if (tag === 'li' || tag === 'article') return node;
        }
        return null;
    }

    // After hiding a card, check whether its parent container (e.g. a carousel
    // track) has any remaining visible children. If not, hide the entire
    // grandparent section so nav buttons and headings disappear too.
    function collapseEmptyParent(card) {
        const parent = card.parentElement;
        if (!parent) return;

        const anyVisible = [...parent.children].some(
            c => c !== card && getComputedStyle(c).display !== 'none'
        );

        if (!anyVisible) {
            const wrapper = parent.parentElement;
            if (wrapper && wrapper !== document.body) {
                wrapper.style.setProperty('display', 'none', 'important');
            }
        }
    }

    function hideAds() {
        const cards = new Set();

        findAdSpans().forEach(badge => {
            const card = findCardAncestor(badge);
            if (card) cards.add(card);
        });

        findSponsoredCustomVarCards().forEach(card => cards.add(card));

        cards.forEach(card => {
            if (card.dataset.adHidden) return;
            card.dataset.adHidden = '1';
            card.style.setProperty('display', 'none', 'important');
            collapseEmptyParent(card);
        });
    }

    function scheduleHide() {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(hideAds, DEBOUNCE_MS);
    }

    function onNavigate() {
        waitForElement('span[color="secondaryText"]', hideAds);
    }

    // Initial page load — wait for ad badges rather than using a fixed delay.
    waitForElement('span[color="secondaryText"]', hideAds);

    // Watch for DOM mutations (lazy-loaded content, carousel slides) and SPA
    // URL changes (React Router pushState navigation).
    new MutationObserver(() => {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            onNavigate();
        } else {
            scheduleHide();
        }
    }).observe(document.body, { childList: true, subtree: true });

    // Belt-and-suspenders: catch back/forward navigation via the History API.
    window.addEventListener('popstate', onNavigate);
})();
