import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Copy manifest to dist
const manifestSrc = path.join(__dirname, 'manifest.json');
const manifestDest = path.join(__dirname, 'dist', 'manifest.json');

fs.copyFileSync(manifestSrc, manifestDest);
console.log('Manifest copied to dist/');

// Copy icons to dist
const iconsSrc = path.join(__dirname, 'public', 'icons');
const iconsDest = path.join(__dirname, 'dist', 'icons');

if (fs.existsSync(iconsSrc)) {
  fs.cpSync(iconsSrc, iconsDest, { recursive: true });
  console.log('Icons copied to dist/');
}

// Move newtab.html to root of dist and fix asset paths
const newtabSrc = path.join(__dirname, 'dist', 'src', 'newtab', 'newtab.html');
const newtabDest = path.join(__dirname, 'dist', 'newtab.html');

if (fs.existsSync(newtabSrc)) {
  let newtabContent = fs.readFileSync(newtabSrc, 'utf-8');
  // Fix asset paths to be relative
  newtabContent = newtabContent.replace(/src="\/assets\//g, 'src="assets/');
  newtabContent = newtabContent.replace(/href="\/assets\//g, 'href="assets/');
  fs.writeFileSync(newtabDest, newtabContent);
  console.log('Newtab.html moved to dist root with fixed paths');
  
  // Clean up src directory
  fs.rmSync(path.join(__dirname, 'dist', 'src'), { recursive: true, force: true });
}
