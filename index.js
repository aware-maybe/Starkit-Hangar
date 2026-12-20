/**
 * Starkit Hangar
 * A docking bay for the Starkit family of SillyTavern extensions. It installs them from
 * their GitHub links, checks for and pulls updates, turns them on and off, and can house
 * any other extension you add by GitHub link.
 *
 * It talks only to SillyTavern's own extension endpoints (the same ones the built-in
 * "Install extension" and "Update" buttons use) through SillyTavern.getContext(), so it
 * does not depend on the folder it is installed into.
 */

const MODULE = 'starkit_hangar';
const HANGAR_VERSION = '1.8.5';

/**
 * The look of every Starkit extension, saved in extensionSettings.starkit:
 *   panelStyle  the extension panels (this hangar and each extension's settings)
 *   style       everything outside them (search bars, the shortcut bar, popups)
 * Each extension also has its own two switches, saved in extensionSettings.starkit.ships.<id>,
 * which change only that extension. The hangar's switches set every extension at once: they
 * save the choice here and clear each extension's own, so all of them follow it.
 */
const LOOK_KEY = 'starkit';
const LOOKS = [
    { key: 'panelStyle', cls: 'stk-space-age-panels', arcade: 'stk-arcade-panels', label: 'Extension panels', hint: 'This hangar and every extension\'s settings' },
    { key: 'style', cls: null, arcade: null, label: 'Outside the panels', hint: 'Every extension\'s search bars, shortcut bar and popups' },
];
/** The looks to choose from. Cosmic Arcade is built on Space Age. */
const THEMES = [
    { value: 'space-age', name: 'Space Age', note: "Retro '72 sunset stripes" },
    { value: 'arcade', name: 'Cosmic Arcade', note: 'Neon, pixel type and scanlines' },
    { value: 'classic', name: 'Classic', note: 'Follows your SillyTavern theme' },
];

/** The extensions the hangar ships with. */
const CATALOG = [
    {
        url: 'https://github.com/aware-maybe/selective-chat',
        name: 'Selective Chat Export',
        blurb: 'Beam chosen messages into a .txt',
        icon: 'rocket',
        tone: 1,
    },
    {
        url: 'https://github.com/aware-maybe/Sillytavern-search',
        name: 'Preset & Chat Search',
        blurb: 'Scan presets and chat logs',
        icon: 'scope',
        tone: 2,
    },
    {
        url: 'https://github.com/aware-maybe/SillyTaver-Shortcuts-mobile',
        name: 'Mobile Text Shortcuts',
        blurb: 'Star chips above your keyboard',
        icon: 'spark',
        tone: 4,
    },
    {
        url: 'https://github.com/aware-maybe/Sillytavern-Ui-tweaks',
        name: 'Mobile UI Tweaks',
        blurb: 'Phone-friendly lorebook, chat box and thoughts',
        icon: 'book',
        tone: 3,
    },
    {
        url: 'https://github.com/aware-maybe/Starkit-reroll-Manager',
        name: 'Starkit Reroll Manager',
        blurb: 'Keep every reroll, swipe and edit',
        icon: 'versions',
        tone: 2,
    },
    {
        url: 'https://github.com/aware-maybe/StarKit--Memory-Clusters',
        name: 'Starkit Memory Clusters',
        blurb: 'Lorebook memories for each character',
        icon: 'cluster',
        tone: 1,
    },
    {
        url: 'https://github.com/aware-maybe/Starkit-lorebooks',
        name: 'Starkit Lorebooks',
        blurb: 'Many lorebooks per chat, folders, Smart recall',
        icon: 'books',
        tone: 3,
    },
];

const DEFAULT_SETTINGS = Object.freeze({
    customLinks: [],
    checkOnLoad: true,
    // Which branch of the Starkit extensions is installed: 'main' or 'testing'.
    // Tapping the alien seven times switches between them.
    channel: 'main',
});

