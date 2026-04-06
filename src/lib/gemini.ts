import { SlideshowItem } from './types';

const GEMINI_TEXT_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const GEMINI_IMAGE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent';

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set');
  return key;
}

export async function generateItemList(
  theme: string,
  numSlides: number
): Promise<Array<{ name: string; price: number; overlay: string }>> {
  const apiKey = getApiKey();
  const prompt = `Generate a list of exactly ${numSlides} items for a TikTok slideshow about "${theme}" for resellers. Each item should be something people commonly find and can resell for profit.

For each item, provide:
- name: the item name (short, 2-4 words)
- price: realistic resale price in USD (number only)
- overlay: short text overlay for the slide (e.g. "Worth $45+" or "Sells for $30-50")

IMPORTANT: Do not use em dashes (--) anywhere. Use commas or periods instead.

Return ONLY valid JSON array, no markdown, no code fences:
[{"name": "Item Name", "price": 45, "overlay": "Worth $45+"}]`;

  const response = await fetch(`${GEMINI_TEXT_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini text API error: ${response.status} ${err}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('No text in Gemini response');

  // Extract JSON from response (handle markdown code fences)
  let jsonStr = text.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1].trim();
  }

  const items = JSON.parse(jsonStr);
  return items.slice(0, numSlides);
}

export async function generateProductImage(
  itemName: string
): Promise<Buffer> {
  const apiKey = getApiKey();
  const prompt = `Product photograph of ${itemName} on a clean white or light wood surface. Natural window lighting, slightly overhead angle. Realistic iPhone photo style. No text, no labels, no watermarks. Simple clean background.`;

  const response = await fetch(`${GEMINI_IMAGE_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['IMAGE', 'TEXT'],
      },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini image API error: ${response.status} ${err}`);
  }

  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts;
  if (!parts) throw new Error('No parts in Gemini image response');

  for (const part of parts) {
    if (part.inlineData?.data) {
      return Buffer.from(part.inlineData.data, 'base64');
    }
  }

  throw new Error('No image data in Gemini response');
}

export async function generateCaption(
  theme: string,
  items: SlideshowItem[]
): Promise<{ caption: string; hashtags: string[] }> {
  const apiKey = getApiKey();
  const itemNames = items.map(i => i.name).join(', ');

  const prompt = `Write a TikTok caption for a slideshow about "${theme}" featuring these items: ${itemNames}.

Rules:
- Call to action: "Search 'Reclaim' on the App Store"
- Include "Save this" somewhere in the caption
- Include "Follow for Part 2" as a series hook
- Keep it punchy and engaging
- Do NOT use em dashes (--) anywhere. Use commas or periods instead.
- Generate 8-12 relevant hashtags

Return ONLY valid JSON, no markdown, no code fences:
{"caption": "the caption text", "hashtags": ["hashtag1", "hashtag2"]}`;

  const response = await fetch(`${GEMINI_TEXT_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini text API error: ${response.status} ${err}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('No text in Gemini caption response');

  let jsonStr = text.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1].trim();
  }

  return JSON.parse(jsonStr);
}
