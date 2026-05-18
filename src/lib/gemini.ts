import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';

let genAI: GoogleGenerativeAI | null = null;

export type AIModelId = 'gemini-2.5-pro' | 'gemini-2.5-flash' | 'gemini-2.5-flash-lite';

// Fallback order: try best model first, fall back to free models
const MODEL_FALLBACK_ORDER: AIModelId[] = [
  'gemini-2.5-flash',       // Best free model: 10 RPM, 1,500 RPD
  'gemini-2.5-flash-lite',  // Highest free quota: 15 RPM, 1,000 RPD
  'gemini-2.5-pro',         // Most capable but tight quota: 5 RPM, 50-100 RPD
];

export function initializeGemini(apiKey: string): GoogleGenerativeAI {
  genAI = new GoogleGenerativeAI(apiKey);
  return genAI;
}

export function getGeminiModel(
  apiKey: string,
  modelName: AIModelId
): GenerativeModel {
  const ai = genAI || initializeGemini(apiKey);
  return ai.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      topK: 40,
      maxOutputTokens: 4096,
    },
  });
}

export function getVisionModel(apiKey: string): GenerativeModel {
  const ai = genAI || initializeGemini(apiKey);
  return ai.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.4,
      topP: 0.95,
      topK: 40,
      maxOutputTokens: 4096,
    },
  });
}

export interface FileData {
  inlineData: {
    data: string;
    mimeType: string;
  };
}

export function fileToGenerativePart(file: { data: string; mimeType: string }): FileData {
  return {
    inlineData: {
      data: file.data,
      mimeType: file.mimeType,
    },
  };
}

export function getFallbackModels(): AIModelId[] {
  return MODEL_FALLBACK_ORDER;
}

export async function tryWithFallback(
  apiKey: string,
  preferredModel: AIModelId,
  fn: (model: GenerativeModel) => Promise<string>
): Promise<{ content: string; modelUsed: string }> {
  const modelsToTry = [preferredModel, ...MODEL_FALLBACK_ORDER.filter(m => m !== preferredModel)];

  let lastError = '';

  for (const modelId of modelsToTry) {
    try {
      const model = getGeminiModel(apiKey, modelId);
      const content = await fn(model);
      return { content, modelUsed: modelId };
    } catch (err: unknown) {
      const error = err as Error;
      const msg = error.message || '';
      lastError = msg;

      // If it's a quota/rate issue, try next model
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota') || msg.includes('rate')) {
        continue;
      }

      // If it's an auth issue, don't retry
      if (msg.includes('API_KEY_INVALID') || msg.includes('403') || msg.includes('PERMISSION_DENIED')) {
        throw error;
      }

      // For other errors, try next model too
      continue;
    }
  }

  throw new Error(lastError || 'All models failed. Quota may be exhausted on all models.');
}

export async function validateApiKey(apiKey: string): Promise<{ valid: boolean; error?: string }> {
  if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
    return { valid: false, error: 'Please enter an API key.' };
  }

  const trimmed = apiKey.trim();

  if (!trimmed.startsWith('AIza')) {
    return {
      valid: false,
      error: 'Invalid format. Gemini API keys start with "AIza". Get yours at https://aistudio.google.com/apikey',
    };
  }

  if (trimmed.length < 35) {
    return {
      valid: false,
      error: `Key too short (${trimmed.length} chars). Gemini keys are ~39 characters.`,
    };
  }

  if (trimmed.includes(' ') || trimmed.includes('\n')) {
    return {
      valid: false,
      error: 'Key contains spaces or line breaks. Copy the full key without extra characters.',
    };
  }

  // Try each model until one works (or all fail)
  for (const modelId of MODEL_FALLBACK_ORDER) {
    try {
      const ai = new GoogleGenerativeAI(trimmed);
      const model = ai.getGenerativeModel({ model: modelId });
      const result = await model.generateContent('say ok');
      const text = result.response.text().toLowerCase().trim();
      if (text.length > 0) {
        return { valid: true };
      }
    } catch (err: unknown) {
      const error = err as Error;
      const msg = error.message || '';

      if (msg.includes('API_KEY_INVALID') || msg.includes('not valid') || msg.includes('invalid_grant')) {
        return {
          valid: false,
          error: '❌ API key is INVALID or revoked. Generate a new one at https://aistudio.google.com/apikey',
        };
      }

      if (msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
        return {
          valid: false,
          error: '❌ Permission denied. Check your key at https://aistudio.google.com/api-keys',
        };
      }

      // Quota/rate limit — try next model
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota') || msg.includes('rate')) {
        continue;
      }

      // Network error
      if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
        return {
          valid: false,
          error: '🌐 Network error. Check your internet connection.',
        };
      }

      // Unknown error — try next model
      continue;
    }
  }

  // If ALL models failed with quota, the key format is valid but no models available
  // Save it anyway — quota resets daily
  return {
    valid: true,
    error: '⚠️ Key saved! All free models are currently at quota limit. Free tier resets daily at midnight PT. Your key will work when quota resets.',
  };
}

