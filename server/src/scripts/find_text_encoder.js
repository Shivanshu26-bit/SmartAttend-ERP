const fs = require('fs');
const content = fs.readFileSync('node_modules/@vladmandic/face-api/dist/face-api.js', 'utf8');
const targetStr = 'BR=';
let index = -1;
while ((index = content.indexOf(targetStr, index + 1)) !== -1) {
  console.log('--- Found BR= at index:', index);
  console.log(content.slice(Math.max(0, index - 100), index + 100));
}



