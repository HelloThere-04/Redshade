// Dark Reader's engine with its own site fixes, for a fair comparison.
import * as DR from 'darkreader'; import { findFix } from '../src/core/sitefix.js'; import { whenRoot } from '../src/core/controller.js'; import FIXES from 'virtual:fixes';
DR.setFetchMethod(async (u) => { const r = await window.__xhr(u); return new Response(Uint8Array.from(atob(r.b64), (c) => c.charCodeAt(0)), { status: r.status, headers: { 'content-type': r.type || '' } }); });
whenRoot(() => DR.enable({}, findFix(FIXES, location.href)));