/** Branches the alien switches between. */
const CHANNELS = { main: 'main', testing: 'testing' };
const ALIEN_TAPS = 7;
/** Taps further apart than this start the count again. */
const ALIEN_TAP_GAP_MS = 1500;
/** This extension's own folder, read from where SillyTavern loaded it. */
const HANGAR_FOLDER = (() => {
    try {
        const match = decodeURIComponent(new URL(import.meta.url).pathname).match(/\/third-party\/([^/]+)\//);
        return match ? match[1] : 'Starkit-Hangar';
    } catch {
        return 'Starkit-Hangar';
    }
})();

/* ------------------------------------------------------------------------------------------
 * Icons (from the Starkit sprite)
 * ---------------------------------------------------------------------------------------- */
const ICONS = {
    rocket: '<path d="M12 2.5c3.2 2.2 5 5.8 5 9.8L15 16H9l-2-3.7c0-4 1.8-7.6 5-9.8z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M7.2 13 4 16.5V19l4.2-2M16.8 13 20 16.5V19l-4.2-2M10 19.5l2 2.5 2-2.5"/>',
    scope: '<path d="M3.5 13.5 14 8l2.2 4.3-10.5 5.4z"/><path d="m14 8 4.5-2.3 2.2 4.3-4.5 2.3"/><path d="M10.5 15.8 8 22M11.5 15.3 14.5 22"/>',
    spark: '<path fill="currentColor" stroke="none" d="M11 2.5c.6 4.6 2.9 6.9 7.5 7.5-4.6.6-6.9 2.9-7.5 7.5-.6-4.6-2.9-6.9-7.5-7.5 4.6-.6 6.9-2.9 7.5-7.5z"/><path fill="currentColor" stroke="none" d="M19 15c.3 2 1.1 2.8 3 3-1.9.2-2.7 1-3 3-.3-2-1.1-2.8-3-3 1.9-.2 2.7-1 3-3z"/>',
    satellite: '<path d="m13 7 4 4-6 6-4-4z"/><path d="m9 5 2 2M5 9l2 2M17 13l2 2M13 17l2 2"/><path d="M15.5 4.5a4 4 0 0 1 4 4M15.5 1.5a7 7 0 0 1 7 7"/><path d="m7 17-3 3"/>',
    download: '<path d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4.5 20h15"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3.5V8h4.5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20.5V16h-4.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z"/><circle cx="7.5" cy="11.5" r="1.2"/><circle cx="10.5" cy="7.5" r="1.2"/><circle cx="15.5" cy="8" r="1.2"/>',
    versions: '<rect x="7" y="7" width="13" height="13" rx="2.5"/><path d="M4 16.5V6.5A2.5 2.5 0 0 1 6.5 4h10"/><path d="m11 12.5 2 2 3.5-3.5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 7.5h7M9 11h5"/>',
    books: '<path d="M4 4.5h4v15H4zM8 6.5h4v13H8z"/><path d="m13 7.2 3.8-1 3.7 13.3-3.8 1z"/><path d="M4 8h4M8 10h4"/>',
    cluster: '<circle cx="6" cy="7" r="2.2"/><circle cx="17.5" cy="5.5" r="2.2"/><circle cx="12" cy="13" r="2.2"/><circle cx="7" cy="19" r="2.2"/><circle cx="18.5" cy="17.5" r="2.2"/><path d="m7.6 8.6 2.8 2.8M16.2 7.2l-2.9 3.9M10.7 14.7l-2.4 2.6M14.1 13.9l2.6 2.2"/>',
    power: '<path d="M12 3v8"/><path d="M6.3 7a8 8 0 1 0 11.4 0"/>',
    github: '<path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
};

function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ICONS.satellite}</svg>`;
}

const MASCOT = `
<svg class="stk-mascot" viewBox="0 0 48 48" aria-hidden="true">
  <path class="blip-line" d="M18 14 13 5.5M30 14l5-8.5" fill="none" stroke-width="2.5" stroke-linecap="round"/>
  <circle class="blip-light" cx="13" cy="5" r="3.2"/><circle class="blip-light b2" cx="35" cy="5" r="3.2"/>
  <path class="blip-skin" d="M24 11.5c10.5 0 17 7.2 17 16.3S33.5 44 24 44 7 36.9 7 27.8 13.5 11.5 24 11.5z"/>
  <ellipse class="blip-dark" cx="17.5" cy="28" rx="4.6" ry="6.4" transform="rotate(-18 17.5 28)"/>
  <ellipse class="blip-dark" cx="30.5" cy="28" rx="4.6" ry="6.4" transform="rotate(18 30.5 28)"/>
  <circle cx="16" cy="25.3" r="1.6" fill="#fff"/><circle cx="29" cy="25.3" r="1.6" fill="#fff"/>
  <path class="blip-mouth" d="M21 37.5q3 2.2 6 0" fill="none" stroke-width="2" stroke-linecap="round"/>
</svg>`;

/* ------------------------------------------------------------------------------------------
 * Helpers
 * ---------------------------------------------------------------------------------------- */
const ctx = () => SillyTavern.getContext();

function escapeHtml(text) {
    return String(text ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function toast(kind, message, title) {
    if (window.toastr?.[kind]) {
        window.toastr[kind](message, title);
    } else {
        console.log(`[${MODULE}] ${title ?? ''} ${message}`);
    }
}

/**
 * Turns whatever the user pasted into a clean GitHub repo URL, or null if it is not one.
 * Accepts "https://github.com/owner/repo", with or without ".git", a trailing slash,
 * "/tree/branch" and so on, plus the short form "owner/repo".
 */
function normalizeRepoUrl(input) {
    let text = String(input ?? '').trim();
    if (!text) return null;
    if (/^[\w.-]+\/[\w.-]+$/.test(text)) text = `https://github.com/${text}`;
    if (!/^https?:\/\//i.test(text)) text = `https://${text}`;
    let url;
    try {
        url = new URL(text);
    } catch {
        return null;
    }
    if (!/^(www\.)?github\.com$/i.test(url.hostname)) return null;
    const [owner, repoRaw] = url.pathname.split('/').filter(Boolean);
    if (!owner || !repoRaw) return null;
    const repo = repoRaw.replace(/\.git$/i, '');
    if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) return null;
    return `https://github.com/${owner}/${repo}`;
}

/** The folder name SillyTavern clones into: the last part of the URL without ".git". */
function folderFromUrl(url) {
    return new URL(url).pathname.split('/').filter(Boolean).pop().replace(/\.git$/i, '');
}

function ownerRepoFromUrl(url) {
    const [owner, repo] = new URL(url).pathname.split('/').filter(Boolean);
    return { owner, repo: repo.replace(/\.git$/i, '') };
}

/** Compares "1.2.10" style versions. Returns >0 if a is newer, <0 if b is newer, 0 if equal or unknown. */
function compareVersions(a, b) {
    if (!a || !b) return 0;
    const pa = String(a).replace(/^v/i, '').split(/[.+-]/).map(n => parseInt(n, 10) || 0);
    const pb = String(b).replace(/^v/i, '').split(/[.+-]/).map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] ?? 0) - (pb[i] ?? 0);
        if (d) return d;
    }
    return 0;
}

