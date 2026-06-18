const fs = require('fs');
const https = require('https');
const path = require('path');

const url = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/face_recognition_model-shard2';
const dest = path.resolve(__dirname, '../../../client/public/models/face_recognition_model-shard2');

console.log('Downloading shard from:', url);
console.log('Saving to:', dest);

const file = fs.createWriteStream(dest);
https.get(url, (response) => {
  if (response.statusCode !== 200) {
    console.error('Failed to download, status code:', response.statusCode);
    return;
  }
  response.pipe(file);
  file.on('finish', () => {
    file.close();
    console.log('Download complete!');
  });
}).on('error', (err) => {
  fs.unlink(dest, () => {});
  console.error('Error downloading:', err);
});
