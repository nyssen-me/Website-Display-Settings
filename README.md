# Website Display Settings

A lightweight tool that lets visitors change how a website looks: dark or high-contrast colours, larger text, more spacing and a set of reading and visual aids. Site owners can restyle it with CSS and switch off any feature they don't need.

It has no dependencies, makes no network requests and keeps every setting on the visitor's own device. It is fully keyboard accessible and works with screen readers.

Try the [live demo](https://nyssen.me/tools/website-display-settings/). Its source, [index.html](index.html), is a complete example to copy from, and [USER-GUIDE.md](USER-GUIDE.md) is documentation you can give to visitors.

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [What your site needs to do](#what-your-site-needs-to-do)
- [Switching features off](#switching-features-off)
- [Translating](#translating)
- [Customising the look](#customising-the-look)
- [How it works](#how-it-works)
- [Keyboard and screen readers](#keyboard-and-screen-readers)
- [Browser support](#browser-support)
- [Performance](#performance)
- [Who benefits?](#who-benefits)
- [Important notes](#important-notes)
- [File structure](#file-structure)
- [Licence](#licence)

## Features

### Display modes

- **Light**: the site's normal colours.
- **Dark**: light text on a dark background, which can reduce eye strain.
- **High contrast light**: black text on a white background.
- **High contrast dark**: white text on a black background, with yellow links.
- **Greyscale**: removes all colour from the page.

On a first visit, the mode follows the device's settings:

| Device setting | Mode |
|---|---|
| `prefers-contrast: more` and `prefers-color-scheme: dark` | High contrast dark |
| `prefers-contrast: more` | High contrast light |
| `prefers-color-scheme: dark` | Dark |
| Anything else | Light |

Until the visitor picks a mode, it keeps following the device, so it updates if they change their device settings.

### Text

- **Text size**: − and + buttons in steps of 25%, from 100% to 200%.
- **Bold text**: makes all text bold.
- **Text spacing**: applies the spacing from WCAG 1.4.12: line height 1.5, paragraph spacing twice the font size, letter spacing 0.12em and word spacing 0.16em.
- **Left-align text**: removes justified and centred text (in right-to-left languages, text is aligned to the right instead).

### Visual aids

- **Large cursor**: a mouse pointer about three times the usual size, with arrow, hand and text versions.
- **Highlight links**: gives every link a yellow background and an underline.
- **Hide images**: hides images and shows their alt text in their place. Decorative images, with an empty alt, are simply hidden.
- **Reading mask**: dims the page except for a clear band that follows the mouse, touch or keyboard focus.
- **Focus outline**: a thick, two-tone outline around the element that has keyboard focus, visible on light and dark backgrounds.
- **Stop animations**: CSS animations jump to their end state, transitions are instant and smooth scrolling is turned off. It is on by default when the device has `prefers-reduced-motion: reduce` set.

### Also

- **Reset all settings**: returns everything to the defaults, which follow the device again.
- **Saved automatically**: settings are stored in localStorage on the visitor's device.
- **Shows what's active**: a marker appears on the open button when any setting differs from the default, and the button's accessible description lists those settings.
- **Configurable**: switch off any feature you don't want.

## Quick start

### 1. Copy the files

Copy these two files into your site:

```
assets/css/display-settings.css
assets/js/display-settings.js
```

### 2. Link them in the `<head>`

```html
<link rel="stylesheet" href="assets/css/display-settings.css">
<script src="assets/js/display-settings.js"></script>
```

Load the script in the `<head>` **without** `defer` or `async`. It applies saved settings before the page is painted, so a visitor who chose dark mode doesn't see a flash of light mode first. The script is small and does nothing else until the page has loaded.

### 3. Add the open button

Put it wherever suits your site, typically in the header:

```html
<button type="button" class="wds-toggle" aria-haspopup="dialog" aria-controls="wds-dialog" data-wds-open>
    <svg viewBox="-2 -4 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M9 12V1a1 1 0 1 1 2 0v11h1a1 1 0 0 1 0 2h-1v1a1 1 0 0 1-2 0v-1H8a1 1 0 0 1 0-2zm7-10V1a1 1 0 0 1 2 0v1h1a1 1 0 0 1 0 2h-1v11a1 1 0 0 1-2 0V4h-1a1 1 0 0 1 0-2zM4 5h1a1 1 0 1 1 0 2H4v8a1 1 0 0 1-2 0V7H1a1 1 0 1 1 0-2h1V1a1 1 0 1 1 2 0z"/></svg>
    <span>Display settings</span>
</button>
```

The visible text is the button's accessible name, so don't add an `aria-label` that says something different (WCAG 2.5.3 Label in Name).

Any element with `data-wds-open` opens the dialog, so you can have more than one, for example one in the header and one in the footer.

### 4. Add the dialog

Copy the block between the `Display settings: dialog` comment and the end of the dialog in [index.html](index.html), and paste it once per page, ideally just before `</body>`. The script moves it to the end of `<body>` anyway, so the rest of the page can be hidden from screen readers while the dialog is open.

The dialog is made of a few kinds of control. To remove a feature, delete its block, or use [`data-disable`](#switching-features-off).

A display mode:

```html
<label class="wds-mode" data-wds-feature="dark">
    <input type="radio" name="wds-theme" value="dark">
    <span class="wds-mode__card"><span class="wds-swatch wds-swatch--dark" aria-hidden="true">Aa</span><span class="wds-mode__name" data-wds-label>Dark</span></span>
</label>
```

An on/off setting:

```html
<div class="wds-switch" data-wds-feature="bold-text">
    <input type="checkbox" id="wds-bold-text" data-wds-setting="bold-text" aria-describedby="wds-bold-text-hint">
    <label for="wds-bold-text">Bold text</label>
    <span class="wds-switch__track" aria-hidden="true"></span>
    <p class="wds-switch__hint" id="wds-bold-text-hint">Makes all text heavier.</p>
</div>
```

### 5. Make your CSS respond

See the next section. Without this step the aids work, but display modes and text size won't change your site.

## What your site needs to do

The tool doesn't recolour or resize your site itself, because only your own CSS can do that well. Instead, it tells your CSS what the visitor chose, through attributes on `<html>`.

### Colours: a value for each display mode

Define your colours as CSS custom properties, then give them a value for each mode:

```css
/* Light, and the base for greyscale */
:root {
    --bg: #f6f5f2;
    --text: #16161d;
    --link: #3d3dc8;
    color-scheme: light;
}

html[data-wds-theme="dark"] {
    --bg: #121218;
    --text: #f2f1ee;
    --link: #a5a5ff;
    color-scheme: dark;
}

html[data-wds-theme="high-contrast-light"] {
    --bg: #ffffff;
    --text: #000000;
    --link: #00008b;
    color-scheme: light;
}

html[data-wds-theme="high-contrast-dark"] {
    --bg: #000000;
    --text: #ffffff;
    --link: #ffe14d;
    color-scheme: dark;
}

body {
    background: var(--bg);
    color: var(--text);
}
```

Then use only the variables in the rest of your CSS. Greyscale needs nothing from you: the tool applies a greyscale filter to your light colours.

`data-wds-theme` is always set, even before the visitor chooses (it then reflects their device), so you don't need `prefers-color-scheme` media queries as well.

Check the contrast of every mode. High contrast modes should aim for WCAG AAA (7:1) for text.

### Text size: rem, not px

Multiply your root font size by `--wds-text-scale`, which goes from 1 to 2:

```css
html {
    font-size: calc(100% * var(--wds-text-scale, 1));
}
```

Then size all text, and ideally spacing and layout, in `rem` or `em`. **This is a requirement:** text set in `px` won't scale. A properly built website shouldn't use `px` for text anyway, because it also overrides the visitor's own browser font size setting.

If your site uses the 62.5% technique, keep it:

```css
html {
    font-size: calc(62.5% * var(--wds-text-scale, 1));
}

:root {
    --wds-font-size: 1.6rem; /* So the tool itself isn't sized at 10px */
}
```

### Optional: fine-tuning for other settings

Every setting is available as an attribute on `<html>`, so you can adjust anything that needs it:

```css
/* Example: hide a decorative animated background when animations are stopped */
html[data-wds-stop-animations] .hero-video { display: none; }
```

## Switching features off

Add `data-disable` to the script tag, with a comma-separated list of features:

```html
<script src="assets/js/display-settings.js" data-disable="greyscale, hide-images"></script>
```

The features are removed from the dialog and never applied, even if a visitor saved them earlier.

| Name | Feature |
|---|---|
| `dark` | Dark mode |
| `high-contrast-light` | High contrast light mode |
| `high-contrast-dark` | High contrast dark mode |
| `greyscale` | Greyscale mode |
| `text-size` | Text size buttons |
| `bold-text` | Bold text |
| `text-spacing` | Text spacing |
| `left-align` | Left-align text |
| `large-cursor` | Large cursor |
| `highlight-links` | Highlight links |
| `hide-images` | Hide images |
| `reading-mask` | Reading mask |
| `focus-outline` | Focus outline |
| `stop-animations` | Stop animations |

Light mode can't be switched off. If your site has no dark theme, disable `dark` and `high-contrast-dark`, and the tool won't follow a dark device setting. A group with nothing left in it is removed.

## Translating

All the text visitors see is in the HTML you pasted, so translate it there. Keep `lang` on your `<html>` element correct.

The script builds three messages itself. Set them with attributes on the dialog:

```html
<div class="wds-dialog" id="wds-dialog" ...
     data-wds-active-text="Settings in use:"
     data-wds-image-text="Image:"
     data-wds-reset-text="All settings have been reset.">
```

| Attribute | Used for |
|---|---|
| `data-wds-active-text` | Start of the open button's description, followed by the active settings, such as "Settings in use: Dark, Text size 150%." |
| `data-wds-image-text` | Label before alt text when images are hidden, such as "Image: A sunset over the hills" |
| `data-wds-reset-text` | Announced to screen readers after a reset |

Setting names in the description and the "Text size" announcement are taken from the labels in your HTML, so they're translated along with it.

## Customising the look

Everything in the tool uses CSS custom properties prefixed `--wds-`. Override them in your own stylesheet, loaded after `display-settings.css`:

```css
:root {
    --wds-accent: #0b6e4f;
    --wds-focus: #0b6e4f;
    --wds-radius: 8px;
}

html[data-wds-theme="dark"] {
    --wds-accent: #7fd8b4;
    --wds-focus: #7fd8b4;
}
```

| Property | Use |
|---|---|
| `--wds-font-size` | Base size of the tool. Everything in it is sized in `em` from this. Default `1rem`. |
| `--wds-font` | Font family |
| `--wds-bg`, `--wds-surface`, `--wds-surface-2` | Dialog background, cards, hover background |
| `--wds-text`, `--wds-muted` | Text and secondary text |
| `--wds-border`, `--wds-border-strong` | Dividers, and borders of controls |
| `--wds-accent`, `--wds-accent-text` | Active marker on the open button |
| `--wds-focus` | Focus outline inside the tool |
| `--wds-backdrop` | Colour over the page while the dialog is open. Default `transparent`, so visitors can see their changes. Set a colour, such as `rgba(22, 22, 29, 0.25)`, to dim the page. |
| `--wds-shadow`, `--wds-radius` | Dialog shadow and corner radius |
| `--wds-panel-width` | Width of the dialog. Default `26em`. |
| `--wds-z-index` | Stacking order of the dialog. The reading mask sits just below it. |
| `--wds-link-bg`, `--wds-link-text` | Highlight links colours |
| `--wds-focus-ring`, `--wds-focus-halo` | Focus outline aid: the outline and the halo around it |
| `--wds-mask-colour`, `--wds-mask-band`, `--wds-mask-edge` | Reading mask: dimmed area, height of the clear band, lines at its edges |

Each display mode has its own values, set with the same `html[data-wds-theme="…"]` selectors your site uses. For deeper changes, edit `display-settings.css` directly: it's plain, commented CSS with no build step.

## How it works

The script runs in the `<head>`, reads the saved settings and writes them to `<html>`:

| Attribute or property | Values |
|---|---|
| `data-wds-theme` | `light`, `dark`, `high-contrast-light`, `high-contrast-dark`, `greyscale` |
| `data-wds-text-size` | `100`, `125`, `150`, `175`, `200` |
| `--wds-text-scale` (inline style) | `1` to `2` |
| `data-wds-bold-text`, `data-wds-text-spacing`, `data-wds-left-align`, `data-wds-large-cursor`, `data-wds-highlight-links`, `data-wds-hide-images`, `data-wds-reading-mask`, `data-wds-focus-outline`, `data-wds-stop-animations` | Present when on |

Once the page has loaded, it wires up the dialog. While the dialog is open, `<html>` also has a `data-wds-dialog-open` attribute. The open button uses it to show as "on", and you can use it to style anything else on the page, such as `html[data-wds-dialog-open] .my-button { … }`. Hide images and the reading mask also need a little JavaScript: the first inserts alt text next to images (including images added to the page later), the second moves the mask with the pointer, touch or focus, at most once per animation frame.

Settings are stored under the `wds-settings` key, for example `{"v":1,"theme":"dark","text-size":150}`. Only the visitor's own choices are saved, so anything they haven't changed keeps following the device. If storage is blocked, as in some private browsing modes, the settings still work but aren't remembered.

### JavaScript API

Optional, for your own controls or scripts:

```js
WebsiteDisplaySettings.open();     // Open the dialog
WebsiteDisplaySettings.close();    // Close it
WebsiteDisplaySettings.reset();    // Reset all settings
WebsiteDisplaySettings.settings(); // Current settings, e.g. { theme: "dark", "text-size": 150, ... }
```

## Keyboard and screen readers

The dialog is a modal dialog:

- Opening it moves focus to the dialog, and its title is announced.
- Tab and Shift+Tab move between controls and stay inside the dialog.
- Escape, the Close button or a click outside the dialog closes it, and focus returns to the button that opened it.
- While it's open, the rest of the page is hidden from screen readers.

| Key | Action |
|---|---|
| Tab / Shift+Tab | Next / previous group or control |
| Arrow keys | Choose a display mode |
| Space | Turn a setting on or off |
| Enter or Space | Press a button |
| Escape | Close the dialog |

Display modes are native radio buttons and settings are native checkboxes, so they behave as every browser and screen reader expects. Text size changes and resets are announced through a status message. Controls have a target size of at least 44 by 44 pixels.

The tool respects Windows High Contrast (forced colours) mode and isn't printed.

## Browser support

Works on all modern browsers:

- Chrome 80+
- Firefox 74+
- Safari 14+
- Edge 80+
- Opera 67+

Mobile:

- iOS 14+
- Android (Chrome 80+)

In practice, any browser version released since late 2020. For that reason the dialog doesn't use the native `<dialog>` element, which Safari and Firefox only supported from 2022. In older browsers, the focus outline aid also shows on mouse clicks, because they can't tell keyboard focus apart.

Known limits:

- **Large cursor**: browsers don't show custom cursors on touch screens, and ignore cursors larger than 128 pixels.
- **Hide images**: hides `<img>` and `<svg role="img">`. Images set as CSS backgrounds aren't hidden.
- **Stop animations**: stops CSS animations and transitions. It can't pause videos, animated GIFs or animations driven by JavaScript, so honour `data-wds-stop-animations` and `prefers-reduced-motion` in your own scripts.

## Performance

- No dependencies and no network requests.
- About 11KB gzipped in total (CSS 5KB, JavaScript 6KB), unminified and fully commented. Minifying would reduce it further, but isn't needed.
- The reading mask moves with CSS transforms, at most once per frame, for smooth 60 FPS movement.
- Under 250 bytes of localStorage.

## Who benefits?

The settings may help people with:

- **Low vision**: high contrast, dark mode, larger text, bold text, large cursor, highlight links, focus outline.
- **Dyslexia**: reading mask (often the most helpful), text spacing, left-align text, larger text, bold text.
- **ADHD**: reading mask, stop animations, hide images, greyscale.
- **Autism and sensory sensitivity**: greyscale, stop animations, hide images, dark mode.
- **Light sensitivity, photophobia and migraine**: dark mode, high contrast dark, greyscale, reading mask.
- **Vestibular disorders and epilepsy**: stop animations.
- **Motor impairments**: large cursor, focus outline, highlight links, larger text. Every setting can be used with a keyboard.
- **Cognitive disabilities**: reading mask, text spacing, hide images, highlight links, stop animations.
- **Colour blindness**: highlight links and high contrast, which don't rely on colour. Greyscale doesn't help here: it removes the colour differences instead of making them clearer.
- **Age-related vision changes**: larger text, high contrast, large cursor, bold text, text spacing.
- **Fatigue and eye strain**: dark mode, reading mask, larger text, text spacing.

Everyone is different, which is the point of personal settings. The IAAP CPACC Body of Knowledge (2023) recommends, among solutions for people with cognitive disabilities, to "enable personalized settings (e.g. for layout, time management, content)".

## Important notes

### What these settings do

They give visitors **visual customisation options**: colours, text size, spacing and visual aids, so they can adapt a website to their needs and preferences.

### What they don't replace

These settings are a **supplement** to accessible design, not a replacement. They:

- don't fix accessibility issues in a website
- don't make a website WCAG compliant
- don't replace semantic HTML and accessible code

Build your website with accessibility best practices from the start. These settings simply give visitors more control over how it looks.

### Standards

The tool itself is built to WCAG 2.2 Level AA, with attention to:

- keyboard navigation and focus management
- ARIA, used only where native HTML can't do the job
- screen reader support
- colour contrast in every display mode
- semantic HTML
- text spacing and text resizing up to 200%

### Privacy

- All settings are stored on the visitor's device only.
- Nothing is collected, tracked or sent to a server.
- The settings stay completely private.

## File structure

```
Website-Display-Settings/
├── LICENSE                        MIT Licence
├── README.md                      This file
├── USER-GUIDE.md                  Documentation for visitors
├── index.html                     Demo and example implementation
├── favicon.ico                    Favicon for older browsers (16, 32 and 48 px)
├── favicon.svg                    Favicon for modern browsers
├── apple-touch-icon.png           Home screen icon for iPhone and iPad
└── assets/
    ├── css/
    │   └── display-settings.css   The tool's styles       ← copy to your site
    ├── js/
    │   └── display-settings.js    The tool's script       ← copy to your site
    └── demo/                      Demo page only
        ├── demo.css               Demo styles, including the colour and text size set-up
        ├── normalize.min.css      CSS reset
        └── demo.webp              Demo image
```

## Licence

Free to use, under the [MIT Licence](LICENSE): you can use, copy, change and share it, including in commercial projects, as long as you keep the copyright notice. This covers everything in this repository, including the demo photo.

`normalize.min.css` is by Nicolas Gallagher and Jonathan Neal, also under the MIT Licence.
