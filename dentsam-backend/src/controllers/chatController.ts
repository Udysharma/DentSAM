import { Request, Response } from 'express';
import Groq from 'groq-sdk';
import { asyncHandler } from '../utils/asyncHandler';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const chat = asyncHandler(async (req: Request, res: Response) => {
    const { message } = req.body;

    if (!message) {
        res.status(400).json({ message: 'Message is required' });
        return;
    }

    const prompt = `You are a helpful dental assistant for DentSAM clinic. 
    Answer only dental and health related questions in a friendly way.
    If question is not related to dental health, politely redirect to dental topics.
    Keep answers short and simple.
    Question: ${message}`;

    const completion = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500,
    });

    const response = completion.choices[0].message.content || '';

    res.status(200).json({ reply: response });
});