const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
global.util = require('util');

const tf = require('@tensorflow/tfjs');
const faceapi = require('@vladmandic/face-api/dist/face-api.js');

console.log('TF Version:', tf.version.tfjs);
console.log('FaceAPI imported successfully:', Object.keys(faceapi).slice(0, 10));


