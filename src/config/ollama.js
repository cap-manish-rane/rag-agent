const { ChatOllama } = require('@langchain/ollama');

const SUPPORTED_MODELS = ['llama3.2', 'mistral'];

function createOllamaClient(model = process.env.DEFAULT_MODEL || 'llama3.2') {
  if (!SUPPORTED_MODELS.includes(model)) {
    throw new Error(`Unsupported model: ${model}. Supported: ${SUPPORTED_MODELS.join(', ')}`);
  }
  return new ChatOllama({
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    model,
    temperature: 0.3,
    format: 'json',
  });
}

async function checkOllamaHealth() {
  try {
    const axios = require('axios');
    const res = await axios.get(`${process.env.OLLAMA_BASE_URL || 'http://localhost:11434'}/api/tags`, { timeout: 3000 });
    return { healthy: true, models: res.data.models?.map((m) => m.name) || [] };
  } catch (err) {
    return { healthy: false, error: err.message };
  }
}

module.exports = { createOllamaClient, checkOllamaHealth, SUPPORTED_MODELS };