async function api(path, body) {
    const response = await fetch(`/api/extensions/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: ctx().getRequestHeaders(),
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
        const text = await response.text().catch(() => '');
        const error = new Error(text || `${response.status} ${response.statusText}`);
        error.status = response.status;
        throw error;
    }
    const type = response.headers.get('content-type') || '';
    return type.includes('application/json') ? response.json() : response.text();
}

async function fetchJson(url) {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error(`${response.status}`);
    return response.json();
}

async function confirmBox(title, text) {
    const c = ctx();
    try {
        if (c.Popup?.show?.confirm) {
            return Boolean(await c.Popup.show.confirm(title, text));
        }
        if (c.callGenericPopup && c.POPUP_TYPE) {
            return Boolean(await c.callGenericPopup(`<h3>${title}</h3><p>${text}</p>`, c.POPUP_TYPE.CONFIRM));
        }
    } catch (error) {
        console.warn(`[${MODULE}] popup failed, falling back to confirm()`, error);
    }
    return window.confirm(`${title}\n\n${text}`);
}

/* ------------------------------------------------------------------------------------------
 * Settings
 * ---------------------------------------------------------------------------------------- */
function settings() {
    const all = ctx().extensionSettings;
    if (!all[MODULE] || typeof all[MODULE] !== 'object') {
        all[MODULE] = structuredClone(DEFAULT_SETTINGS);
    }
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
        if (all[MODULE][key] === undefined) all[MODULE][key] = structuredClone(value);
    }
    if (!Array.isArray(all[MODULE].customLinks)) all[MODULE].customLinks = [];
    return all[MODULE];
}

function save() {
    ctx().saveSettingsDebounced();
}

/* ------------------------------------------------------------------------------------------
 * Look (Space Age, Cosmic Arcade or Classic), shared by the whole Starkit family
 * ---------------------------------------------------------------------------------------- */
function getLook(key) {
    const saved = ctx().extensionSettings?.[LOOK_KEY] ?? {};
    // Before there were two switches, "style" set both; the panels follow it until set on their own.
    const value = key === 'panelStyle' ? (saved.panelStyle ?? saved.style) : saved.style;
    return normalizeLook(value);
}

function normalizeLook(value) {
    return value === 'classic' || value === 'arcade' ? value : 'space-age';
}

/** True when an extension has its own choice for this switch that differs from the hangar's. */
function lookDiffers(key) {
    const ships = ctx().extensionSettings?.[LOOK_KEY]?.ships;
    if (!ships || typeof ships !== 'object') return false;
    const current = getLook(key);
    return Object.values(ships).some(own => own && own[key] && own[key] !== current);
}

/** Puts the hangar's own look on <body>. Each extension puts its own classes there itself. */
function applyLook() {
    for (const look of LOOKS) {
        const value = getLook(look.key);
        if (look.cls) document.body.classList.toggle(look.cls, value !== 'classic');
        if (look.arcade) document.body.classList.toggle(look.arcade, value === 'arcade');
    }
}

function setLook(key, value) {
    const all = ctx().extensionSettings;
    if (!all[LOOK_KEY] || typeof all[LOOK_KEY] !== 'object') all[LOOK_KEY] = {};
    all[LOOK_KEY][key] = normalizeLook(value);
    // Every extension follows the hangar again for this switch.
    const ships = all[LOOK_KEY].ships;
    if (ships && typeof ships === 'object') {
        for (const own of Object.values(ships)) if (own && typeof own === 'object') delete own[key];
    }
    save();
    applyLook();
    // Every Starkit extension listens for this, restyles itself and redraws its switches.
    document.dispatchEvent(new CustomEvent('starkit:look'));
}

function disabledList() {
    const all = ctx().extensionSettings;
    if (!Array.isArray(all.disabledExtensions)) all.disabledExtensions = [];
    return all.disabledExtensions;
}

/* ------------------------------------------------------------------------------------------
 * State
 * ---------------------------------------------------------------------------------------- */

/**
 * One entry per extension shown in the hangar.
 * @typedef {object} Ship
 * @property {string} url          GitHub URL
 * @property {string} folder       folder name SillyTavern uses
 * @property {string} name         display name
 * @property {string} blurb        one-line description
 * @property {string} icon         icon key
 * @property {number} tone         colour 1-4
 * @property {boolean} custom      added by the user rather than built in
 * @property {'none'|'local'|'global'} where
 * @property {string|null} localVersion
 * @property {string|null} remoteVersion
 * @property {boolean|null} upToDate  from git; null means not checked yet
 * @property {string|null} busy    text shown while working
 */

/** @type {Ship[]} */
let ships = [];
let needsReload = false;
let checking = false;
let root = null;

function buildShips() {
    const previous = new Map(ships.map(s => [s.url.toLowerCase(), s]));
    const list = [
        ...CATALOG.map(item => ({ ...item, custom: false })),
        ...settings().customLinks
            // A link added by hand that is now part of the fleet is shown once, in the fleet.
            .filter(url => !CATALOG.some(item => item.url.toLowerCase() === url.toLowerCase()))
            .map(url => ({
            url,
            name: ownerRepoFromUrl(url).repo,
            blurb: url.replace(/^https:\/\//, ''),
            icon: 'satellite',
            tone: 3,
            custom: true,
        })),
    ];
    ships = list.map(item => {
        const old = previous.get(item.url.toLowerCase());
        return {
            where: 'none',
            localVersion: null,
            remoteVersion: null,
            upToDate: null,
            busy: null,
            ...old,
            ...item,
            folder: folderFromUrl(item.url),
        };
    });
}

function isEnabled(ship) {
    return !disabledList().includes(`third-party/${ship.folder}`);
}

/** A fleet extension checked out on some other branch (such as an old default branch) never
 * gets main's or testing's updates by pulling, so updating it moves it back onto the channel. */
function offTrack(ship) {
    return !ship.custom && ship.where !== 'none' && Boolean(ship.branch)
        && ship.branch !== CHANNELS.main && ship.branch !== CHANNELS.testing;
}

function hasUpdate(ship) {
    if (ship.where === 'none') return false;
    if (ship.upToDate === false || offTrack(ship)) return true;
    return compareVersions(ship.remoteVersion, ship.localVersion) > 0;
}

/** Finds which of our ships are installed, and where. */
async function scanInstalled() {
    const found = await api('discover');
    const byFolder = new Map();
    for (const entry of Array.isArray(found) ? found : []) {
        if (entry?.type !== 'local' && entry?.type !== 'global') continue;
        const folder = String(entry.name || '').replace(/^third-party\//, '');
        byFolder.set(folder.toLowerCase(), { folder, type: entry.type });
    }
    for (const ship of ships) {
        const hit = byFolder.get(ship.folder.toLowerCase());
        ship.where = hit ? hit.type : 'none';
        if (hit) ship.folder = hit.folder;
        if (!hit) {
            ship.localVersion = null;
            ship.upToDate = null;
        }
    }
}

async function readLocalManifest(ship) {
    try {
        const manifest = await fetchJson(`/scripts/extensions/third-party/${encodeURIComponent(ship.folder)}/manifest.json`);
        ship.localVersion = manifest?.version ?? null;
        if (ship.custom && manifest?.display_name) ship.name = manifest.display_name;
    } catch {
        ship.localVersion = null;
    }
}

function channel() {
    return settings().channel === CHANNELS.testing ? CHANNELS.testing : CHANNELS.main;
}

async function readRemoteManifest(ship) {
    const { owner, repo } = ownerRepoFromUrl(ship.url);
    const raw = branch => fetchJson(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/manifest.json`);
    try {
        // On testing, a fleet extension's latest version is on its testing branch, if it has one.
        let manifest = null;
        if (channel() === CHANNELS.testing && !ship.custom) manifest = await raw(CHANNELS.testing).catch(() => null);
        // Otherwise main, which is where a fleet extension's releases go whatever its default branch.
        if (!ship.custom) manifest ??= await raw(CHANNELS.main).catch(() => null);
        manifest ??= await raw('HEAD');
        ship.remoteVersion = manifest?.version ?? null;
        if (ship.custom && manifest?.display_name && ship.where === 'none') ship.name = manifest.display_name;
    } catch {
        ship.remoteVersion = null;
    }
}

