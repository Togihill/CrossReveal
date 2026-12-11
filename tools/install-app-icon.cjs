const fs = require('node:fs');
const path = require('node:path');
const catalog = 'ios/App/App/Assets.xcassets/AppIcon.appiconset';
const filename = 'AppIcon-512@2x.png';
if (!fs.existsSync(path.join(catalog, 'Contents.json'))) throw new Error('Missing generated app icon catalog');
fs.copyFileSync('assets/app-icon.png', path.join(catalog, filename));
fs.writeFileSync(path.join(catalog, 'Contents.json'), JSON.stringify({
  images: [{filename, idiom: 'universal', platform: 'ios', size: '1024x1024'}],
  info: {author: 'xcode', version: 1}
}, null, 2) + '\n');
