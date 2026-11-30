import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(WEB_ROOT, '..');
const BD2_ROOT = path.join(REPO_ROOT, 'Bravely Default 2');
const DIGIMON_ROOT = path.join(REPO_ROOT, 'Digimon Card Battle');
const PUBLIC_BD2 = path.join(WEB_ROOT, 'public', 'assets', 'bd2');
const PUBLIC_DIGIMON = path.join(WEB_ROOT, 'public', 'assets', 'digimon');

function copyDirFiltered(srcDir, destDir, extFilter) {
  if (!fs.existsSync(srcDir)) return 0;
  fs.mkdirSync(destDir, { recursive: true });
  let count = 0;
  const exts = Array.isArray(extFilter)
    ? extFilter.map((e) => e.toLowerCase())
    : extFilter
      ? [extFilter.toLowerCase()]
      : null;

  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const lower = entry.name.toLowerCase();
    if (exts && !exts.some((ext) => lower.endsWith(ext))) continue;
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

const digiUiCount = copyDirFiltered(
  path.join(DIGIMON_ROOT, 'assets', 'ui'),
  path.join(PUBLIC_DIGIMON, 'ui'),
  '.svg'
);
const digiCardCount = copyDirFiltered(
  path.join(DIGIMON_ROOT, 'assets', 'cards'),
  path.join(PUBLIC_DIGIMON, 'cards'),
  ['.jpg', '.jpeg', '.png']
);

console.log(
  `Synced BD2 assets -> public/assets/bd2/ (${uiCount} UI SVGs, ${jobCount} job PNGs, ${cardCount} card PNGs)`
);
console.log(
  `Synced Digimon assets -> public/assets/digimon/ (${digiUiCount} UI SVGs, ${digiCardCount} card images)`
);
