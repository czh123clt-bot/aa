
import { GoogleGenAI, Modality } from "@google/genai";
import type { GenerateContentResponse } from "@google/genai";

const getBase64Data = (dataUrl: string): { mimeType: string; data: string } => {
  const match = dataUrl.match(/^data:(image\/\w+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid data URL format');
  }
  return { mimeType: match[1], data: match[2] };
};

export const editImageWithNanoBanana = async (
  userImage: string,
  referenceImage: string,
  prompt: string
): Promise<{ image: string | null; text: string | null; error?: string }> => {
  try {
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const userImageData = getBase64Data(userImage);
    const referenceImageData = getBase64Data(referenceImage);

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: {
        parts: [
          { inlineData: { data: userImageData.data, mimeType: userImageData.mimeType } },
          { inlineData: { data: referenceImageData.data, mimeType: referenceImageData.mimeType } },
          { text: prompt },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    let generatedImage: string | null = null;
    let generatedText: string | null = null;

    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          generatedImage = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        } else if (part.text) {
          generatedText = part.text;
        }
      }
    }
    
    if (!generatedImage) {
        return { image: null, text: generatedText, error: 'Model did not return an image.' };
    }

    return { image: generatedImage, text: generatedText };
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    return { image: null, text: null, error: (error as Error).message };
  }
};
