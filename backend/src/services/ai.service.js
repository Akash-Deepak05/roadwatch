/**
 * src/services/ai.service.js
 *
 * AI IMAGE CLASSIFICATION using Google Gemini 3.5 Flash Lite (free tier)
 *
 * SDK: @google/genai (the modern Google AI SDK, supports Gemini 2.x/3.x)
 *
 * WHY Gemini 3.5 Flash Lite?
 *   - Free with a generous quota (15 req/min, 1,500 req/day)
 *   - Multimodal — reads images natively with no extra setup
 *   - Faster and cheaper than Pro models; excellent for classification tasks
 *   - No model training or fine-tuning required
 *
 * GET YOUR FREE API KEY:
 *   1. Go to https://aistudio.google.com/
 *   2. Click "Get API key" → "Create API key"
 *   3. Copy into backend/.env as: GEMINI_API_KEY=your_key
 *
 * HOW IT WORKS:
 *   1. Read uploaded image as base64
 *   2. Send to Gemini with a structured JSON prompt
 *   3. Parse response → { issueType, confidence, suggestedSeverity, description }
 *
 * FALLBACK:
 *   If API key is missing or request fails, uses a deterministic mock so the
 *   app always works — even in development without a key.
 */
const fs   = require('fs');
const path = require('path');

// ── Gemini Client (lazy init) ─────────────────────────────────────────────────
let aiClient = null;

const getClient = () => {
  if (aiClient) return aiClient;
  if (!process.env.GEMINI_API_KEY) return null;
  try {
    const { GoogleGenAI } = require('@google/genai');
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    return aiClient;
  } catch (err) {
    console.warn('[AI] Failed to init Gemini client:', err.message);
    return null;
  }
};

// Current best free model — update here if Google releases a newer version
const GEMINI_MODEL = 'gemini-3.5-flash-lite';

// ── Gemini Classification ─────────────────────────────────────────────────────
const classifyWithGemini = async (filePath) => {
  const client = getClient();
  if (!client) throw new Error('Gemini API key not configured');

  const imageBuffer = fs.readFileSync(filePath);
  const base64Image = imageBuffer.toString('base64');
  const ext      = path.extname(filePath).toLowerCase();
  const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

  const prompt = `You are an expert road condition inspector AI.
Analyze this road/infrastructure image and identify any visible defects or hazards.

Return ONLY a valid JSON object with exactly these fields — no markdown, no explanation:
{
  "issueType": "<one of: Pothole, Crack, Flooding, Damaged Sign, Broken Streetlight, Road Debris, Other>",
  "confidence": <number between 0.0 and 1.0>,
  "suggestedSeverity": "<one of: Low, Medium, High, Critical>",
  "description": "<one concise sentence describing what you see>"
}

Severity guidelines:
- Low: Minor cosmetic issue, no immediate safety risk
- Medium: Moderate damage, may worsen if untreated
- High: Significant damage affecting vehicle safety
- Critical: Immediate danger to road users

If the image does not clearly show a road defect, return issueType "Other" with confidence below 0.5.`;

  const result = await client.models.generateContent({
    model:    GEMINI_MODEL,
    contents: [
      { text: prompt },
      {
        inlineData: { mimeType, data: base64Image },
      },
    ],
  });

  const raw      = result.text.trim();
  // Strip markdown fences if Gemini wraps the response
  const jsonText = raw.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim();
  const parsed   = JSON.parse(jsonText);

  const VALID_TYPES      = ['Pothole', 'Crack', 'Flooding', 'Damaged Sign', 'Broken Streetlight', 'Road Debris', 'Other'];
  const VALID_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

  return {
    issueType:         VALID_TYPES.includes(parsed.issueType)             ? parsed.issueType         : 'Other',
    confidence:        Math.min(1, Math.max(0, parseFloat(parsed.confidence) || 0.5)),
    suggestedSeverity: VALID_SEVERITIES.includes(parsed.suggestedSeverity) ? parsed.suggestedSeverity : 'Medium',
    description:       String(parsed.description || '').slice(0, 300),
    modelVersion:      GEMINI_MODEL,
  };
};

// ── Deterministic Mock (used when no API key or Gemini call fails) ────────────
const ISSUE_TYPES = ['Pothole', 'Crack', 'Flooding', 'Damaged Sign', 'Broken Streetlight', 'Road Debris'];
const SEVERITIES  = ['Low', 'Medium', 'High', 'Critical'];

const deterministicHash = (str) => {
  let h = 0;
  for (let i = 0; i < str.length; i++) { h = (h << 5) - h + str.charCodeAt(i); h |= 0; }
  return Math.abs(h);
};

const classifyWithMock = (filename) => {
  const seed = deterministicHash(filename);
  return {
    issueType:         ISSUE_TYPES[seed % ISSUE_TYPES.length],
    confidence:        parseFloat((0.65 + (seed % 33) / 100).toFixed(2)),
    suggestedSeverity: SEVERITIES[(seed >> 2) % SEVERITIES.length],
    description:       'Mock classification — add GEMINI_API_KEY to .env for real AI results.',
    modelVersion:      'mock-v1.0',
  };
};

// ── Public API ────────────────────────────────────────────────────────────────
/**
 * Classify a road-defect image.
 * Tries Gemini first, falls back to deterministic mock on any failure.
 *
 * @param {string} filePath  Absolute path to uploaded image
 * @param {string} filename  Original filename (fallback seeding)
 * @returns {Promise<{issueType, confidence, suggestedSeverity, description, modelVersion}>}
 */
const classifyImage = async (filePath, filename) => {
  if (process.env.GEMINI_API_KEY && filePath && fs.existsSync(filePath)) {
    try {
      console.log('[AI] Classifying image with Gemini', GEMINI_MODEL, '...');
      const result = await classifyWithGemini(filePath);
      console.log(`[AI] Result: ${result.issueType} (${Math.round(result.confidence * 100)}% confidence, ${result.suggestedSeverity})`);
      return result;
    } catch (err) {
      console.warn('[AI] Gemini classification failed, using mock fallback:', err.message);
    }
  } else if (!process.env.GEMINI_API_KEY) {
    console.log('[AI] No GEMINI_API_KEY — using mock. Add key to .env for real AI.');
  }

  return classifyWithMock(filename || path.basename(filePath || 'unknown'));
};

module.exports = { classifyImage };
