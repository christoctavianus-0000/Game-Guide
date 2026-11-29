import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(WEB_ROOT, '..');
const BD2_ROOT = path.join(REPO_ROOT, 'Bravely Default 2');
const PUBLIC_BD2 = path.join(WEB_ROOT, 'public', 'assets', 'bd2');

function copyDirFiltered(srcDir, destDir, extFilter) {
  if (!fs.existsSync(srcDir)) return 0;
  fs.mkdirSync(destDir, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (extFilter && !entry.name.toLowerCase().endsWith(extFilter)) continue;
    fs.copyFileSync(path.join(srcDir, entry.name), path.join(destDir, entry.name));
    count += 1;
  }
  return count;
}

const uiCount = copyDirFiltered(
  path.join(BD2_ROOT, 'assets', 'icons', 'ui'),
  path.join(PUBLIC_BD2, 'ui'),
  '.svg'
);
const jobCount = copyDirFiltered(
  path.join(BD2_ROOT, 'assets', 'jobs'),
  path.join(PUBLIC_BD2, 'jobs'),
  '.png'
);
const cardCount = copyDirFiltered(
  path.join(BD2_ROOT, 'assets', 'cards'),
  path.join(PUBLIC_BD2, 'cards'),
  '.png'
);

console.log(
  `Synced BD2 assets -> public/assets/bd2/ (${uiCount} UI SVGs, ${jobCount} job PNGs, ${cardCount} card PNGs)`
);
