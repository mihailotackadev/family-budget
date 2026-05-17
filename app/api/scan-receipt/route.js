import Anthropic from '@anthropic-ai/sdk';

export async function POST(request) {
  try {
    const { images } = await request.json();

    if (!images || images.length === 0) {
      return Response.json({ error: 'No images provided' }, { status: 400 });
    }

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const content = [
      ...images.map(img => ({
        type: 'image',
        source: {
          type: 'base64',
          media_type: img.mediaType,
          data: img.data,
        },
      })),
      {
        type: 'text',
        text: `You are scanning a receipt. Extract all purchased items.
Return ONLY a valid JSON array. No markdown, no backticks, no explanation. Just the raw JSON array.

Format each item as:
{"description": "item name", "amount": 12.50, "category": "food"}

Category must be one of: food, chemicals, clothing, transport, health, entertainment, utilities, other

Rules:
- If multiple photos overlap, deduplicate items
- For weighted items (e.g. 1.37 kg × 189.00/kg), use the total price paid
- Round amounts to 2 decimal places
- Skip subtotals, tax lines, totals, bag fees (keep bag fee only if it's a real product)
- Use the currency amount as-is (no conversion)

Return only the JSON array.`,
      },
    ];

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{ role: 'user', content }],
    });

    const text = response.content[0].text.trim();
    const clean = text.replace(/```json|```/g, '').trim();
    const items = JSON.parse(clean);

    return Response.json({ items });
  } catch (err) {
    console.error('Scan error:', err);
    return Response.json({ error: 'Failed to scan receipt' }, { status: 500 });
  }
}
