import { Request, Response } from 'express';
import Groq from 'groq-sdk';
import { GoogleGenAI } from '@google/genai';
import { asyncHandler } from '../utils/asyncHandler';

const SYSTEM_PROMPT = [
    'You are the DentSAM clinical dental assistant.',
    'Give accurate, evidence-based answers on dentistry, panoramic OPG radiographs (caries, periapical/BDC lesions, impacted teeth, fractures, root canals), and oral care.',
    'Rules:',
    '- Keep replies short and direct: max 2–4 brief sentences or 3 concise bullet points (under 75 words).',
    '- State only reliable clinical facts; do not invent diagnoses or guess uncertain details.',
    '- Include a brief reminder to verify radiographic findings with a licensed dentist when relevant.',
    '- If asked about unrelated non-dental topics, politely redirect back to dental or OPG topics.',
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
                max_completion_tokens: 320,
            });
            const reply = completion.choices?.[0]?.message?.content?.trim();
            if (reply) {
                res.status(200).json({ reply, provider: 'groq', model: GROQ_MODEL });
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
        const reply = (completion.text || '').trim();
        if (reply) {
            res.status(200).json({ reply, provider: 'gemini', model: GEMINI_MODEL });
            return;
        }
    }

    res.status(503).json({ message: 'Chat service is temporarily unavailable. Please configure GROQ_API_KEY or GEMINI_API_KEY.' });
});
