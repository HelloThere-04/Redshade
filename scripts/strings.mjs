// English texts in the Swift code -> German. The build fails if one is missing.
import fs from 'node:fs';
const de = {
  'Half a coffee': 'Ein halber Kaffee', 'A whole coffee': 'Ein ganzer Kaffee', 'Coffee and cake': 'Kaffee und Kuchen',
  'Your thank-you: a second app icon': 'Dein Dankeschön: ein zweites App-Symbol', 'Normal': 'Normal', 'Ember': 'Glut',
  'Dark mode for every website, and pure red for the night.': 'Dunkelmodus für jede Website und reines Rot für die Nacht.',
  'Working in Safari': 'Läuft in Safari', 'Almost there': 'Fast geschafft', 'Switched off in Safari': 'In Safari ausgeschaltet', 'Switch it on in Safari': 'In Safari einschalten',
  '%lld pages darkened, counted only on this device': '%lld Seiten abgedunkelt, nur auf diesem Gerät gezählt', 'Allow it on all websites, then open any page.': 'Erlaube alle Websites und öffne dann eine Seite.', 'This takes three taps.': 'Das dauert drei Taps.',
  'Open Safari settings': 'Safari-Einstellungen öffnen', 'Open Settings, Apps, Safari, Extensions.': 'Öffne Einstellungen, Apps, Safari, Erweiterungen.', 'Tap this app and turn on Allow Extension.': 'Tippe auf diese App und schalte «Erweiterung erlauben» ein.', 'Set All Websites to Allow.': 'Stelle «Alle Websites» auf «Erlauben».',
  'iOS warns that the extension can read web pages. It has to, because it recolours them. Nothing it reads leaves your device.': 'iOS warnt, dass die Erweiterung Webseiten lesen kann. Das muss sie, weil sie sie umfärbt. Nichts davon verlässt dein Gerät.',
  'Is the switch greyed out? Screen Time or an app blocker is locking it. Pause that, turn the extension on, then switch it back on.': 'Ist der Schalter grau? Bildschirmzeit oder ein App-Blocker sperrt ihn. Pausiere das, schalte die Erweiterung ein und aktiviere es danach wieder.',
  'Change it while you browse': 'Beim Surfen anpassen', 'In Safari, tap the page menu next to the address, then this app. There you find the red slider and the switch for each website.': 'Tippe in Safari auf das Seitenmenü neben der Adresse und dann auf diese App. Dort findest du den Rot-Regler und den Schalter für jede Website.',
  'Private by design': 'Privat von Grund auf', 'No account, no ads, no tracking, no server. The extension only re-reads style sheets and pictures that the page itself already uses.': 'Kein Konto, keine Werbung, kein Tracking, kein Server. Die Erweiterung liest nur Stile und Bilder nochmals, die die Seite selbst schon benutzt.',
  '%lld pages darkened so far': 'Schon %lld Seiten abgedunkelt', 'This app is free and stays free. If you like it, there is a small tip jar below. You will not be asked again.': 'Diese App ist gratis und bleibt es. Wenn sie dir gefällt, findest du unten eine kleine Trinkgeldkasse. Du wirst nicht nochmals gefragt.', 'Show me': 'Zeigen', 'No thanks': 'Nein danke',
  'Privacy': 'Datenschutz', 'Licences': 'Lizenzen', 'Thank you!': 'Danke!', 'That really makes my day.': 'Das freut mich riesig.', 'Every feature is free, with or without a tip.': 'Alle Funktionen sind gratis, mit oder ohne Trinkgeld.',
  'Done': 'Fertig', 'Leave a tip': 'Trinkgeld geben', 'That did not work. Please try again later.': 'Das hat nicht geklappt. Bitte versuche es später nochmals.', 'Waiting for approval.': 'Wartet auf Genehmigung.', 'The tip jar is not available right now.': 'Die Trinkgeldkasse ist gerade nicht verfügbar.',
};
export function strings() {
  const src = ['HomeView', 'TipJar', 'ThankYou', 'ExtensionStatus'].map((f) => fs.readFileSync(`App/Sources/${f}.swift`, 'utf8')).join('\n');
  const used = [...src.matchAll(/(?:Text|Button|Link|navigationTitle|label:|text:|name:)\s*\(?\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\\(status\.pages\)/g, '%lld')).filter((x) => /[a-z]{2}/i.test(x) && !x.startsWith('\\('));
  const missing = used.filter((u) => !de[u]); if (missing.length) throw new Error('No German text for: ' + missing.join(' | '));
  const json = { sourceLanguage: 'en', version: '1.0', strings: Object.fromEntries(Object.entries(de).map(([k, v]) => [k, { localizations: { de: { stringUnit: { state: 'translated', value: v } } } }])) };
  fs.writeFileSync('App/Resources/Localizable.xcstrings', JSON.stringify(json, null, 2)); return [used.length, Object.keys(de).filter((k) => !used.includes(k))];
}
if (import.meta.filename === process.argv[1]) console.log(...strings());
