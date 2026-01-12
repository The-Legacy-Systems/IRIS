export const safeJsonParse = <T>(raw: string, fallback: T): T => {
  try {
    console.log(raw)
    if (!raw) return fallback;

    const cleaned = raw
      .trim()
      .replace(/^```json/i, "")
      .replace(/^```/i, "")
      .replace(/```$/i, "")
      .trim();
    console.log("the cleaned is ",cleaned)
    return JSON.parse(cleaned) as T;
  } catch (error) {
    console.error("❌ safeJsonParse failed. Raw output:", raw);
    return fallback;
  }
};