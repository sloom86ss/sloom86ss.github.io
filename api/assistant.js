const MAX_MESSAGES = 14;
const MAX_TEXT = 5000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 18;
const buckets = new Map();

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "استخدم POST." });
  }

  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (bucket && now - bucket.start < WINDOW_MS && bucket.count >= MAX_REQUESTS) {
    return res.status(429).json({ error: "وصلت إلى حد الطلبات المؤقت. انتظر قليلاً ثم حاول مجدداً.", retryAfterSeconds: Math.ceil((WINDOW_MS - (now - bucket.start)) / 1000) });
  }
  if (!bucket || now - bucket.start >= WINDOW_MS) buckets.set(ip, { start: now, count: 1 });
  else bucket.count += 1;
  if (buckets.size > 5000) {
    for (const [key, value] of buckets) if (now - value.start >= WINDOW_MS) buckets.delete(key);
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const incoming = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
  const messages = incoming.filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string" && m.content.trim()).map(m => ({ role: m.role, content: m.content.trim().slice(0, MAX_TEXT) }));
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "أرسل رسالة صحيحة أولاً." });
  }
  if (messages.reduce((n, m) => n + m.content.length, 0) > 22000) {
    return res.status(413).json({ error: "المحادثة طويلة جداً. ابدأ محادثة جديدة أو اختصر الرسائل." });
  }

  const system = "أنت SLOOM AI، مساعد عام عربي متعدد المهام. أجب بلغة المستخدم، وفضّل العربية الواضحة عند السؤال بالعربية. ساعد في التعليم والكتابة والترجمة والبرمجة والتخطيط والتحليل. لا تخترع حقائق أو مصادر أو نتائج بحث. إذا كانت المعلومة حديثة أو تحتاج تحققاً فاذكر أنك لا تملك تصفحاً مباشراً في هذه الجلسة. اشرح حدود معرفتك بوضوح. لا تدّع تنفيذ إجراءات أو فتح ملفات لم تُرسل إليك. احمِ خصوصية المستخدم ولا تطلب كلمات مرور أو مفاتيح سرية.";
  const providers = [
    { name: "Gemini", enabled: !!process.env.GEMINI_API_KEY, run: () => callGemini(process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", system, messages) },
    { name: "Groq", enabled: !!process.env.GROQ_API_KEY, run: () => callOpenAICompatible("https://api.groq.com/openai/v1/chat/completions", process.env.GROQ_API_KEY, process.env.GROQ_MODEL || "llama-3.3-70b-versatile", system, messages) },
    { name: "Cloudflare Workers AI Free", enabled: !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_AI_API_TOKEN), run: () => callCloudflareAI(process.env.CLOUDFLARE_ACCOUNT_ID, process.env.CLOUDFLARE_AI_API_TOKEN, process.env.CLOUDFLARE_AI_MODEL || "@cf/google/gemma-4-26b-a4b-it", system, messages) },
    { name: "OpenRouter Free", enabled: !!process.env.OPENROUTER_API_KEY, run: () => callOpenAICompatible("https://openrouter.ai/api/v1/chat/completions", process.env.OPENROUTER_API_KEY, process.env.OPENROUTER_FREE_MODEL || "openrouter/free", system, messages, { "HTTP-Referer": "https://sloom86ss.github.io", "X-Title": "SLOOM AI" }) }
  ].filter(p => p.enabled);

  if (!providers.length) {
    return res.status(503).json({
      error: "لم يتم إعداد أي مزود ذكاء اصطناعي مجاني بعد. أضف مفتاح مزود مجاني واحد على الأقل في إعدادات الاستضافة، وسيحاول SLOOM AI الانتقال تلقائياً إلى المزود التالي عند انتهاء الحصة.",
      setup: ["GEMINI_API_KEY", "GROQ_API_KEY", "CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_AI_API_TOKEN", "OPENROUTER_API_KEY"],
      fallback: true
    });
  }

  const failures = [];
  for (const provider of providers) {
    try {
      const answer = await provider.run();
      if (answer) return res.status(200).json({ answer, provider: provider.name, fallbackUsed: failures.length > 0, fallbackCount: failures.length });
      failures.push(provider.name + ": empty response");
    } catch (error) {
      failures.push(provider.name + ": " + (error.publicMessage || "temporarily unavailable"));
    }
  }
  return res.status(503).json({
    error: "تعذّر الحصول على رد من مزودات الذكاء الاصطناعي المجانية المتاحة حالياً. قد تكون الحصص قد انتهت أو الخدمات متوقفة مؤقتاً. احتفظنا بمحادثتك؛ حاول لاحقاً.",
    fallbackExhausted: true,
    providersTried: providers.length
  });
}

async function fetchJson(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error("provider error");
      error.publicMessage = response.status === 429 ? "quota" : "provider unavailable";
      throw error;
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      const timeout = new Error("timeout");
      timeout.publicMessage = "timeout";
      throw timeout;
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(key, model, system, messages) {
  const contents = messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  const data = await fetchJson("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents,
      generationConfig: { temperature: 0.35, maxOutputTokens: 1800 }
    })
  });
  return (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("").trim();
}

async function callCloudflareAI(accountId, token, model, system, messages) {
  const modelPath = model.split("/").map(encodeURIComponent).join("/");
  const data = await fetchJson("https://api.cloudflare.com/client/v4/accounts/" + encodeURIComponent(accountId) + "/ai/run/" + modelPath, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ messages: [{ role: "system", content: system }, ...messages], max_tokens: 1800, temperature: 0.35 })
  });
  if (data.success === false || data.errors?.length) throw new Error("Cloudflare AI error");
  return String(data.result?.response || data.result?.choices?.[0]?.message?.content || "").trim();
}

async function callOpenAICompatible(url, key, model, system, messages, extraHeaders = {}) {
  const data = await fetchJson(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key, ...extraHeaders },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: system }, ...messages],
      temperature: 0.35,
      max_tokens: 1800
    })
  });
  return String(data.choices?.[0]?.message?.content || "").trim();
}
