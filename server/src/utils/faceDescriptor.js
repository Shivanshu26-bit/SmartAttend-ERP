const cosineSimilarity = (descriptorA, descriptorB) => {
  if (!Array.isArray(descriptorA) || !Array.isArray(descriptorB)) {
    throw new Error("Face descriptors must be arrays of numbers");
  }

  if (descriptorA.length !== descriptorB.length) {
    throw new Error("Face descriptors must be the same length");
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < descriptorA.length; i += 1) {
    const a = Number(descriptorA[i]);
    const b = Number(descriptorB[i]);

    dotProduct += a * b;
    magnitudeA += a * a;
    magnitudeB += b * b;
  }

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB));
};

const validateDescriptor = (descriptor, expectedLength) => {
  if (!Array.isArray(descriptor) || descriptor.length !== expectedLength) {
    throw new Error(
      `Face descriptor must be an array of ${expectedLength} numbers`,
    );
  }

  for (const value of descriptor) {
    if (typeof value !== "number" || Number.isNaN(value)) {
      throw new Error("Face descriptor values must be numeric");
    }
  }

  return true;
};

module.exports = {
  cosineSimilarity,
  validateDescriptor,
};