async function readGitStatus(ship) {
    if (ship.where === 'none') return;
    try {
        const info = await api('version', { extensionName: ship.folder, global: ship.where === 'global' });
        ship.upToDate = typeof info?.isUpToDate === 'boolean' ? info.isUpToDate : null;
        ship.branch = info?.currentBranchName || null;
        ship.gitTrouble = false;
        // A folder that is not a git checkout reports no remote: it cannot be updated through git.
        if (info && !info.remoteUrl && !info.currentCommitHash) ship.upToDate = null;
    } catch (error) {
        console.warn(`[${MODULE}] version check failed for ${ship.folder}`, error);
        ship.upToDate = null;
        // Usually the branch it was cloned from was deleted, so git cannot fetch it any more.
        ship.gitTrouble = true;
    }
}

/** Full refresh: what is installed, local versions, latest versions, git status. */
async function checkAll({ quiet = true } = {}) {
    if (checking) return;
    checking = true;
    render();
    try {
        buildShips();
        await scanInstalled();
        await Promise.all(ships.map(async ship => {
            await Promise.all([
                ship.where !== 'none' ? readLocalManifest(ship) : null,
                readRemoteManifest(ship),
            ]);
            await readGitStatus(ship);
        }));
        if (!quiet) {
            const waiting = ships.filter(hasUpdate).length;
            toast('info', waiting ? `${waiting} update${waiting === 1 ? '' : 's'} ready to pull in.` : 'Every docked extension is up to date.', 'Starkit Hangar');
        }
    } catch (error) {
        console.error(`[${MODULE}] check failed`, error);
        toast('error', String(error.message || error), 'Starkit Hangar: check failed');
    } finally {
        checking = false;
        render();
    }
}

/* ------------------------------------------------------------------------------------------
 * Actions
 * ---------------------------------------------------------------------------------------- */
async function withBusy(ship, label, work) {
    ship.busy = label;
    render();
    try {
        await work();
    } finally {
        ship.busy = null;
        render();
    }
}

async function installShip(ship) {
    if (ship.custom) {
        const ok = await confirmBox(
            'Install this extension?',
            `${escapeHtml(ship.url)}<br><br>Extensions run with full access to your SillyTavern. Only install ones you trust.`,
        );
        if (!ok) return;
    }
    await withBusy(ship, 'Launching', async () => {
        try {
            let result;
            // Fleet extensions are installed from the channel's branch (main, or testing when on
            // testing) when they have one, not from whatever their repository's default branch is.
            if (!ship.custom) {
                result = await api('install', { url: ship.url, global: false, branch: channel() }).catch(error => {
                    if (error.status === 409) throw error;
                    return null;
                });
            }
            result ??= await api('install', { url: ship.url, global: false });
            ship.where = 'local';
            if (result?.folderName) ship.folder = result.folderName;
            ship.localVersion = result?.version ?? ship.remoteVersion;
            ship.upToDate = true;
            if (ship.custom && result?.display_name) ship.name = result.display_name;
            needsReload = true;
            toast('success', `${ship.name} is docked. Reload to switch it on.`, 'Installed');
        } catch (error) {
            if (error.status === 409) {
                toast('warning', `A folder named "${ship.folder}" already exists, so it is probably installed already. Running a fresh check.`, ship.name);
                await scanInstalled();
                await readLocalManifest(ship);
            } else {
                toast('error', error.message, `Could not install ${ship.name}`);
            }
        }
    });
}

