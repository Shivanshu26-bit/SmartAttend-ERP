const tf = require("@tensorflow/tfjs");
const faceapi = require("@vladmandic/face-api/dist/face-api.node-wasm.js");
const path = require("path");
const fs = require("fs");

async function main() {
  console.log("=== Biometric Performance Latency Benchmark ===");

  // 1. Measure TensorFlow initialization
  const tfStart = performance.now();
  await tf.ready();
  const tfEnd = performance.now();
  console.log(`TensorFlow Ready: ${(tfEnd - tfStart).toFixed(2)} ms`);
  console.log(`TensorFlow Backend: ${tf.getBackend()}`);

  // 2. Measure Model Loading from Disk
  const modelsPath = path.resolve(__dirname, "../../../client/public/models");
  console.log(`Loading models from: ${modelsPath}`);
  
  const loadStart = performance.now();
  await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
  const loadEnd = performance.now();
  console.log(`Models Loaded from Disk: ${(loadEnd - loadStart).toFixed(2)} ms`);

  // 3. Create a mock image tensor to run face detection (forward pass)
  const width = 320;
  const height = 240;
  const tensor = tf.tidy(() => {
    return tf.fill([height, width, 3], 128, "int32");
  });

  console.log("Running face detection forward pass (blank image)...");
  const detectStart = performance.now();
  const detection = await faceapi.detectSingleFace(tensor);
  const detectEnd = performance.now();
  console.log(`Face Detection (SSD Mobilenet forward pass): ${(detectEnd - detectStart).toFixed(2)} ms`);

  tensor.dispose();

  // 4. Measure Cosine Similarity matching speed
  const descA = Array.from({ length: 128 }, () => Math.random());
  const descB = Array.from({ length: 128 }, () => Math.random());

  const matchStart = performance.now();
  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;
  for (let i = 0; i < descA.length; i++) {
    const a = descA[i];
    const b = descB[i];
    dotProduct += a * b;
    magnitudeA += a * a;
    magnitudeB += b * b;
  }
  const similarity = dotProduct / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB));
  const matchEnd = performance.now();
  console.log(`Cosine Similarity Match: ${(matchEnd - matchStart).toFixed(4)} ms (result: ${similarity.toFixed(4)})`);
}

main().catch(err => {
  console.error("Benchmark failed:", err);
});
