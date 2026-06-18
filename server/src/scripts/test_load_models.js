const path = require('path');
const tf = require('@tensorflow/tfjs');
const faceapi = require('@vladmandic/face-api/dist/face-api.node-wasm.js');

const modelsPath = path.resolve(__dirname, '../../../client/public/models');

async function test() {
  await tf.ready();
  console.log('TF ready, loading models from:', modelsPath);
  
  // Loading the models
  await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
  
  console.log('Models loaded successfully!');
  console.log('ssdMobilenetv1 loaded:', faceapi.nets.ssdMobilenetv1.isLoaded);
  console.log('faceLandmark68Net loaded:', faceapi.nets.faceLandmark68Net.isLoaded);
  console.log('faceRecognitionNet loaded:', faceapi.nets.faceRecognitionNet.isLoaded);
}

test().catch(err => {
  console.error('Error loading models:', err);
});
