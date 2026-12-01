import { fetchAvailableModels } from '../server/ai/groqService.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const data = await fetchAvailableModels(process.env.GROQ_API_KEY);
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Failed to load models' });
  }
}
