import { route } from "../lib/http.js";
import { HttpError } from "../lib/errors.js";
import { config } from "../lib/config.js";
import { featureOn } from "../lib/features.js";

const MODEL = "gemini-3-flash-preview";

// POST /api/ai  { systemPrompt, userPrompt } → { text }
// Key Gemini nằm ở biến môi trường của server, không bao giờ xuống trình duyệt.
export default route({
  async POST(ctx) {
    await ctx.requireUser();
    if (!featureOn("ai")) throw new HttpError(404, "Tính năng AI đang tắt.", "feature_off");
    const { geminiKey } = config();
    if (!geminiKey) throw new HttpError(503, "Tính năng AI chưa được cấu hình (thiếu GEMINI_API_KEY).", "ai_disabled");

    const systemPrompt = String(ctx.body.systemPrompt ?? "").slice(0, 4000);
    const userPrompt = String(ctx.body.userPrompt ?? "").slice(0, 4000);
    if (!userPrompt) throw new HttpError(400, "Thiếu nội dung.");

    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: userPrompt }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
      }),
    });
    if (!r.ok) throw new HttpError(502, "Dịch vụ AI đang lỗi, thử lại sau.");
    const data = await r.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new HttpError(502, "AI không trả lời.");
    return { text };
  },
});
