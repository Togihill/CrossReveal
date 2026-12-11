const fs = require('node:fs');
const path = require('node:path');
const dir = process.argv[2] || 'www';
for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.html'))) {
  const filename = path.join(dir, file);
  const html = fs.readFileSync(filename, 'utf8');
  if (!html.includes('</head>')) throw new Error(`Missing head in ${filename}`);
  if (!html.includes('crossreveal-polish.css')) {
    fs.writeFileSync(filename, html.replace('</head>', '<link rel="stylesheet" href="crossreveal-polish.css"><script defer src="crossreveal-polish.js"></script></head>'));
  }
}
