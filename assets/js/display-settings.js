/*!
 * Website Display Settings
 * Lets visitors choose a display mode, text size and a set of reading and
 * visual aids. Settings are saved in localStorage on the visitor's device.
 *
 * How it works
 * - The chosen settings are written as attributes on <html>, for example
 *   data-wds-theme="dark", data-wds-text-size="150" and data-wds-bold-text.
 *   The --wds-text-scale custom property is set on <html> as well.
 * - Your site's CSS uses those attributes to switch its own colour variables
 *   and to scale its rem-based font size. display-settings.css handles the
 *   aids that work on any site (bold text, spacing, cursor, mask and so on).
 *
 * Load this file in the <head>, without defer, so saved settings are applied
 * before the page is painted. The dialog is wired up once the page has loaded.
 *
 * Configuration (optional), on the <script> tag:
 *   data-disable="greyscale, hide-images"   Features to switch off.
 */
(function () {
    'use strict';

    var STORAGE_KEY = 'wds-settings';
    var STORAGE_VERSION = 1;

    var THEMES = ['light', 'dark', 'high-contrast-light', 'high-contrast-dark', 'greyscale'];
    var TEXT_SIZES = [100, 125, 150, 175, 200];
    var TOGGLES = [
        'bold-text',
        'text-spacing',
        'left-align',
        'large-cursor',
        'highlight-links',
        'hide-images',
        'reading-mask',
        'focus-outline',
        'stop-animations'
    ];

    var root = document.documentElement;

    /* ------------------------------------------------------------------
       Configuration
       ------------------------------------------------------------------ */

    var script = document.currentScript ||
        document.querySelector('script[src*="display-settings"]');

    var disabled = parseList(script && script.getAttribute('data-disable'));

    function parseList(value) {
        if (!value) return [];
        return value.split(',').map(function (item) {
            return item.trim().toLowerCase();
        }).filter(Boolean);
    }

    function isEnabled(feature) {
        // Light mode is the base of every site and cannot be switched off
        return feature === 'light' || disabled.indexOf(feature) === -1;
    }

    /* ------------------------------------------------------------------
       Device preferences
       ------------------------------------------------------------------ */

    var media = {
        dark: window.matchMedia('(prefers-color-scheme: dark)'),
        contrast: window.matchMedia('(prefers-contrast: more)'),
        motion: window.matchMedia('(prefers-reduced-motion: reduce)')
    };

    /* ------------------------------------------------------------------
       Storage. "saved" only holds what the visitor has chosen: anything
       missing follows the device or the default.
       ------------------------------------------------------------------ */

    var saved = load();

    function load() {
        try {
            var data = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
            if (!data || data.v !== STORAGE_VERSION) return {};
            var clean = {};
            if (THEMES.indexOf(data.theme) > -1) clean.theme = data.theme;
            if (TEXT_SIZES.indexOf(data['text-size']) > -1) clean['text-size'] = data['text-size'];
            TOGGLES.forEach(function (name) {
                if (typeof data[name] === 'boolean') clean[name] = data[name];
            });
            return clean;
        } catch (error) {
            return {};
        }
    }

    function save() {
        try {
            if (Object.keys(saved).length === 0) {
                window.localStorage.removeItem(STORAGE_KEY);
            } else {
                var data = { v: STORAGE_VERSION };
                Object.keys(saved).forEach(function (key) { data[key] = saved[key]; });
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            }
        } catch (error) {
            // Storage blocked (private browsing, privacy settings): settings
            // still work for this page view, they just aren't remembered.
        }
    }

    /* ------------------------------------------------------------------
       Resolving settings. Each resolver takes a set of choices so the
       same logic gives both the current value and the default value.
       ------------------------------------------------------------------ */

    function deviceTheme() {
        var dark = media.dark.matches;
        var options = [];
        if (media.contrast.matches) {
            options.push(dark ? 'high-contrast-dark' : 'high-contrast-light');
        }
        if (dark) options.push('dark');
        for (var i = 0; i < options.length; i++) {
            if (isEnabled(options[i])) return options[i];
        }
        return 'light';
    }

    function resolveTheme(choices) {
        return choices.theme && isEnabled(choices.theme) ? choices.theme : deviceTheme();
    }

    function resolveTextSize(choices) {
        return choices['text-size'] && isEnabled('text-size') ? choices['text-size'] : 100;
    }

    function resolveToggle(choices, name) {
        if (!isEnabled(name)) return false;
        if (typeof choices[name] === 'boolean') return choices[name];
        if (name === 'stop-animations') return media.motion.matches;
        return false;
    }

    function current() {
        var settings = { theme: resolveTheme(saved), 'text-size': resolveTextSize(saved) };
        TOGGLES.forEach(function (name) { settings[name] = resolveToggle(saved, name); });
        return settings;
    }

    function defaults() {
        var settings = { theme: resolveTheme({}), 'text-size': 100 };
        TOGGLES.forEach(function (name) { settings[name] = resolveToggle({}, name); });
        return settings;
    }

    /* ------------------------------------------------------------------
       Applying settings to <html>. Runs straight away, in the <head>.
       ------------------------------------------------------------------ */

    function apply() {
        var settings = current();

        root.setAttribute('data-wds-theme', settings.theme);
        root.setAttribute('data-wds-text-size', String(settings['text-size']));
        root.style.setProperty('--wds-text-scale', String(settings['text-size'] / 100));

        TOGGLES.forEach(function (name) {
            if (settings[name]) {
                root.setAttribute('data-wds-' + name, '');
            } else {
                root.removeAttribute('data-wds-' + name);
            }
        });

        if (ui.ready) {
            syncControls(settings);
            syncOpeners(settings);
            setImages(settings['hide-images']);
            setMask(settings['reading-mask']);
        }
    }

    function listen(query, handler) {
        if (query.addEventListener) {
            query.addEventListener('change', handler);
        } else if (query.addListener) {
            query.addListener(handler);
        }
    }

    listen(media.dark, apply);
    listen(media.contrast, apply);
    listen(media.motion, apply);

    var ui = { ready: false };

    apply();

    /* ------------------------------------------------------------------
       Dialog and controls
       ------------------------------------------------------------------ */

    function init() {
        var dialog = document.getElementById('wds-dialog') || document.querySelector('.wds-dialog');
        if (!dialog) return; // No dialog on this page: saved settings still apply

        ui.dialog = dialog;
        ui.openers = toArray(document.querySelectorAll('[data-wds-open]'));
        ui.text = {
            active: dialog.getAttribute('data-wds-active-text') || 'Settings in use:',
            image: dialog.getAttribute('data-wds-image-text') || 'Image:',
            reset: dialog.getAttribute('data-wds-reset-text') || 'All settings have been reset.'
        };

        removeDisabledFeatures(dialog);

        // The dialog and backdrop live at the end of <body>, so the rest of
        // the page can be hidden from assistive technology while it's open.
        ui.backdrop = document.createElement('div');
        ui.backdrop.className = 'wds-backdrop';
        ui.backdrop.hidden = true;
        document.body.appendChild(ui.backdrop);
        document.body.appendChild(dialog);
        dialog.hidden = true;
        if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');

        // Hidden element that describes the active settings to screen readers
        ui.description = document.createElement('span');
        ui.description.id = 'wds-active-settings';
        ui.description.hidden = true;
        document.body.appendChild(ui.description);

        ui.themeInputs = toArray(dialog.querySelectorAll('input[name="wds-theme"]'));
        ui.toggleInputs = toArray(dialog.querySelectorAll('input[data-wds-setting]'));
        ui.sizeDown = dialog.querySelector('[data-wds-text-size-step="-1"]');
        ui.sizeUp = dialog.querySelector('[data-wds-text-size-step="1"]');
        ui.sizeValue = dialog.querySelector('[data-wds-text-size-value]');
        ui.sizeLabel = dialog.querySelector('[data-wds-text-size-label]');
        ui.status = dialog.querySelector('[data-wds-status]');

        // Live region for screen readers only. It tells them the new text
        // size, which sighted users can already see next to the buttons.
        // It sits inside the dialog, because the rest of the page is hidden
        // from assistive technology while the dialog is open.
        ui.srStatus = document.createElement('span');
        ui.srStatus.className = 'wds-sr';
        ui.srStatus.setAttribute('role', 'status');
        dialog.appendChild(ui.srStatus);

        ui.themeInputs.forEach(function (input) {
            input.addEventListener('change', function () {
                if (!input.checked) return;
                saved.theme = input.value;
                save();
                apply();
            });
        });

        ui.toggleInputs.forEach(function (input) {
            input.addEventListener('change', function () {
                saved[input.getAttribute('data-wds-setting')] = input.checked;
                save();
                apply();
            });
        });

        [ui.sizeDown, ui.sizeUp].forEach(function (button) {
            if (!button) return;
            button.addEventListener('click', function () {
                stepTextSize(Number(button.getAttribute('data-wds-text-size-step')));
            });
        });

        toArray(dialog.querySelectorAll('[data-wds-reset]')).forEach(function (button) {
            button.addEventListener('click', reset);
        });

        toArray(dialog.querySelectorAll('[data-wds-close]')).forEach(function (button) {
            button.addEventListener('click', close);
        });

        ui.backdrop.addEventListener('click', close);

        ui.openers.forEach(function (opener) {
            opener.addEventListener('click', function (event) {
                event.preventDefault();
                open(opener);
            });
        });

        ui.ready = true;
        apply();
    }

    function removeDisabledFeatures(dialog) {
        toArray(dialog.querySelectorAll('[data-wds-feature]')).forEach(function (element) {
            if (!isEnabled(element.getAttribute('data-wds-feature'))) {
                element.parentNode.removeChild(element);
            }
        });
        // Remove groups left with nothing to choose from
        toArray(dialog.querySelectorAll('[data-wds-group]')).forEach(function (group) {
            var minimum = group.getAttribute('data-wds-group') === 'display-mode' ? 2 : 1;
            if (group.querySelectorAll('input, button').length < minimum) {
                group.parentNode.removeChild(group);
            }
        });
    }

    function stepTextSize(step) {
        var index = TEXT_SIZES.indexOf(resolveTextSize(saved)) + step;
        if (index < 0 || index >= TEXT_SIZES.length) return;
        saved['text-size'] = TEXT_SIZES[index];
        save();
        apply();
        announce(labelText(ui.sizeLabel) + ' ' + TEXT_SIZES[index] + '%', ui.srStatus);
    }

    function reset() {
        saved = {};
        save();
        apply();
        announce(ui.text.reset, ui.status);
    }

    function syncControls(settings) {
        ui.themeInputs.forEach(function (input) {
            input.checked = input.value === settings.theme;
        });

        ui.toggleInputs.forEach(function (input) {
            input.checked = !!settings[input.getAttribute('data-wds-setting')];
        });

        var size = settings['text-size'];
        if (ui.sizeValue) ui.sizeValue.textContent = size + '%';
        // aria-disabled rather than disabled, so focus isn't lost at the limits
        if (ui.sizeDown) ui.sizeDown.setAttribute('aria-disabled', String(size === TEXT_SIZES[0]));
        if (ui.sizeUp) ui.sizeUp.setAttribute('aria-disabled', String(size === TEXT_SIZES[TEXT_SIZES.length - 1]));
    }

    /* Marks the open buttons when any setting differs from the default and
       lists those settings in their accessible description. */
    function syncOpeners(settings) {
        var base = defaults();
        var active = [];

        if (settings.theme !== base.theme) {
            var themeInput = find(ui.themeInputs, function (input) { return input.value === settings.theme; });
            if (themeInput) active.push(labelText(themeInput));
        }

        if (settings['text-size'] !== base['text-size']) {
            active.push(labelText(ui.sizeLabel) + ' ' + settings['text-size'] + '%');
        }

        ui.toggleInputs.forEach(function (input) {
            var name = input.getAttribute('data-wds-setting');
            if (settings[name] !== base[name]) {
                active.push(labelText(input) + (settings[name] ? '' : ' (off)'));
            }
        });

        ui.description.textContent = active.length ? ui.text.active + ' ' + active.join(', ') + '.' : '';

        ui.openers.forEach(function (opener) {
            var ids = (opener.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (id) {
                return id && id !== ui.description.id;
            });
            if (active.length) {
                opener.setAttribute('data-wds-active', '');
                ids.push(ui.description.id);
            } else {
                opener.removeAttribute('data-wds-active');
            }
            if (ids.length) {
                opener.setAttribute('aria-describedby', ids.join(' '));
            } else {
                opener.removeAttribute('aria-describedby');
            }
        });
    }

    function labelText(element) {
        if (!element) return '';
        var label = element.labels && element.labels[0];
        var source = label ? (label.querySelector('[data-wds-label]') || label) : element;
        return source.textContent.replace(/\s+/g, ' ').trim();
    }

    // Sends a message to one live region and clears the other, so an old
    // message never lingers after a newer one.
    function announce(message, region) {
        [ui.status, ui.srStatus].forEach(function (element) {
            if (element) element.textContent = '';
        });
        if (!region) return;
        // Cleared first, so the same message is announced again if repeated
        window.setTimeout(function () { region.textContent = message; }, 100);
    }

    /* ------------------------------------------------------------------
       Modal behaviour: focus trap, Escape, background hidden from
       assistive technology, focus returned to the opener on close.
       ------------------------------------------------------------------ */

    var hiddenSiblings = [];
    var lastOpener = null;

    function open(opener) {
        if (!ui.ready || !ui.dialog.hidden) return;
        lastOpener = opener || document.activeElement;

        ui.backdrop.hidden = false;
        ui.dialog.hidden = false;
        root.setAttribute('data-wds-dialog-open', '');

        toArray(document.body.children).forEach(function (element) {
            if (element === ui.dialog || element === ui.backdrop || element.hasAttribute('aria-hidden')) return;
            element.setAttribute('aria-hidden', 'true');
            hiddenSiblings.push(element);
        });

        if (ui.status) ui.status.textContent = '';
        ui.dialog.focus();

        document.addEventListener('keydown', onKeydown, true);
        document.addEventListener('focusin', onFocusIn, true);
    }

    function close() {
        if (!ui.ready || ui.dialog.hidden) return;

        ui.dialog.hidden = true;
        ui.backdrop.hidden = true;
        root.removeAttribute('data-wds-dialog-open');

        hiddenSiblings.forEach(function (element) { element.removeAttribute('aria-hidden'); });
        hiddenSiblings = [];

        document.removeEventListener('keydown', onKeydown, true);
        document.removeEventListener('focusin', onFocusIn, true);

        if (lastOpener && document.body.contains(lastOpener)) lastOpener.focus();
    }

    function onKeydown(event) {
        if (event.key === 'Escape' || event.key === 'Esc') {
            event.preventDefault();
            close();
            return;
        }
        if (event.key !== 'Tab') return;

        var items = tabbable();
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        var active = document.activeElement;

        if (event.shiftKey && (active === first || active === ui.dialog)) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && active === last) {
            event.preventDefault();
            first.focus();
        }
    }

    function onFocusIn(event) {
        if (!ui.dialog.contains(event.target)) ui.dialog.focus();
    }

    function tabbable() {
        var selector = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
        return toArray(ui.dialog.querySelectorAll(selector)).filter(function (element) {
            if (element.disabled || element.offsetParent === null) return false;
            // In a radio group only the checked radio is a Tab stop
            if (element.type === 'radio' && !element.checked) {
                return !ui.dialog.querySelector('input[type="radio"][name="' + element.name + '"]:checked');
            }
            return true;
        });
    }

    /* ------------------------------------------------------------------
       Hide images: images are hidden by CSS; their alt text is shown in
       their place. Images with empty alt (decorative) are simply hidden.
       ------------------------------------------------------------------ */

    var imageObserver = null;

    function setImages(on) {
        if (on) {
            processImages(document.body);
            if (!imageObserver && window.MutationObserver) {
                imageObserver = new MutationObserver(function (records) {
                    records.forEach(function (record) {
                        toArray(record.addedNodes).forEach(function (node) {
                            if (node.nodeType === 1) processImages(node);
                        });
                    });
                });
                imageObserver.observe(document.body, { childList: true, subtree: true });
            }
        } else {
            if (imageObserver) {
                imageObserver.disconnect();
                imageObserver = null;
            }
            toArray(document.querySelectorAll('.wds-alt-text')).forEach(function (element) {
                element.parentNode.removeChild(element);
            });
            toArray(document.querySelectorAll('[data-wds-alt-done]')).forEach(function (element) {
                element.removeAttribute('data-wds-alt-done');
            });
        }
    }

    function processImages(scope) {
        var images = toArray(scope.querySelectorAll('img, svg[role="img"]'));
        if (scope.matches && scope.matches('img, svg[role="img"]')) images.push(scope);

        images.forEach(function (image) {
            if (image.hasAttribute('data-wds-alt-done') || ui.dialog.contains(image)) return;
            image.setAttribute('data-wds-alt-done', '');

            var text = alternativeText(image);
            if (!text) return;

            var replacement = document.createElement('span');
            replacement.className = 'wds-alt-text';
            var label = document.createElement('span');
            label.className = 'wds-alt-text__label';
            label.textContent = ui.text.image;
            replacement.appendChild(label);
            replacement.appendChild(document.createTextNode(' ' + text));

            // Place the text after <picture> rather than inside it
            var anchor = image.parentNode && image.parentNode.nodeName === 'PICTURE' ? image.parentNode : image;
            anchor.parentNode.insertBefore(replacement, anchor.nextSibling);
        });
    }

    function alternativeText(image) {
        var role = image.getAttribute('role');
        if (role === 'presentation' || role === 'none' || image.getAttribute('aria-hidden') === 'true') return '';
        if (image.nodeName === 'IMG') return (image.getAttribute('alt') || '').trim();
        var title = image.querySelector('title');
        return (image.getAttribute('aria-label') || (title && title.textContent) || '').trim();
    }

    /* ------------------------------------------------------------------
       Reading mask: dims the page above and below a clear band that
       follows the mouse, touch and keyboard focus.
       ------------------------------------------------------------------ */

    var mask = null;
    var maskY = 0;
    var maskFrame = 0;

    function setMask(on) {
        if (on && !mask) {
            mask = document.createElement('div');
            mask.className = 'wds-mask';
            mask.setAttribute('aria-hidden', 'true');
            mask.innerHTML = '<div class="wds-mask__top"></div><div class="wds-mask__bottom"></div>';
            document.body.appendChild(mask);
            moveMask(window.innerHeight * 0.4);
            document.addEventListener('pointermove', onPointerMove, { passive: true });
            document.addEventListener('touchstart', onTouch, { passive: true });
            document.addEventListener('touchmove', onTouch, { passive: true });
            document.addEventListener('focusin', onMaskFocus);
        } else if (!on && mask) {
            document.removeEventListener('pointermove', onPointerMove);
            document.removeEventListener('touchstart', onTouch);
            document.removeEventListener('touchmove', onTouch);
            document.removeEventListener('focusin', onMaskFocus);
            if (maskFrame) window.cancelAnimationFrame(maskFrame);
            maskFrame = 0;
            mask.parentNode.removeChild(mask);
            mask = null;
        }
    }

    function moveMask(y) {
        maskY = y;
        if (maskFrame) return;
        // At most one update per frame, however often the pointer moves
        maskFrame = window.requestAnimationFrame(function () {
            maskFrame = 0;
            if (mask) mask.style.setProperty('--wds-mask-y', Math.round(maskY) + 'px');
        });
    }

    function onPointerMove(event) {
        if (event.pointerType !== 'touch') moveMask(event.clientY);
    }

    function onTouch(event) {
        if (event.touches && event.touches[0]) moveMask(event.touches[0].clientY);
    }

    function onMaskFocus(event) {
        var target = event.target;
        if (!target || !target.getBoundingClientRect || target === ui.dialog) return;
        var rect = target.getBoundingClientRect();
        moveMask(rect.top + rect.height / 2);
    }

    /* ------------------------------------------------------------------
       Helpers and public API
       ------------------------------------------------------------------ */

    function toArray(list) {
        return Array.prototype.slice.call(list);
    }

    function find(list, test) {
        for (var i = 0; i < list.length; i++) {
            if (test(list[i])) return list[i];
        }
        return null;
    }

    window.WebsiteDisplaySettings = {
        open: function () { open(document.activeElement); },
        close: close,
        reset: function () { if (ui.ready) { reset(); } else { saved = {}; save(); apply(); } },
        settings: current
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
