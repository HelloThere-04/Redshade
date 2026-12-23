// Must be imported first: Dark Reader's library wraps runtime.sendMessage with a
// version that returns nothing. Keep the original.
export const api = globalThis.browser ?? globalThis.chrome;
export const ask = api.runtime.sendMessage.bind(api.runtime);