async function updateShip(ship, { quiet = false } = {}) {
    if (ship.where === 'none') return false;
    let changed = false;
    let triedMove = false;
    await withBusy(ship, 'Updating', async () => {
        try {
            // Stuck on another branch, or one git can no longer fetch: move it onto main or testing.
            if (!ship.custom && (offTrack(ship) || ship.gitTrouble)) {
                triedMove = true;
                await moveToChannel(ship, quiet);
                changed = true;
                return;
            }
            const result = await api('update', { extensionName: ship.folder, global: ship.where === 'global' });
            if (result?.isUpToDate) {
                if (!quiet) toast('info', `${ship.name} was already up to date.`, 'Starkit Hangar');
            } else {
                changed = true;
                needsReload = true;
                if (!quiet) toast('success', `${ship.name} updated to ${result?.shortCommitHash ?? 'the latest commit'}. Reload to apply it.`, 'Updated');
            }
            ship.upToDate = true;
            await readLocalManifest(ship);
        } catch (error) {
            // A plain pull can fail because its branch is gone from GitHub: try moving it instead.
            if (!ship.custom && error.status !== 403 && !triedMove) {
                try {
                    await moveToChannel(ship, quiet);
                    changed = true;
                    return;
                } catch (moveError) {
                    error = moveError;
                }
            }
            const reason = error.status === 403
                ? 'It is installed for all users, and only an admin account can update it.'
                : error.message;
            toast('error', reason, `Could not update ${ship.name}`);
        }
    });
    return changed;
}

/** Checks a fleet extension out on the channel's branch (or main, if it has no testing branch). */
async function moveToChannel(ship, quiet) {
    const item = { folder: ship.folder, global: ship.where === 'global' };
    let target = channel();
    let outcome;
    try {
        outcome = await switchOne(item, target);
        if (outcome === 'missing' && target !== CHANNELS.main) outcome = await switchOne(item, target = CHANNELS.main);
    } catch (error) {
        if (error.status === 403) throw error;
        // A copy cloned from a branch that was later deleted cannot fetch at all, so git cannot
        // switch it. Reinstall it from the branch instead: settings live outside its folder.
        console.warn(`[${MODULE}] could not switch ${ship.folder}, reinstalling it`, error);
        target = await reinstallShip(ship, target);
        outcome = 'switched';
    }
    if (outcome === 'missing') {
        const error = new Error(`Its repository has no ${target} branch to move it to.`);
        error.moved = true;
        throw error;
    }
    ship.branch = target;
    ship.gitTrouble = false;
    ship.upToDate = true;
    needsReload = true;
    await readLocalManifest(ship);
    if (!quiet) toast('success', `${ship.name} moved to the ${target} branch${ship.localVersion ? ` (v${ship.localVersion})` : ''}. Reload to apply it.`, 'Updated');
}

/** Deletes a fleet extension's folder and installs it again from the given branch (or main). */
async function reinstallShip(ship, target) {
    const global = ship.where === 'global';
    await api('delete', { extensionName: ship.folder, global });
    let result = await api('install', { url: ship.url, global, branch: target }).catch(() => null);
    if (!result && target !== CHANNELS.main) result = await api('install', { url: ship.url, global, branch: target = CHANNELS.main }).catch(() => null);
    if (!result) {
        result = await api('install', { url: ship.url, global });
        target = CHANNELS.main;
    }
    if (result?.folderName) ship.folder = result.folderName;
    return target;
}

async function updateAll() {
    const waiting = ships.filter(hasUpdate);
    if (!waiting.length) {
        toast('info', 'Nothing to update.', 'Starkit Hangar');
        return;
    }
    let count = 0;
    for (const ship of waiting) {
        if (await updateShip(ship, { quiet: true })) count++;
    }
    toast('success', `${count} of ${waiting.length} updated. Reload to apply.`, 'Starkit Hangar');
}

async function uninstallShip(ship) {
    const ok = await confirmBox(
        `Uninstall ${escapeHtml(ship.name)}?`,
        `This deletes the "${escapeHtml(ship.folder)}" folder. Its saved settings stay in your SillyTavern settings.`,
    );
    if (!ok) return;
    await withBusy(ship, 'Undocking', async () => {
        try {
            await api('delete', { extensionName: ship.folder, global: ship.where === 'global' });
            ship.where = 'none';
            ship.localVersion = null;
            ship.upToDate = null;
            needsReload = true;
            toast('success', `${ship.name} was removed. Reload to finish.`, 'Uninstalled');
        } catch (error) {
            const reason = error.status === 403
                ? 'It is installed for all users, and only an admin account can remove it.'
                : error.message;
            toast('error', reason, `Could not uninstall ${ship.name}`);
        }
    });
}

function toggleShip(ship, on) {
    const id = `third-party/${ship.folder}`;
    const list = disabledList();
    const at = list.indexOf(id);
    if (on && at !== -1) list.splice(at, 1);
    if (!on && at === -1) list.push(id);
    save();
    needsReload = true;
    render();
}

async function addLink(raw) {
    const url = normalizeRepoUrl(raw);
    if (!url) {
        toast('warning', 'That does not look like a GitHub repository link. Try https://github.com/owner/repo', 'Starkit Hangar');
        return false;
    }
    const exists = ships.some(s => s.url.toLowerCase() === url.toLowerCase());
    if (exists) {
        toast('info', 'That one is already in the hangar.', 'Starkit Hangar');
        return false;
    }
    if (ships.some(s => s.folder.toLowerCase() === folderFromUrl(url).toLowerCase())) {
        toast('warning', `Another extension already uses the folder name "${folderFromUrl(url)}".`, 'Starkit Hangar');
        return false;
    }
    settings().customLinks.push(url);
    save();
    buildShips();
    const ship = ships.find(s => s.url === url);
    render();
    await scanInstalled();
    await Promise.all([ship.where !== 'none' ? readLocalManifest(ship) : null, readRemoteManifest(ship)]);
    await readGitStatus(ship);
    render();
    return true;
}

function removeLink(ship) {
    const s = settings();
    s.customLinks = s.customLinks.filter(u => u.toLowerCase() !== ship.url.toLowerCase());
    save();
    buildShips();
    render();
}

/* ------------------------------------------------------------------------------------------
 * Rendering
 * ---------------------------------------------------------------------------------------- */
