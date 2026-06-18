const fs = require('fs');
const https = require('https');
const path = require('path');
const tf = require('@tensorflow/tfjs');
const faceapi = require('@vladmandic/face-api/dist/face-api.node-wasm.js');
const jpeg = require('jpeg-js');

const modelsPath = path.resolve(__dirname, '../../../client/public/models');
const sampleUrl = 'https://raw.githubusercontent.com/vladmandic/face-api/master/demo/sample1.jpg';
const tempImagePath = path.resolve(__dirname, '../../scratch/sample1.jpg');

// Ensure scratch directory exists
const scratchDir = path.dirname(tempImagePath);
if (!fs.existsSync(scratchDir)) {
  fs.mkdirSync(scratchDir, { recursive: true });
}

function downloadSampleImage() {
  return new Promise((resolve, reject) => {
    console.log('Downloading sample face image...');
    const file = fs.createWriteStream(tempImagePath);
    https.get(sampleUrl, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(tempImagePath, () => {});
      reject(err);
    });
  });
}

async function run() {
  await tf.ready();
  console.log('Loading models...');
  await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
  console.log('Models loaded.');

  if (!fs.existsSync(tempImagePath)) {
    await downloadSampleImage();
  }

  const imageBuffer = fs.readFileSync(tempImagePath);
  const base64Str = imageBuffer.toString('base64');
  console.log('Base64 length:', base64Str.length);

  // Decode to Tensor
  const rawImageData = jpeg.decode(imageBuffer, { formatAsRGBA: true });
  const rgbaTensor = tf.tensor3d(rawImageData.data, [rawImageData.height, rawImageData.width, 4], 'int32');
  const rgbTensor = rgbaTensor.slice([0, 0, 0], [-1, -1, 3]);
  rgbaTensor.dispose();

  console.log('Decoded tensor shape:', rgbTensor.shape);

  // Run face-api detection
  const detection = await faceapi.detectSingleFace(rgbTensor).withFaceLandmarks().withFaceDescriptor();
  
  if (detection) {
    console.log('Face detected!');
    console.log('Descriptor dimensions:', detection.descriptor.length);
    console.log('Descriptor preview:', Array.from(detection.descriptor).slice(0, 10));
  } else {
    console.log('No face detected.');
  }

  rgbTensor.dispose();
}

run().catch(console.error);
