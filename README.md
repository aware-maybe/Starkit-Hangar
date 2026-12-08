# Starkit Hangar

A docking bay for the Starkit family of SillyTavern extensions. It sits at the top of SillyTavern's Extensions panel and lets you install, update, power down and uninstall these extensions straight from their GitHub links:

Selective Chat Export (https://github.com/aware-maybe/selective-chat), Preset & Chat Search (https://github.com/aware-maybe/Sillytavern-search), Mobile Text Shortcuts (https://github.com/aware-maybe/SillyTaver-Shortcuts-mobile), Lorebook Mobile (https://github.com/aware-maybe/Sillytavern-Ui-tweaks) and Reroll Manager (https://github.com/aware-maybe/Starkit-reroll-Manager).

You can also paste any other SillyTavern extension's GitHub link into the "Other ships" box and the hangar will look after that one too.

## Installing the hangar

In SillyTavern open Extensions, choose "Install extension", and paste this link:

https://github.com/aware-maybe/Starkit-Hangar

Alternatively, copy this folder into `data/<your-user>/extensions/` inside your SillyTavern folder (or `public/scripts/extensions/third-party/` to share it with every user) and reload.

## How it works

The hangar uses the same server endpoints as SillyTavern's own Install and Update buttons, so extensions it installs are ordinary SillyTavern extensions. They show up in the normal extension manager as well, and you can still update or remove them from there.

When SillyTavern loads (you can turn this off with "Check on load"), the hangar finds which of its extensions are installed, reads each one's version, reads the newest version number from GitHub, and asks git whether a newer commit exists. An extension with an update waiting gets an orange edge and an Update button, and "Update all" pulls every waiting update in one go.

Installing, updating, uninstalling and switching an extension on or off all need a page reload to take effect, so the hangar shows a "Reload now" banner once anything has changed.

Extensions are installed for your user only. An extension that an admin installed for all users is marked "All users" and can only be updated or removed from an admin account.

## Look

There are two Look switches at the bottom of the hangar, and two more at the bottom of each Starkit extension's settings. "Extension panels" covers the settings panels; "Outside the panels" covers everything else, such as the search bars, the shortcut bar, the export picker and the reroll menus. Each can be Space Age (the default, a retro '72 style) or Classic (follows your SillyTavern theme, the way Selective Chat Export has always looked), so you can, for example, keep the panels Classic and use Space Age only on the search bars.

The switches in an extension's settings change that extension only. The switches in the hangar change every Starkit extension at once and replace any choice an extension had of its own; if some extensions are set differently from the hangar, the hangar says so under the switch. Changes show straight away with no reload. The hangar's choice is saved in `extensionSettings.starkit.panelStyle` and `extensionSettings.starkit.style`, and each extension's own choice in `extensionSettings.starkit.ships.<id>` (`sce`, `stps`, `mts` or `srm`). Each extension reads those settings by itself, so it keeps its look even without the hangar installed. Lorebook Mobile is the exception: it only rearranges SillyTavern's own lorebook editor and always keeps your theme, so it has no Look switches and ignores them.

## Files

`index.js` holds the logic and the panel markup, `style.css` holds both looks, scoped under `.stk` so it never touches SillyTavern's own styling, and `fonts/` holds Righteous and Space Mono so the look works offline (both under the SIL Open Font License, see `fonts/OFL.txt`).
