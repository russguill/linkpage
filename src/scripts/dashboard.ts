// Everything here is an extra on top of the page. The links and the WeatherStar
// embed are already in the HTML, so the page still works if this script fails.
import { LAT, LON, PLACE, TIME_ZONE } from '../config';

const REFRESH_MINUTES = 5;
const QUICK_COUNT = 6;
const THEMES = [
    { id: 'weatherstar', label: 'WeatherStar' },
    { id: 'phosphor', label: 'Phosphor' },
    { id: 'daylight', label: 'Daylight' },
] as const;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null;

// Browser storage can be unavailable (private mode, blocked). Never let it break the page.
const store = {
    get<T>(key: string, fallback: T): T {
        try {
            const raw = localStorage.getItem('dash:' + key);
            return raw === null ? fallback : (JSON.parse(raw) as T);
        } catch { return fallback; }
    },
    set(key: string, value: unknown) {
        try { localStorage.setItem('dash:' + key, JSON.stringify(value)); } catch { /* ignore */ }
    },
};

function el(tag: string, className?: string, text?: string) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

// ---------- Favicons: swap in a letter tile when Google has no icon ----------
function fallbackIcon(img: HTMLImageElement) {
    const span = el('span', 'favicon favicon-fallback', img.dataset.initial || '?');
    span.setAttribute('aria-hidden', 'true');
    img.replaceWith(span);
}
function watchFavicon(img: HTMLImageElement) {
    if (img.complete && img.naturalWidth === 0) fallbackIcon(img);
    else img.addEventListener('error', () => fallbackIcon(img), { once: true });
}

// ---------- Theme ----------
function applyTheme(id: string) {
    const theme = THEMES.find(t => t.id === id) || THEMES[0];
    document.documentElement.dataset.theme = theme.id;
    const btn = $('theme-btn');
    if (btn) btn.textContent = 'Theme: ' + theme.label;
    store.set('theme', theme.id);
}
function cycleTheme() {
    const i = THEMES.findIndex(t => t.id === document.documentElement.dataset.theme);
    applyTheme(THEMES[(i + 1) % THEMES.length].id);
}

// ---------- Clocks and greeting ----------
const localFmt = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });
const hourFmt = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', hour12: false });
const dateFmt = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, weekday: 'long', month: 'long', day: 'numeric' });
const ymdFmt = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: 'numeric', day: 'numeric' });

function dayOfYear(d: Date) {
    const p: Record<string, number> = {};
    ymdFmt.formatToParts(d).forEach(part => { p[part.type] = Number(part.value); });
    return Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 1)) / 86400000) + 1;
}

function tick() {
    const now = new Date();
    const owner = document.body.dataset.owner || '';
    const hour = Number(hourFmt.format(now)) % 24;
    const part = hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    $('local-clock')!.textContent = localFmt.format(now);
    $('utc-clock')!.textContent = now.toISOString().slice(11, 16) + 'Z';
    $('greeting')!.textContent = owner ? `${part}, ${owner}` : part;
    $('date-line')!.textContent = `${dateFmt.format(now)}  ·  Day ${dayOfYear(now)}`;
}

// ---------- Weather ----------
function setWeatherHidden(hidden: boolean) {
    const frame = $<HTMLIFrameElement>('ws-iframe');
    $('weather-deck')?.classList.toggle('is-collapsed', hidden);
    document.querySelector('.container')?.classList.toggle('weather-hidden', hidden);
    const toggle = $('weather-toggle');
    if (toggle) toggle.textContent = hidden ? 'Show' : 'Hide';
    // Unload the embed while hidden so it stops fetching data and playing audio.
    if (frame) {
        if (hidden) frame.removeAttribute('src');
        else if (!frame.getAttribute('src')) frame.src = frame.dataset.src || '';
    }
    store.set('weatherHidden', hidden);
}

function refreshTiles() {
    document.querySelectorAll<HTMLImageElement>('img[data-refresh]').forEach(img => {
        img.src = img.src.split('?')[0] + '?t=' + Date.now();
    });
}

async function loadAlerts() {
    const crawl = document.querySelector<HTMLElement>('.crawl');
    const tag = $('crawl-tag');
    const text = $('crawl-text');
    if (!crawl || !tag || !text) return;
    const checked = localFmt.format(new Date());
    try {
        const res = await fetch(`https://api.weather.gov/alerts/active?point=${LAT},${LON}`, {
            headers: { Accept: 'application/geo+json' },
        });
        if (!res.ok) throw new Error('NWS responded ' + res.status);
        const json = await res.json();
        const alerts = (json.features || []).map((f: any) => f.properties).filter(Boolean);
        if (alerts.length) {
            tag.textContent = alerts.length === 1 ? 'Alert' : `${alerts.length} Alerts`;
            text.textContent = alerts.map((a: any) => a.headline || a.event).join('   •••   ');
            crawl.classList.add('is-alert', 'is-moving');
            crawl.style.setProperty('--crawl-seconds', Math.max(25, text.textContent.length / 6) + 's');
        } else {
            tag.textContent = 'NWS';
            text.textContent = `No active watches, warnings, or advisories for ${PLACE}  ·  checked ${checked}`;
            crawl.classList.remove('is-alert', 'is-moving');
        }
    } catch (err) {
        console.warn(err);
        tag.textContent = 'NWS';
        text.textContent = `Couldn’t reach the National Weather Service  ·  tried ${checked}`;
        crawl.classList.remove('is-alert', 'is-moving');
    }
}

