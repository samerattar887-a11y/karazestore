

import { GoogleGenAI, Content } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // In a real app, you might want to handle this more gracefully.
  // For this context, we assume the key is available.
  console.warn("Gemini API key is not set in environment variables.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });
const model = 'gemini-2.5-flash';

export const getChatbotResponse = async (userMessage: string, chatHistory: Content[], systemPrompt: string) => {
  try {
    // FIX: Use `generateContent` for stateless chat history.
    // This is more efficient than creating a new chat session for each message.
    const contents: Content[] = [
      ...chatHistory,
      {
        role: "user",
        parts: [{ text: userMessage }],
      },
    ];

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    // FIX: Ensure a string is always returned. The Gemini API can return undefined if there's no text content.
    return response.text ?? "عذراً، لم أتمكن من إنشاء رد. يرجى المحاولة مرة أخرى.";
  } catch (error) {
    console.error("Error getting response from Gemini API:", error);
    return "عذراً، حدث خطأ ما. يرجى المحاولة مرة أخرى.";
  }
};