import { generateTravelReply } from '../server/ai/groqService.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const { message, history = [], model, pageContext } = body;

    if (!message || !String(message).trim()) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const result = await generateTravelReply({
      message: String(message).trim(),
      history,
      model,
      pageContext,
      apiKey: process.env.GROQ_API_KEY,
    });

    res.status(200).json(result);
  } catch (err) {
    console.error('[api/chat] Error:', err);
    res.status(500).json({
      error: err?.message || 'Could not reach AadiYatra AI advisor right now.',
    });
  }
}
