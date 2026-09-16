// Integration health check — run: node check.js
require('dotenv').config();

console.log('\n🔍 RoadWatch Integration Check\n');
console.log('MongoDB URI: ', process.env.MONGODB_URI ? '✅ Set (' + process.env.MONGODB_URI.slice(0, 35) + '...)' : '❌ Missing');
console.log('Gemini Key:  ', process.env.GEMINI_API_KEY ? '✅ Set (' + process.env.GEMINI_API_KEY.slice(0, 10) + '...)' : '❌ Missing');

if (!process.env.GEMINI_API_KEY) {
  console.log('\n⚠️  No GEMINI_API_KEY — AI will use mock classification.');
  process.exit(0);
}

const { GoogleGenAI } = require('@google/genai');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

console.log('\nTesting Gemini 3.5 Flash Lite...');
ai.models.generateContent({
  model: 'gemini-3.5-flash-lite',
  contents: 'Reply with only the word WORKING',
}).then(r => {
  console.log('✅ Gemini API: ' + r.text.trim());
  console.log('\n🎉 All checks passed!');
  console.log('   → Upload a photo when reporting an incident to get real AI classification\n');
  process.exit(0);
}).catch(e => {
  console.error('❌ Gemini error:', e.message.slice(0, 200));
  if (e.message.includes('API_KEY_INVALID') || e.message.includes('403')) {
    console.error('   → Your key may be invalid. Get a new one at https://aistudio.google.com/');
  }
  process.exit(1);
});
