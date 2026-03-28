import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function processPodcastAudio(audioBase64: string, mimeType: string) {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    You are an expert English listening assistant. 
    Analyze this podcast audio and provide the following in JSON format:
    1. A title for the podcast.
    2. A brief summary (50-80 words).
    3. 5-8 core knowledge points (high-frequency words, phrases, or grammar points) with brief explanations.
    4. A list of segments for intensive listening. Each segment should be 3-15 seconds long, semantically complete.
    For each segment, provide:
    - startTime (in seconds)
    - endTime (in seconds)
    - text (English transcription)
    - translation (Chinese translation)
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          { inlineData: { data: audioBase64, mimeType } }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          knowledgePoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          segments: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                startTime: { type: Type.NUMBER },
                endTime: { type: Type.NUMBER },
                text: { type: Type.STRING },
                translation: { type: Type.STRING }
              },
              required: ["startTime", "endTime", "text", "translation"]
            }
          }
        },
        required: ["title", "summary", "knowledgePoints", "segments"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
}
