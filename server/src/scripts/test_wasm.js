const tf = require('@tensorflow/tfjs');
const faceapi = require('@vladmandic/face-api/dist/face-api.node-wasm.js');
console.log('Successfully imported node-wasm faceapi:', Object.keys(faceapi).slice(0, 10));
