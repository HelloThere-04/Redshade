// True black: OLED pixels are off.
export const BG = '#000000', FG = '#e8e6e3';
// Softer text for the night. Titles are a step darker, because large letters glare more.
export const TEXT = { normal: { fg: FG }, soft: { fg: '#a8a29c', title: '#8d8782' }, amber: { fg: '#d0923c', title: '#ad742a' } };

// While a page starts, its content is hidden and only the black background shows: no picture can
// flash before it is dimmed or red. Never longer than this, and shorter if the page is ready.
export const COVER_MS = 500;
export const COVER_CSS = 'body{opacity:0!important;transition:none!important}';
// The same for the time before our script runs. An animation, because it ends by itself
// even if the script never comes.
export const COVER_FIRST = (root) => `@keyframes emb-cover{from,to{opacity:0}}${root} body{animation:emb-cover ${COVER_MS}ms!important}`;

// First paint: plain dark page, pictures stay visible. Replaced as soon as an engine runs.
export const GUARD_CSS_TEXT = (root) => `${root}{background-color:${BG}!important;color-scheme:dark!important}
${root}:not([data-darkreader-scheme]) body,${root}:not([data-darkreader-scheme]) body :not(img,video,canvas,iframe,picture,svg,svg *){background-color:${BG}!important;border-color:#3c4144!important;color:${FG}!important}`;