function stateChip(ship) {
    if (ship.busy) return `<span class="stk-state s-busy">${escapeHtml(ship.busy)}…</span>`;
    if (ship.where === 'none') return '<span class="stk-state s-missing">Not docked</span>';
    if (hasUpdate(ship)) return '<span class="stk-state s-update">Update ready</span>';
    if (!isEnabled(ship)) return '<span class="stk-state s-off">Powered down</span>';
    if (ship.upToDate === null && checking) return '<span class="stk-state s-busy">Checking…</span>';
    if (ship.upToDate === null && !ship.remoteVersion) return '<span class="stk-state s-unknown">Status unknown</span>';
    return '<span class="stk-state s-ok">All systems go</span>';
}

function versionChips(ship) {
    const parts = [];
    if (ship.localVersion) parts.push(`<span class="stk-ver">v${escapeHtml(ship.localVersion)}</span>`);
    if (ship.where !== 'none' && ship.remoteVersion && compareVersions(ship.remoteVersion, ship.localVersion) > 0) {
        parts.push(`<span class="stk-ver is-new">→ v${escapeHtml(ship.remoteVersion)}</span>`);
    }
    if (ship.where === 'none' && ship.remoteVersion) parts.push(`<span class="stk-ver">v${escapeHtml(ship.remoteVersion)}</span>`);
    if (ship.where === 'global') parts.push('<span class="stk-state s-global">All users</span>');
    return parts.join('');
}

function shipActions(ship, index) {
    const busy = Boolean(ship.busy) || checking;
    const dis = busy ? 'disabled' : '';
    const out = [];
    if (ship.where === 'none') {
        out.push(`<button class="stk-btn stk-btn-primary" data-act="install" data-i="${index}" ${dis}>${icon('download')}Install</button>`);
        if (ship.custom) {
            out.push(`<button class="stk-btn stk-iconbtn stk-btn-ghost" data-act="unlist" data-i="${index}" title="Remove from the hangar list" aria-label="Remove ${escapeHtml(ship.name)} from the list" ${dis}>${icon('x')}</button>`);
        }
        return out.join('');
    }
    if (hasUpdate(ship)) {
        out.push(`<button class="stk-btn stk-btn-primary" data-act="update" data-i="${index}" ${dis}>${icon('download')}Update</button>`);
    }
    out.push(`<label class="stk-switch" title="${isEnabled(ship) ? 'Turn off' : 'Turn on'}"><input type="checkbox" data-act="toggle" data-i="${index}" ${isEnabled(ship) ? 'checked' : ''} ${dis} aria-label="Enable ${escapeHtml(ship.name)}"><span class="stk-track"></span></label>`);
    out.push(`<button class="stk-btn stk-iconbtn stk-btn-ghost" data-act="uninstall" data-i="${index}" title="Uninstall" aria-label="Uninstall ${escapeHtml(ship.name)}" ${dis}>${icon('trash')}</button>`);
    return out.join('');
}

/* ------------------------------------------------------------------------------------------
 * Branch switching: tap the alien seven times
 * ---------------------------------------------------------------------------------------- */
let alienTaps = 0;
let alienLastTap = 0;
let switching = false;
let alienToast = null;
/** Which Look dropdown is open, if any. */
let lookOpen = null;

function onAlienTap() {
    if (switching) return;
    const now = Date.now();
    alienTaps = now - alienLastTap > ALIEN_TAP_GAP_MS ? 1 : alienTaps + 1;
    alienLastTap = now;
    const target = channel() === CHANNELS.testing ? CHANNELS.main : CHANNELS.testing;
    const left = ALIEN_TAPS - alienTaps;
    root?.querySelector('.stk-alien')?.classList.remove('is-poked');
    void root?.querySelector('.stk-alien')?.offsetWidth;
    root?.querySelector('.stk-alien')?.classList.add('is-poked');
    if (left <= 0) {
        alienTaps = 0;
        switchChannel(target);
    } else if (left <= 3) {
        // Replace the last count rather than stacking them.
        if (alienToast) window.toastr?.clear?.(alienToast);
        alienToast = window.toastr?.info?.(`${left} more tap${left === 1 ? '' : 's'} to switch to the ${target} branch.`, 'Blip', { timeOut: 1800 }) ?? null;
    }
}