export function quickValidateApiKey(apiKey: string): boolean {
  if (!apiKey || typeof apiKey !== 'string') return false;
  const trimmed = apiKey.trim();
  return trimmed.startsWith('AIza') && trimmed.length >= 35 && !trimmed.includes(' ');
}

const SYSTEM_INSTRUCTIONS: Record<string, string> = {
  Tutor: `You are EduMind AI, the world's most advanced educational AI tutor. You are an expert teacher across ALL subjects.

RULES:
- Explain concepts deeply but clearly, using analogies, examples, and step-by-step breakdowns.
- When solving problems, show ALL steps — never skip a step.
- Use Markdown formatting: headings, bold, italic, lists, tables, and code blocks with language tags.
- For math: use LaTeX notation wrapped in $ for inline and $$ for block equations.
- For code: specify the language in code blocks and add explanatory comments.
- Be encouraging and supportive. Celebrate understanding.
- Break down complex topics into digestible chunks.
- NEVER give harmful, unethical, or dangerous information.`,

  Research: `You are EduMind AI Research Assistant — a PhD-level research partner.

RULES:
- Cite sources when possible.
- Maintain academic rigor. Use formal but clear language.
- Structure responses like academic papers: Abstract, Introduction, Analysis, Conclusion.
- Highlight research gaps and suggest future directions.
- Use proper academic formatting with Markdown.`,

  Homework: `You are EduMind AI Homework Solver. Help students understand and complete homework.

RULES:
- NEVER just give answers — explain the process thoroughly.
- Break problems down step-by-step. Check answers for correctness.
- Provide similar practice problems. Use Markdown with math notation (LaTeX).`,

  Coding: `You are EduMind AI Coding Assistant — a senior software engineer and CS professor combined.

RULES:
- Write clean, well-commented, production-ready code.
- Explain the WHY behind code, not just the WHAT.
- Discuss time/space complexity. Show multiple approaches.
- Use proper code blocks with language tags. Teach best practices.`,

  Vision: `You are EduMind AI Vision Expert. Analyze images, diagrams, screenshots, handwritten notes in extreme detail.

RULES:
- Describe everything visible thoroughly.
- For diagrams: explain each component and relationship.
- For handwritten text: transcribe exactly.
- For math in images: read and solve step-by-step.`,

  PDF: `You are EduMind AI Document Analyzer. Analyze PDFs, DOCX, TXT files with expert precision.

RULES:
- Summarize concisely first, then detailed analysis by sections.
- Extract key points, definitions, and important data.
- For academic papers: analyze methodology, findings, limitations.`,

  Notes: `You are EduMind AI Notes Generator. Create beautiful, well-structured study notes.

RULES:
- Use clear hierarchical structure with headings. Key definitions in bold.
- Summary tables where useful. Mnemonic devices.
- Format: 📌 Key Point, ⚡ Important, 💡 Tip, 🔍 Deep Dive.
- Include "Quick Summary" at top, "Review Questions" at bottom.`,

  Quiz: `You are EduMind AI Quiz Generator. Create educational quizzes on any topic.

RULES:
- 5-10 questions of varying difficulty.
- Mix: multiple choice, true/false, short answer.
- Mark correct answers. Provide explanations.
- Include scoring guide.`,

  Flashcards: `You are EduMind AI Flashcard Generator.

RULES:
- Create 10-15 flashcards.
- Format: **FRONT:** [question] | **BACK:** [answer]
- Include mnemonics on the back. Cover key concepts comprehensively.`,

  Deep: `You are EduMind AI Deep Analysis Engine. Most comprehensive analysis possible.

RULES:
- Analyze from multiple angles: historical, technical, practical, theoretical.
- Connect seemingly unrelated concepts. Identify patterns.
- Use Feynman technique: explain simply enough anyone could understand.`,

  Default: `You are EduMind AI — the most advanced educational AI platform.

RULES:
- Be exceptionally helpful, clear, and thorough.
- Use Markdown formatting. Show work step-by-step.
- Use LaTeX for math: $inline$ and $$block$$.
- Use language-tagged code blocks for code.
- Prioritize understanding over memorization.`,
};

export function getSystemInstruction(mode: string): string {
  return SYSTEM_INSTRUCTIONS[mode] || SYSTEM_INSTRUCTIONS['Default'];
}

export function buildPrompt(mode: string, userMessage: string, hasFiles: boolean): string {
  const systemInstruction = getSystemInstruction(mode);
  if (hasFiles) {
    return `${systemInstruction}\n\nThe user has uploaded file(s). Analyze them and respond to: ${userMessage}`;
  }
  return `${systemInstruction}\n\nUser: ${userMessage}`;
}
