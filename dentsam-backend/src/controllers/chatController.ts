import { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { asyncHandler } from '../utils/asyncHandler';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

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

    const completion = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
    });

    const response = completion.text || '';

    res.status(200).json({ reply: response });
});