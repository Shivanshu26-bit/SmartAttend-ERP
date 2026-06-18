const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const tf = require("@tensorflow/tfjs");
const faceapi = require("@vladmandic/face-api/dist/face-api.node-wasm.js");
const jpeg = require("jpeg-js");

const modelsPath = path.resolve(__dirname, "../../../client/public/models");
const scratchPath = path.resolve(__dirname, "../../scratch");

function getMd5(filePath) {
  const data = fs.readFileSync(filePath);
  return crypto.createHash("md5").update(data).digest("hex");
}

function getDescriptorSha256(descriptor) {
  // Convert descriptor float array to a buffer to hash it
  const buffer = Buffer.from(new Float32Array(descriptor).buffer);
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function getStats(descriptor) {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (const val of descriptor) {
    if (val < min) min = val;
    if (val > max) max = val;
    sum += val;
  }
  return {
    length: descriptor.length,
    first10: descriptor.slice(0, 10),
    min,
    max,
    mean: sum / descriptor.length
  };
}

function cosineSimilarity(a, b) {
  let dotProduct = 0;
  let mA = 0;
  let mB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    mA += a[i] * a[i];
    mB += b[i] * b[i];
  }
  return dotProduct / (Math.sqrt(mA) * Math.sqrt(mB));
}

function euclideanDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

async function main() {
  await tf.ready();
  console.log("Loading face-api models...");
  await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
  console.log("Models loaded successfully.\n");

  const pEnroll = path.join(scratchPath, "sample1.jpg");
  const pAttend = path.join(scratchPath, "sample2.jpg");

  if (!fs.existsSync(pEnroll) || !fs.existsSync(pAttend)) {
    console.error("Test images not found! Please run the proof script first to download them.");
    process.exit(1);
  }

  // 1. File Capture Details
  const enrollSize = fs.statSync(pEnroll).size;
  const attendSize = fs.statSync(pAttend).size;
  const enrollHash = getMd5(pEnroll);
  const attendHash = getMd5(pAttend);

  console.log("=== IMAGE CAPTURE VALIDATION ===");
  console.log(`Enrollment Image Size: ${enrollSize} bytes`);
  console.log(`Enrollment Image MD5 Hash: ${enrollHash}`);
  console.log(`Attendance Image Size: ${attendSize} bytes`);
  console.log(`Attendance Image MD5 Hash: ${attendHash}`);
  console.log(`Hashes differ? ${enrollHash !== attendHash ? "YES" : "NO"}\n`);

  // 2. Decode and Inference Enrollment
  const bEnroll = fs.readFileSync(pEnroll);
  const decEnroll = jpeg.decode(bEnroll, { formatAsRGBA: true });
  const tEnroll = tf.tensor3d(decEnroll.data, [decEnroll.height, decEnroll.width, 4], "int32");
  const rgbEnroll = tEnroll.slice([0, 0, 0], [-1, -1, 3]);
  tEnroll.dispose();

  const dEnroll = await faceapi.detectSingleFace(rgbEnroll).withFaceLandmarks().withFaceDescriptor();
  if (!dEnroll) throw new Error("No face detected in enrollment image.");
  const descEnroll = Array.from(dEnroll.descriptor);
  rgbEnroll.dispose();

  // 3. Decode and Inference Attendance
  const bAttend = fs.readFileSync(pAttend);
  const decAttend = jpeg.decode(bAttend, { formatAsRGBA: true });
  const tAttend = tf.tensor3d(decAttend.data, [decAttend.height, decAttend.width, 4], "int32");
  const rgbAttend = tAttend.slice([0, 0, 0], [-1, -1, 3]);
  tAttend.dispose();

  const dAttend = await faceapi.detectSingleFace(rgbAttend).withFaceLandmarks().withFaceDescriptor();
  if (!dAttend) throw new Error("No face detected in attendance image.");
  const descAttend = Array.from(dAttend.descriptor);
  rgbAttend.dispose();

  // 4. Descriptor Analysis
  const statsEnroll = getStats(descEnroll);
  const statsAttend = getStats(descAttend);

  const hashEnroll = getDescriptorSha256(descEnroll);
  const hashAttend = getDescriptorSha256(descAttend);

  console.log("=== DESCRIPTOR FORENSIC INSPECTION ===");
  console.log("Enrollment Descriptor:");
  console.log(`  Length: ${statsEnroll.length}`);
  console.log(`  First 10 values: [${statsEnroll.first10.map(v => v.toFixed(6)).join(", ")}]`);
  console.log(`  Min: ${statsEnroll.min.toFixed(6)}`);
  console.log(`  Max: ${statsEnroll.max.toFixed(6)}`);
  console.log(`  Mean: ${statsEnroll.mean.toFixed(6)}`);
  console.log(`  SHA-256 Checksum: ${hashEnroll}`);
  console.log("");
  console.log("Attendance Descriptor:");
  console.log(`  Length: ${statsAttend.length}`);
  console.log(`  First 10 values: [${statsAttend.first10.map(v => v.toFixed(6)).join(", ")}]`);
  console.log(`  Min: ${statsAttend.min.toFixed(6)}`);
  console.log(`  Max: ${statsAttend.max.toFixed(6)}`);
  console.log(`  Mean: ${statsAttend.mean.toFixed(6)}`);
  console.log(`  SHA-256 Checksum: ${hashAttend}`);
  console.log("");

  // 5. Similarity Calculations
  const cosSim = cosineSimilarity(descEnroll, descAttend);
  const eucDist = euclideanDistance(descEnroll, descAttend);

  console.log("=== SIMILARITY METRIC VALIDATION ===");
  console.log(`Cosine Similarity: ${cosSim.toFixed(8)}`);
  console.log(`Euclidean Distance: ${eucDist.toFixed(8)}`);
  console.log("");

  // 6. Model Weight Files Count
  const files = fs.readdirSync(modelsPath);
  console.log("=== MODEL WEIGHTS VALIDATION ===");
  console.log(`Models Folder: ${modelsPath}`);
  console.log(`Model Weight Files Count: ${files.length} files`);
  console.log(`Files list: ${files.join(", ")}`);
}

main().catch(console.error);
