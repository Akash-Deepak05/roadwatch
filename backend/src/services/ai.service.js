/**
 * src/services/ai.service.js
 *
 * AI IMAGE CLASSIFICATION using Google Gemini API (free tier)
 *
 * WHY Gemini?
 *   - Google Gemini 2.0 Flash is free with a generous quota:
 *       15 requests/minute, 1,500 requests/day (as of 2024)
 *   - Gemini Flash is multimodal — it reads images natively
 *   - No model training or fine-tuning required
 *   - Better accuracy than simple rule-based classification
 *
 * GET YOUR FREE API KEY:
 *   1. Go to https://aistudio.google.com/
 *   2. Click "Get API key" → "Create API key"
 *   3. Copy the key into your .env file as GEMINI_API_KEY
 *
 * HOW IT WORKS:
 *   1. Read the uploaded image as a base64 buffer
 *   2. Send to Gemini with a structured prompt asking for JSON output
 *   3. Parse the JSON response → { issueType, confidence, suggestedSeverity }
 *
 * FALLBACK:
 *   If the API key is not set or the request fails, falls back to the
 *   deterministic mock so the app always works even without an API key.
 */
const fs   = require('fs');
const path = require('path');

// ── Gemini Client ─────────────────────────────────────────────────────────────
let genAI = null;
let geminiModel = null;

const initGemini = () => {
  if (!process.env.GEMINI_API_KEY) return false;
  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // gemini-2.0-flash-lite is the fastest free model; use gemini-1.5-pro for best accuracy
    geminiModel = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });
    return true;
  } catch (err) {
    console.warn('[AI] Failed to initialise Gemini client:', err.message);
    return false;
  }
};

// ── Gemini Classification ─────────────────────────────────────────────────────
const classifyWithGemini = async (filePath) => {
  if (!geminiModel && !initGemini()) {
    throw new Error('Gemini API key not configured');
  }

  // Read image as base64
  const imageBuffer = fs.readFileSync(filePath);
  const base64Image = imageBuffer.toString('base64');
  const mimeType    = filePath.endsWith('.png') ? 'image/png' : 'image/jpeg';

  const prompt = `You are an expert road condition inspector AI.
Analyze this road/infrastructure image and identify any defects or issues.

Return ONLY a valid JSON object with exactly these fields:
{
  "issueType": "<one of: Pothole, Crack, Flooding, Damaged Sign, Broken Streetlight, Road Debris, Other>",
  "confidence": <float between 0.0 and 1.0>,
  "suggestedSeverity": "<one of: Low, Medium, High, Critical>",
  "description": "<one sentence describing what you see>"
}

Severity guidelines:
- Low: Minor cosmetic issue, no immediate safety risk
- Medium: Moderate damage, may worsen if untreated
- High: Significant damage affecting vehicle safety
- Critical: Immediate danger, road should be closed

If the image does not show a road defect, return issueType "Other" with low confidence.
Respond with ONLY the JSON object, no markdown, no explanation.`;

  const result = await geminiModel.generateContent([
    prompt,
    {
      inlineData: {
        mimeType,
        data: base64Image,
      },
    },
  ]);

  const text = result.response.text().trim();

  // Strip markdown code fences if Gemini wrapped the JSON
  const jsonText = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
  const parsed   = JSON.parse(jsonText);

  // Validate and normalize the response
  const VALID_TYPES      = ['Pothole', 'Crack', 'Flooding', 'Damaged Sign', 'Broken Streetlight', 'Road Debris', 'Other'];
  const VALID_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

  return {
    issueType:          VALID_TYPES.includes(parsed.issueType)           ? parsed.issueType          : 'Other',
    confidence:         Math.min(1, Math.max(0, parseFloat(parsed.confidence) || 0.5)),
    suggestedSeverity:  VALID_SEVERITIES.includes(parsed.suggestedSeverity) ? parsed.suggestedSeverity : 'Medium',
    description:        parsed.description || '',
    modelVersion:       'gemini-2.0-flash-lite',
  };
};

// ── Deterministic Mock (fallback when no API key) ─────────────────────────────
const ISSUE_TYPES  = ['Pothole', 'Crack', 'Flooding', 'Damaged Sign', 'Broken Streetlight', 'Road Debris'];
const SEVERITIES   = ['Low', 'Medium', 'High', 'Critical'];

const deterministicHash = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

const classifyWithMock = (filename) => {
  const seed       = deterministicHash(filename);
  const issueType  = ISSUE_TYPES[seed % ISSUE_TYPES.length];
  const severity   = SEVERITIES[(seed >> 2) % SEVERITIES.length];
  const confidence = parseFloat((0.65 + (seed % 33) / 100).toFixed(2));
  return { issueType, confidence, suggestedSeverity: severity, description: 'Mock classification', modelVersion: 'mock-v1.0' };
};

// ── Public API ────────────────────────────────────────────────────────────────
/**
 * Classify a road-defect image.
 *
 * Tries Gemini API first; falls back to deterministic mock if unavailable.
 *
 * @param {string} filePath   Absolute path to the uploaded image file
 * @param {string} filename   Original filename (used for fallback seeding)
 * @returns {object}  { issueType, confidence, suggestedSeverity, description, modelVersion }
 */
const classifyImage = async (filePath, filename) => {
  // Use Gemini if API key is configured and image file exists
  if (process.env.GEMINI_API_KEY && filePath && fs.existsSync(filePath)) {
    try {
      console.log('[AI] Classifying image with Gemini API…');
      const result = await classifyWithGemini(filePath);
      console.log(`[AI] Gemini result: ${result.issueType} (${Math.round(result.confidence * 100)}% confidence, severity: ${result.suggestedSeverity})`);
      return result;
    } catch (err) {
      console.warn('[AI] Gemini classification failed, using mock fallback:', err.message);
    }
  } else if (!process.env.GEMINI_API_KEY) {
    console.log('[AI] GEMINI_API_KEY not set — using mock classification. Add key to .env for real AI results.');
  }

  // Fallback: deterministic mock
  return classifyWithMock(filename || path.basename(filePath || 'unknown'));
};

module.exports = { classifyImage };
