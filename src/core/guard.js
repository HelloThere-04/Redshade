export const BG = '#181a1b', FG = '#e8e6e3';
// First paint: plain dark page, pictures stay visible. Replaced as soon as an engine runs.
export const GUARD_CSS_TEXT = (root) => `${root}{background-color:${BG}!important;color-scheme:dark!important}
${root}:not([data-darkreader-scheme]) body,${root}:not([data-darkreader-scheme]) body :not(img,video,canvas,iframe,picture,svg,svg *){background-color:${BG}!important;border-color:#3c4144!important;color:${FG}!important}`;
