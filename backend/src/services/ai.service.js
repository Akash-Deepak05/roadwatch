/**
 * src/services/ai.service.js
 *
 * AI FEATURE — MOCK IMPLEMENTATION
 *
 * This service provides image classification for road defects.
 * It is implemented as a MOCK for local development and portfolio demonstration.
 *
 * WHY A MOCK?
 *   A real model would require:
 *     - A trained CNN/ViT model (TensorFlow.js, ONNX, or external API)
 *     - GPU inference or a cloud ML endpoint (AWS SageMaker, Google Vision API, etc.)
 *   These dependencies are expensive and unnecessary for demonstrating the
 *   full-stack architecture. The mock produces realistic outputs deterministically.
 *
 * HOW TO PLUG IN A REAL MODEL:
 *   Replace the body of `classifyImage()` with a call to your model/API.
 *   The return shape must remain: { issueType, confidence, suggestedSeverity, modelVersion }
 *   Nothing else in the codebase needs to change.
 *
 * Example real integrations:
 *   - Google Cloud Vision API:  vision.labelDetection(imageBuffer)
 *   - AWS Rekognition:          rekognition.detectLabels({ Image: { S3Object: ... } })
 *   - Roboflow hosted model:    fetch(`https://detect.roboflow.com/<model>?api_key=...`)
 *   - Local TensorFlow.js:      model.predict(tf.browser.fromPixels(imageBuffer))
 */

const ISSUE_TYPES  = ['Pothole', 'Crack', 'Flooding', 'Damaged Sign', 'Broken Streetlight', 'Road Debris'];
const SEVERITIES   = ['Low', 'Medium', 'High', 'Critical'];

/**
 * Deterministically-seeded pseudo-random based on filename.
 * Produces the same result for the same filename (consistent in demos).
 */
const deterministicHash = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; // Convert to 32-bit int
  }
  return Math.abs(hash);
};

/**
 * Classify a road-defect image.
 *
 * @param {string} filePath     Absolute path to the uploaded image file
 * @param {string} filename     Original filename (used for deterministic seeding)
 * @returns {object}            { issueType, confidence, suggestedSeverity, modelVersion }
 */
const classifyImage = async (filePath, filename) => {
  // Simulate processing delay (remove in production)
  await new Promise((r) => setTimeout(r, 300));

  const seed        = deterministicHash(filename);
  const issueType   = ISSUE_TYPES[seed % ISSUE_TYPES.length];
  const severity    = SEVERITIES[(seed >> 2) % SEVERITIES.length];
  // Confidence between 0.65 and 0.97 — realistic range for an uncertain model
  const confidence  = parseFloat((0.65 + (seed % 33) / 100).toFixed(2));

  return {
    issueType,
    confidence,
    suggestedSeverity: severity,
    modelVersion: 'mock-v1.0',
  };
};

module.exports = { classifyImage };