// ---------- Most used ----------
function recordVisit(url?: string) {
    if (!url) return;
    const visits = store.get<Record<string, number>>('visits', {});
    visits[url] = (visits[url] || 0) + 1;
    store.set('visits', visits);
}

function renderQuick() {
    document.querySelector('#app .quick-card')?.remove();
    const visits = store.get<Record<string, number>>('visits', {});
    const seen = new Set<string>();
    const top = Array.from(document.querySelectorAll<HTMLAnchorElement>('#app .card .link'))
        .filter(a => {
            const url = a.dataset.url || '';
            if (!visits[url] || seen.has(url)) return false;
            seen.add(url);
            return true;
        })
        .sort((a, b) => visits[b.dataset.url!] - visits[a.dataset.url!])
        .slice(0, QUICK_COUNT);
    if (!top.length) return;

    const card = el('section', 'panel quick-card');
    const header = el('div', 'panel-header');
    header.append(el('span', undefined, 'Most used'), el('span', 'count', '1–' + top.length));
    const list = el('div', 'links');
    list.id = 'quick-list';
    top.forEach((source, i) => {
        const a = el('a', 'link quick-item') as HTMLAnchorElement;
        a.href = source.href;
        a.dataset.url = source.dataset.url;
        const icon = source.querySelector('.favicon')!.cloneNode(true) as HTMLElement;
        a.append(el('span', 'quick-num', String(i + 1)), icon, el('span', 'link-name', source.dataset.name || ''));
        if (icon instanceof HTMLImageElement) watchFavicon(icon);
        list.append(a);
    });
    card.append(header, list);
    $('app')?.prepend(card);
}

// ---------- Search ----------
let query = '';

function applyFilter() {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let first: HTMLElement | null = null;
    let shown = 0;

    document.querySelectorAll<HTMLElement>('#app .card').forEach(card => {
        let visible = 0;
        card.querySelectorAll<HTMLElement>('.link').forEach(link => {
            const match = terms.every(t => (link.dataset.search || '').includes(t));
            link.hidden = !match;
            link.classList.remove('first-match');
            if (match) {
                visible++;
                if (!first && terms.length) first = link;
            }
        });
        card.hidden = terms.length > 0 && visible === 0;
        shown += visible;
    });

    const quick = document.querySelector<HTMLElement>('#app .quick-card');
    if (quick) quick.hidden = terms.length > 0;
    (first as HTMLElement | null)?.classList.add('first-match');
    const none = $('no-results');
    if (none) none.hidden = !(terms.length && shown === 0);
}

function openLink(a: HTMLAnchorElement, newTab: boolean) {
    recordVisit(a.dataset.url);
    if (newTab) window.open(a.href, '_blank', 'noopener');
    else window.location.href = a.href;
}

// ---------- Events ----------
document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const link = target.closest<HTMLAnchorElement>('a.link');
    if (link) { recordVisit(link.dataset.url); return; }

    const btn = target.closest<HTMLElement>('[data-action]');
    switch (btn?.dataset.action) {
        case 'cycle-theme': cycleTheme(); break;
        case 'toggle-weather': setWeatherHidden(!$('weather-deck')?.classList.contains('is-collapsed')); break;
    }
});

// Middle-click opens a new tab without firing "click"; count those too.
document.addEventListener('auxclick', (e) => {
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a.link');
    if (link && e.button === 1) recordVisit(link.dataset.url);
});

document.addEventListener('keydown', (e) => {
    const search = $<HTMLInputElement>('search');
    const target = e.target as HTMLElement;
    const typing = target.matches('input, textarea, select');
    if (!search) return;

    if (e.key === '/' && !typing) {
        e.preventDefault();
        search.focus();
        return;
    }
    if (target === search) {
        if (e.key === 'Escape') {
            search.value = '';
            query = '';
            applyFilter();
            search.blur();
        } else if (e.key === 'Enter') {
            const first = document.querySelector<HTMLAnchorElement>('#app .link.first-match');
            if (first) openLink(first, e.metaKey || e.ctrlKey);
        }
        return;
    }
    if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && /^[1-9]$/.test(e.key)) {
        const item = document.querySelectorAll<HTMLAnchorElement>('#quick-list .quick-item')[Number(e.key) - 1];
        if (item) openLink(item, e.shiftKey);
    }
});

// ---------- Start ----------
applyTheme(store.get('theme', 'weatherstar'));
document.querySelectorAll<HTMLImageElement>('img.favicon').forEach(watchFavicon);
$<HTMLInputElement>('search')?.addEventListener('input', (e) => {
    query = (e.target as HTMLInputElement).value;
    applyFilter();
});
if (store.get('weatherHidden', false)) setWeatherHidden(true);

tick();
setInterval(tick, 1000);
loadAlerts();
setInterval(() => { loadAlerts(); refreshTiles(); }, REFRESH_MINUTES * 60 * 1000);
renderQuick();
