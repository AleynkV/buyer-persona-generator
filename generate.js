export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { product, industry, target } = req.body;

  if (!product || !industry || !target) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const systemPrompt = `You are a senior marketing strategist. Generate a detailed, realistic buyer persona. Return ONLY a valid JSON object — no markdown, no backticks, no explanation. Schema:
{
  "name": "string",
  "job_title": "string",
  "location": "string (City, Country)",
  "age_range": "string (e.g. 32–40)",
  "income": "string (e.g. $75k–$95k/yr)",
  "education": "string",
  "personality_traits": ["string","string","string"],
  "values": ["string","string","string"],
  "pain_points": ["string","string","string","string"],
  "preferred_channels": ["string","string","string","string"],
  "messaging_angles": ["string","string","string"],
  "objections": ["string","string","string"],
  "quote": "string (1–2 sentence authentic quote this persona might say about their challenge)"
}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: `Product/Service: ${product}\nIndustry: ${industry}\nTarget Market: ${target}`
          }
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({ error: 'Anthropic API error', detail: data });
    }

    const raw = data.content.map(b => b.text || '').join('');
    const persona = JSON.parse(raw.replace(/```json|```/g, '').trim());

    return res.status(200).json(persona);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
