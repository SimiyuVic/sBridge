const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

export const generateGroqInsight = async ({ systemPrompt, userPrompt, maxTokens = 700 }) => {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    const error = new Error("GROQ_API_KEY is missing");
    error.code = "GROQ_NOT_CONFIGURED";
    throw error;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(GROQ_CHAT_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        temperature: 0.2,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      }),
      signal: controller.signal
    });

    const raw = await response.text();
    let payload;

    try {
      payload = raw ? JSON.parse(raw) : {};
    } catch {
      payload = {};
    }

    if (!response.ok) {
      const error = new Error(payload?.error?.message || `Groq API failed (${response.status})`);
      error.code = "GROQ_API_ERROR";
      error.status = response.status;
      throw error;
    }

    const content = payload?.choices?.[0]?.message?.content;
    if (!content) {
      const error = new Error("Groq returned no insight");
      error.code = "GROQ_EMPTY_RESPONSE";
      throw error;
    }

    return content.trim();
  } catch (error) {
    if (error.name === "AbortError") {
      const timeoutError = new Error("Groq request timed out");
      timeoutError.code = "GROQ_TIMEOUT";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};