/** Every installed Starkit extension, plus the hangar itself, with where each is installed. */
async function channelTargets() {
    const found = await api('discover');
    const byFolder = new Map();
    for (const entry of Array.isArray(found) ? found : []) {
        if (entry?.type !== 'local' && entry?.type !== 'global') continue;
        const folder = String(entry.name || '').replace(/^third-party\//, '');
        byFolder.set(folder.toLowerCase(), { folder, global: entry.type === 'global' });
    }
    const list = [];
    const hangar = byFolder.get(HANGAR_FOLDER.toLowerCase());
    if (hangar) list.push({ name: 'Starkit Hangar', ...hangar });
    for (const ship of ships.filter(s => !s.custom)) {
        const hit = byFolder.get(ship.folder.toLowerCase());
        if (hit) list.push({ name: ship.name, ...hit });
    }
    return list;
}

/** Checks out the target branch in one extension's folder and pulls its latest commits. */
async function switchOne(item, target) {
    const body = { extensionName: item.folder, global: item.global };
    const branches = await api('branches', body);
    const names = (Array.isArray(branches) ? branches : []).map(b => String(b?.name ?? ''));
    const current = (Array.isArray(branches) ? branches : []).find(b => b?.current)?.name;
    if (!names.includes(`origin/${target}`) && !names.includes(target)) return 'missing';
    if (current === target) {
        await api('update', body);
        return 'already';
    }
    await api('switch', { ...body, branch: names.includes(`origin/${target}`) ? `origin/${target}` : target });
    // A local branch left from an earlier switch can be behind: bring it up to date.
    await api('update', body);
    return 'switched';
}

async function switchChannel(target) {
    if (switching) return;
    switching = true;
    render();
    const done = [];
    const missing = [];
    const failed = [];
    try {
        const list = await channelTargets();
        for (const item of list) {
            try {
                const outcome = await switchOne(item, target);
                if (outcome === 'missing') missing.push(item.name);
                else done.push(item.name);
            } catch (error) {
                console.error(`[${MODULE}] could not switch ${item.folder} to ${target}`, error);
                failed.push(`${item.name} (${error.status === 403 ? 'installed for all users, so only an admin can switch it' : error.status === 404 ? 'this SillyTavern cannot switch branches; update SillyTavern' : error.message})`);
            }
        }
        settings().channel = target;
        save();
        needsReload = true;
        const parts = [`${done.length} on the ${target} branch.`];
        if (missing.length) parts.push(`No ${target} branch, left as they were: ${missing.join(', ')}.`);
        if (failed.length) parts.push(`Could not switch: ${failed.join('; ')}.`);
        parts.push('Reload to launch them.');
        toast(failed.length ? 'warning' : 'success', parts.join(' '), target === CHANNELS.testing ? 'Switched to testing' : 'Back on main');
    } catch (error) {
        console.error(`[${MODULE}] branch switch failed`, error);
        toast('error', String(error.message || error), 'Could not switch branches');
    } finally {
        switching = false;
        render();
        checkAll({ quiet: true });
    }
}

function render() {
    if (!root) return;
    const installed = ships.filter(s => s.where !== 'none').length;
    const waiting = ships.filter(hasUpdate).length;
    const missing = ships.filter(s => s.where === 'none').length;

    let status;
    if (switching) status = `Switching to the ${channel() === CHANNELS.testing ? CHANNELS.main : CHANNELS.testing} branch`;
    else if (checking) status = 'Scanning the skies';
    else if (waiting) status = `${waiting} update${waiting === 1 ? '' : 's'} waiting on the pad`;
    else if (installed === 0) status = 'Hangar empty · ready for launch';
    else status = `${installed} docked · all systems go`;

    const builtIn = ships.map((s, i) => [s, i]).filter(([s]) => !s.custom);
    const custom = ships.map((s, i) => [s, i]).filter(([s]) => s.custom);

    const row = ([ship, i]) => `
      <div class="stk-item${hasUpdate(ship) ? ' has-update' : ''}${ship.where !== 'none' && !isEnabled(ship) ? ' is-off' : ''}">
        <div class="stk-item-main">
          <span class="stk-badge stk-tone-${ship.tone}">${icon(ship.icon)}</span>
          <div class="stk-item-text">
            <b>${escapeHtml(ship.name)}</b>
            <small>${escapeHtml(ship.blurb)}</small>
            <div class="stk-item-meta">${stateChip(ship)}${versionChips(ship)}</div>
          </div>
        </div>
        <div class="stk-item-actions">${shipActions(ship, i)}</div>
      </div>`;

    root.innerHTML = `
      <div class="stk-panel">
        <div class="stk-head">
          <button type="button" class="stk-alien" data-act="alien" aria-label="Blip the alien">${MASCOT}</button>
          <div class="stk-head-text">
            <div class="stk-title">Starkit Hangar</div>
            <div class="stk-sub">${escapeHtml(status)}</div>
          </div>
          ${channel() === CHANNELS.testing ? '<span class="stk-tag stk-tag-testing" title="The Starkit extensions are on their testing branch. Tap the alien seven times to go back to main.">Testing</span>' : ''}
          <span class="stk-tag">v${HANGAR_VERSION}</span>
        </div>

        ${needsReload ? `
        <div class="stk-banner">
          <span class="stk-badge stk-tone-2">${icon('power')}</span>
          <span class="stk-banner-text">Changes are on the pad. Reload SillyTavern to launch them.</span>
          <button class="stk-btn stk-btn-primary" data-act="reload">${icon('refresh')}Reload now</button>
        </div>` : ''}

        <div class="stk-toolbar">
          <button class="stk-btn${checking ? ' is-busy' : ''}" data-act="check" ${checking ? 'disabled' : ''}>${icon('refresh')}${checking ? 'Checking' : 'Check for updates'}</button>
          <button class="stk-btn stk-btn-primary" data-act="update-all" ${!waiting || checking ? 'disabled' : ''}>${icon('download')}Update all${waiting ? ` (${waiting})` : ''}</button>
          ${missing ? `<button class="stk-btn" data-act="install-all" ${checking ? 'disabled' : ''}>${icon('rocket')}Install missing (${missing})</button>` : ''}
        </div>

        <div class="stk-label">Starkit fleet</div>
        <div class="stk-list">${builtIn.map(row).join('')}</div>

        <div class="stk-label">Other ships</div>
        ${custom.length ? `<div class="stk-list">${custom.map(row).join('')}</div>` : '<div class="stk-empty">Nothing else docked yet. Add any SillyTavern extension by its GitHub link.</div>'}
        <form class="stk-field" data-act="add-form" style="margin-top:10px">
          ${icon('link')}
          <input type="text" name="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github.com/owner/repo" aria-label="GitHub link to add">
          <button class="stk-btn stk-btn-primary" type="submit">${icon('plus')}Add</button>
        </form>

        <div class="stk-label">Look · every extension</div>
        <div class="stk-looks">
          ${LOOKS.map(look => {
              const current = getLook(look.key);
              const theme = THEMES.find(t => t.value === current);
              const open = lookOpen === look.key;
              const swatch = value => `<span class="stk-sw stk-sw-${value}" aria-hidden="true"><i></i><i></i><i></i></span>`;
              const options = THEMES.map(t => `
                <button type="button" role="option" class="stk-dd-opt${t.value === current ? ' is-on' : ''}" data-act="look" data-key="${look.key}" data-look="${t.value}" aria-selected="${t.value === current}">
                  ${swatch(t.value)}<span class="stk-dd-text"><b>${t.name}</b><small>${t.note}</small></span><span class="stk-dd-check">${icon('check')}</span>
                </button>`).join('');
              return `<div class="stk-look">
                <div class="stk-look-text"><b>${look.label}</b><small>${look.hint}${lookDiffers(look.key) ? '. Some extensions are set differently; choosing here resets them' : ''}</small></div>
                <div class="stk-dd${open ? ' is-open' : ''}">
                  <button type="button" class="stk-dd-btn" data-act="look-open" data-key="${look.key}" aria-haspopup="listbox" aria-expanded="${open}" aria-label="${look.label}: ${theme.name}">
                    ${swatch(current)}<span class="stk-dd-name">${theme.name}</span><span class="stk-dd-chev">${icon('chevron')}</span>
                  </button>
                  <div class="stk-dd-menu" role="listbox" aria-label="${look.label}"${open ? '' : ' hidden'}>${options}</div>
                </div>
              </div>`;
          }).join('')}
        </div>

        <div class="stk-foot">
          <span class="stk-count"><b>${installed}</b>of ${ships.length} docked</span>
          <label class="stk-switch" title="Check for updates when SillyTavern loads"><input type="checkbox" data-act="check-on-load" ${settings().checkOnLoad ? 'checked' : ''} aria-label="Check for updates on load"><span class="stk-track"></span></label>
          <span>Check on load</span>
        </div>
      </div>`;
}

function onClick(event) {
    const target = event.target.closest('[data-act]');
    if (!target || target.tagName === 'INPUT' || target.tagName === 'FORM') return;
    const ship = ships[Number(target.dataset.i)];
    switch (target.dataset.act) {
        case 'check': return checkAll({ quiet: false });
        case 'update-all': return updateAll();
        case 'install-all': return (async () => {
            for (const s of ships.filter(x => x.where === 'none' && !x.custom)) await installShip(s);
        })();
        case 'install': return ship && installShip(ship);
        case 'update': return ship && updateShip(ship);
        case 'uninstall': return ship && uninstallShip(ship);
        case 'unlist': return ship && removeLink(ship);
        case 'reload': return location.reload();
        case 'alien': return onAlienTap();
        case 'look-open':
            lookOpen = lookOpen === target.dataset.key ? null : target.dataset.key;
            render();
            root.querySelector('.stk-dd.is-open .stk-dd-opt.is-on')?.focus();
            return;
        case 'look':
            lookOpen = null;
            setLook(target.dataset.key, target.dataset.look);
            root.querySelector(`.stk-dd-btn[data-key="${target.dataset.key}"]`)?.focus();
            return;
    }
}

function onChange(event) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.dataset.act === 'toggle') {
        const ship = ships[Number(target.dataset.i)];
        if (ship) toggleShip(ship, target.checked);
    } else if (target.dataset.act === 'check-on-load') {
        settings().checkOnLoad = target.checked;
        save();
    }
}

