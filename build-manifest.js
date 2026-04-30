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

// Move HTML files to root of dist and fix asset paths
const moveHtmlToRoot = (fileName, srcDir) => {
  const src = path.join(__dirname, 'dist', 'src', srcDir, fileName);
  const dest = path.join(__dirname, 'dist', fileName);
  
  if (fs.existsSync(src)) {
    let content = fs.readFileSync(src, 'utf-8');
    // Fix asset paths to be relative
    content = content.replace(/src="\/assets\//g, 'src="assets/');
    content = content.replace(/href="\/assets\//g, 'href="assets/');
    fs.writeFileSync(dest, content);
    console.log(`${fileName} moved to dist root with fixed paths`);
  }
};

moveHtmlToRoot('newtab.html', 'newtab');
moveHtmlToRoot('settings.html', 'settings');

// Clean up src directory
const distSrcDir = path.join(__dirname, 'dist', 'src');
if (fs.existsSync(distSrcDir)) {
  fs.rmSync(distSrcDir, { recursive: true, force: true });
}
