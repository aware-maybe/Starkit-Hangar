# Starkit Hangar

A docking bay for the Starkit family of SillyTavern extensions. It sits at the top of SillyTavern's Extensions panel and lets you install, update, power down and uninstall these extensions straight from their GitHub links:

Selective Chat Export (https://github.com/aware-maybe/selective-chat), Preset & Chat Search (https://github.com/aware-maybe/Sillytavern-search), Mobile Text Shortcuts (https://github.com/aware-maybe/SillyTaver-Shortcuts-mobile), Mobile UI Tweaks (https://github.com/aware-maybe/Sillytavern-Ui-tweaks), Starkit Reroll Manager (https://github.com/aware-maybe/Starkit-reroll-Manager), Starkit Memory Clusters (https://github.com/aware-maybe/StarKit--Memory-Clusters) and Starkit Lorebooks (https://github.com/aware-maybe/Starkit-lorebooks).

You can also paste any other SillyTavern extension's GitHub link into the "Other ships" box and the hangar will look after that one too.

## Installing the hangar

In SillyTavern open Extensions, choose "Install extension", and paste this link:

https://github.com/aware-maybe/Starkit-Hangar

Alternatively, copy this folder into `data/<your-user>/extensions/` inside your SillyTavern folder (or `public/scripts/extensions/third-party/` to share it with every user) and reload.

## How it works

The hangar uses the same server endpoints as SillyTavern's own Install and Update buttons, so extensions it installs are ordinary SillyTavern extensions. They show up in the normal extension manager as well, and you can still update or remove them from there.

When SillyTavern loads (you can turn this off with "Check on load"), the hangar finds which of its extensions are installed, reads each one's version, reads the newest version number from GitHub, and asks git whether a newer commit exists. An extension with an update waiting gets an orange edge and an Update button, and "Update all" pulls every waiting update in one go. Starkit extensions are installed from their `main` branch, and their versions are read from it. If one is checked out on some other branch, for example because it was installed while its repository's default branch was an older one, pulling would never reach main's updates, so it shows an update and Update moves it onto main (or onto testing, while you are on testing). If that other branch has since been deleted from GitHub, git can no longer fetch anything for it, so Update reinstalls the extension from main instead; its settings are kept in SillyTavern's settings, not its folder, so nothing is lost.

Installing, updating, uninstalling and switching an extension on or off all need a page reload to take effect, so the hangar shows a "Reload now" banner once anything has changed.

Extensions are installed for your user only. An extension that an admin installed for all users is marked "All users" and can only be updated or removed from an admin account.

## Testing branch

Every Starkit extension has a `testing` branch where new things land before they reach `main`. Tap the alien at the top of the hangar seven times in a row (with no more than a second and a half between taps) to switch the hangar and every installed Starkit extension to their testing branch; after the fourth tap it counts down the taps left. Do it again to go back to main. The hangar checks out the branch in each extension's folder and pulls its latest commits, then asks you to reload. A "Testing" tag sits next to the version while you are on testing, update checks look at the testing branch, and Starkit extensions you install from the hangar come from it too. An extension without a testing branch, or one you added under Other ships, stays as it is. Extensions installed for all users can only be switched from an admin account, and switching needs a SillyTavern recent enough to change an extension's branch (its own Manage Extensions list has a branch switcher).

## Look

There are two Look dropdowns at the bottom of the hangar, and two more at the bottom of each Starkit extension's settings. "Extension panels" covers the settings panels; "Outside the panels" covers everything else, such as the search bars, the shortcut bar and the export picker. Each can be Space Age (the default, a retro '72 style with sunset stripes), Cosmic Arcade (neon mint, magenta and yellow on near-black, pixel titles with a blinking cursor, buttons that press into hard drop shadows, and faint CRT scanlines) or Classic (follows your SillyTavern theme, the way Selective Chat Export has always looked), so you can, for example, keep the panels Classic and use Cosmic Arcade only on the search bars. The fonts for both themed looks are bundled in `fonts/`, so they work offline.

The dropdowns in an extension's settings change that extension only. The dropdowns in the hangar change every Starkit extension at once and replace any choice an extension had of its own; if some extensions are set differently from the hangar, the hangar says so under the dropdown. Changes show straight away with no reload. The hangar's choice is saved in `extensionSettings.starkit.panelStyle` and `extensionSettings.starkit.style`, and each extension's own choice in `extensionSettings.starkit.ships.<id>` (`sce`, `stps`, `mts`, `srm`, `mut`, `smc` or `slb`). Each extension reads those settings by itself, so it keeps its look even without the hangar installed. Mobile UI Tweaks draws nothing outside its settings and its tweaks always keep your theme, so it only follows the panel dropdown. Starkit Memory Clusters draws everything it shows (its memory list, storylines and dates) inside its settings panel, so it only follows the panel dropdown too. Starkit Lorebooks is the same.

## Files

`index.js` holds the logic and the panel markup, `style.css` holds both looks, scoped under `.stk` so it never touches SillyTavern's own styling, and `fonts/` holds Righteous and Space Mono so the look works offline (both under the SIL Open Font License, see `fonts/OFL.txt`).