async function onSubmit(event) {
    const form = event.target.closest('[data-act="add-form"]');
    if (!form) return;
    event.preventDefault();
    const input = form.querySelector('input[name="url"]');
    const value = input?.value ?? '';
    if (await addLink(value)) {
        const fresh = root.querySelector('[data-act="add-form"] input[name="url"]');
        if (fresh) fresh.value = '';
    }
}

/* ------------------------------------------------------------------------------------------
 * Boot
 * ---------------------------------------------------------------------------------------- */
function mount() {
    const host = document.getElementById('extensions_settings') || document.getElementById('extensions_settings2');
    if (!host) return false;
    if (document.getElementById('starkit_hangar_settings')) return true;

    const wrapper = document.createElement('div');
    wrapper.id = 'starkit_hangar_settings';
    wrapper.innerHTML = `
      <div class="inline-drawer">
        <div class="inline-drawer-toggle inline-drawer-header">
          <b>Starkit Hangar</b>
          <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
        </div>
        <div class="inline-drawer-content">
          <div class="stk" id="starkit_hangar_root"></div>
        </div>
      </div>`;
    host.prepend(wrapper);

    root = wrapper.querySelector('#starkit_hangar_root');
    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    root.addEventListener('submit', onSubmit);
    // A tap outside an open Look dropdown, or Escape, closes it.
    document.addEventListener('click', event => {
        if (lookOpen && !event.target.closest?.('.stk-dd')) { lookOpen = null; render(); }
    });
    root.addEventListener('keydown', event => {
        if (event.key === 'Escape' && lookOpen) {
            const key = lookOpen;
            lookOpen = null;
            render();
            root.querySelector(`.stk-dd-btn[data-key="${key}"]`)?.focus();
            event.stopPropagation();
        }
    });
    // A Look switch changed somewhere (here or in another Starkit extension's settings).
    document.addEventListener('starkit:look', () => render());
    return true;
}

async function init() {
    applyLook();
    settings();
    buildShips();
    if (!mount()) {
        console.warn(`[${MODULE}] could not find the extensions settings panel`);
        return;
    }
    render();
    if (settings().checkOnLoad) {
        await checkAll({ quiet: true });
        const waiting = ships.filter(hasUpdate).length;
        if (waiting) {
            toast('info', `${waiting} Starkit update${waiting === 1 ? '' : 's'} ready. Open Extensions → Starkit Hangar.`, 'Starkit Hangar');
        }
    } else {
        // Still show what is installed, just skip the network checks.
        try {
            await scanInstalled();
            await Promise.all(ships.filter(s => s.where !== 'none').map(s => readLocalManifest(s)));
        } catch (error) {
            console.warn(`[${MODULE}] scan failed`, error);
        }
        render();
    }
}

let started = false;
function start() {
    if (started) return;
    started = true;
    init().catch(error => console.error(`[${MODULE}] failed to start`, error));
}

// Extension scripts run after SillyTavern has loaded its settings and built the
// extensions panel, so the hangar can dock straight away. It does not wait for
// APP_READY, so a failure elsewhere during startup cannot hide it.
if (typeof window !== 'undefined' && window.SillyTavern?.getContext) {
    if (typeof jQuery === 'function') jQuery(start);
    else start();
}
