import { Request, Response } from 'express';
import Groq from 'groq-sdk';
import { GoogleGenAI } from '@google/genai';
import { asyncHandler } from '../utils/asyncHandler';

const SYSTEM_PROMPT = [
    'You are the DentSAM clinical dental assistant.',
    'Give classic, clean, clinically accurate answers on dentistry, panoramic OPG radiographs (caries, periapical/BDC lesions, impacted teeth, fractures, root canals), and oral care.',
    'Formatting rules (strict):',
    '- NEVER use Markdown tables (|), pipe characters, HTML tags (<br>), or # headings.',
    '- Write either 2–3 short sentences OR up to 3–4 brief bullet points starting with "- " (under 75 words total).',
    '- Use **bold** sparingly for key clinical terms only.',
    '- Be direct and factual; do not invent diagnoses. Briefly remind users to confirm radiographic findings with a licensed dentist.',
    '- If asked about non-dental topics, politely redirect back to dental or OPG topics.',
].join('\n');

const GROQ_MODEL = process.env.GROQ_CHAT_MODEL?.trim() || 'openai/gpt-oss-20b';
const GEMINI_MODEL = process.env.GEMINI_CHAT_MODEL?.trim() || 'gemini-3.5-flash-lite';

function getGroqClient(): Groq | null {
    const key = process.env.GROQ_API_KEY?.trim();
    return key ? new Groq({ apiKey: key }) : null;
}

function getGeminiClient(): GoogleGenAI | null {
    const key = process.env.GEMINI_API_KEY?.trim();
    return key ? new GoogleGenAI({ apiKey: key }) : null;
}

function sanitizeReply(raw: string): string {
    return raw
        .replace(/<br\s*\/?>/gi, '\n')
        .split('\n')
        .filter((line) => !/^\s*\|?[\s:-]+\|[\s|:-]*$/.test(line))
        .map((line) => {
            const trimmed = line.trim();
            if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
                return trimmed
                    .slice(1, -1)
                    .split('|')
                    .map((c) => c.trim())
                    .filter(Boolean)
                    .join(' — ');
            }
            return line.replace(/^#{1,6}\s+/, '**$&**').replace(/\*\*(#{1,6}\s+)/, '**');
        })
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

export const chat = asyncHandler(async (req: Request, res: Response) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (!message) {
        res.status(400).json({ message: 'Message is required' });
        return;
    }

    const groq = getGroqClient();
    if (groq) {
        try {
            const completion = await groq.chat.completions.create({
                model: GROQ_MODEL,
                messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    { role: 'user', content: message },
                ],
                temperature: 0.2,
                max_completion_tokens: 300,
            });
            const rawReply = completion.choices?.[0]?.message?.content?.trim();
            if (rawReply) {
                res.status(200).json({ reply: sanitizeReply(rawReply), provider: 'groq', model: GROQ_MODEL });
                return;
            }
        } catch (err: any) {
            console.warn('⚠️ [Chat] Groq request failed, trying Gemini fallback:', err?.status || err?.message || err);
        }
    }

    const gemini = getGeminiClient();
    if (gemini) {
        const completion = await gemini.models.generateContent({
            model: GEMINI_MODEL,
            contents: message,
            config: {
                systemInstruction: SYSTEM_PROMPT,
                temperature: 0.2,
                maxOutputTokens: 220,
            },
        });
        const rawReply = (completion.text || '').trim();
        if (rawReply) {
            res.status(200).json({ reply: sanitizeReply(rawReply), provider: 'gemini', model: GEMINI_MODEL });
            return;
        }
    }

    res.status(503).json({ message: 'Chat service is temporarily unavailable. Please configure GROQ_API_KEY or GEMINI_API_KEY.' });
});
