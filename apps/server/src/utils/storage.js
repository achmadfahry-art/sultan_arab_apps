const fs = require('fs');
const path = require('path');

const UPLOAD_ROOT = process.env.UPLOAD_ROOT || path.resolve(__dirname, '../../../storage');
const AVATARS_DIR = path.join(UPLOAD_ROOT, 'avatars');

function saveAvatarBase64(base64Data, prefix = 'user') {
  if (!base64Data) return null;
  try {
    const cleanData = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(cleanData, 'base64');
    if (!fs.existsSync(AVATARS_DIR)) {
      fs.mkdirSync(AVATARS_DIR, { recursive: true });
    }
    const filename = `${prefix}_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}.jpg`;
    const fullPath = path.join(AVATARS_DIR, filename);
    fs.writeFileSync(fullPath, buffer);
    return `/storage/avatars/${filename}`;
  } catch (err) {
    console.error('[Save Avatar Error]', err.message);
    return null;
  }
}

module.exports = {
  UPLOAD_ROOT,
  AVATARS_DIR,
  saveAvatarBase64
};
