// True black: OLED pixels are off.
export const BG = '#000000', FG = '#e8e6e3';
// Softer text for the night. Titles are a step darker, because large letters glare more.
export const TEXT = { normal: { fg: FG }, soft: { fg: '#a8a29c', title: '#8d8782' }, amber: { fg: '#d0923c', title: '#ad742a' } };

// First paint: plain dark page, pictures stay visible. Replaced as soon as an engine runs.
export const GUARD_CSS_TEXT = (root) => `${root}{background-color:${BG}!important;color-scheme:dark!important}
${root}:not([data-darkreader-scheme]) body,${root}:not([data-darkreader-scheme]) body :not(img,video,canvas,iframe,picture,svg,svg *){background-color:${BG}!important;border-color:#3c4144!important;color:${FG}!important}`;
