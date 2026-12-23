// Adds signing to the generated project and writes the export options (CI only).
import fs from 'node:fs';
const [team, app, ext, out] = process.argv.slice(2), id = JSON.parse(fs.readFileSync('config/app.json')).bundleId; let y = fs.readFileSync('project.yml', 'utf8');
const add = (name, profile) => { y = y.replace(`PRODUCT_NAME: ${name} }`, `PRODUCT_NAME: ${name}, DEVELOPMENT_TEAM: ${JSON.stringify(team)}, CODE_SIGN_IDENTITY: "Apple Distribution", PROVISIONING_PROFILE_SPECIFIER: ${JSON.stringify(profile)} }`); };
add('App', app); add('Extension', ext); fs.writeFileSync('project.yml', y);
const x = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
fs.writeFileSync(out, `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>method</key><string>app-store-connect</string><key>destination</key><string>upload</string><key>signingStyle</key><string>manual</string><key>teamID</key><string>${x(team)}</string><key>provisioningProfiles</key><dict><key>${id}</key><string>${x(app)}</string><key>${id}.extension</key><string>${x(ext)}</string></dict></dict></plist>`);
