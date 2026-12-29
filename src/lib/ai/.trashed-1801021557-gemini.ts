export interface Turn { role: "user" | "model"; text: string }

const models = () =>
  [process.env.GEMINI_MODEL, "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-flash-latest"].filter(Boolean) as string[];

export async function generate(system: string, turns: Turn[], key: string): Promise<string | null> {
  for (const model of models()) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
          generationConfig: { temperature: 0.3, maxOutputTokens: 1500 },
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) continue; // retired, overloaded or over quota: try the next model
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim();
      if (text) return text;
    } catch {
      // try the next model
    }
  }
  return null;
}
