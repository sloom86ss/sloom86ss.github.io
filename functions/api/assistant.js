const MAX_MESSAGES = 14;
const MAX_TEXT = 5000;
const MAX_BODY = 64 * 1024;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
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
  const contents = messages.map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }]
  }));
  const data = await fetchJson(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) + ":generateContent",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { temperature: 0.35, maxOutputTokens: 1800 }
      })
    }
  );
  return (data.candidates?.[0]?.content?.parts || [])
    .map(p => p.text || "").join("").trim();
}

async function callCloudflareBinding(binding, model, system, messages) {
  const result = await binding.run(model, {
    messages: [{ role: "system", content: system }, ...messages],
    max_tokens: 1800,
    temperature: 0.35
  });
  return String(result?.response || result?.choices?.[0]?.message?.content || "").trim();
}

async function callCloudflareAI(accountId, token, model, system, messages) {
  const modelPath = model.split("/").map(encodeURIComponent).join("/");
  const data = await fetchJson(
    "https://api.cloudflare.com/client/v4/accounts/" +
      encodeURIComponent(accountId) + "/ai/run/" + modelPath,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({
        messages: [{ role: "system", content: system }, ...messages],
        max_tokens: 1800,
        temperature: 0.35
      })
    }
  );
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

export async function onRequestPost({ request, env }) {
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return json({ error: "تم رفض الطلب لأسباب أمنية." }, 403);
  }

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY) {
    return json({ error: "حجم الطلب أكبر من المسموح." }, 413);
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "صيغة الطلب غير صحيحة." }, 400);
  }

  const incoming = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
  const messages = incoming
    .filter(m => m && ["user", "assistant"].includes(m.role) &&
      typeof m.content === "string" && m.content.trim())
    .map(m => ({ role: m.role, content: m.content.trim().slice(0, MAX_TEXT) }));

  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return json({ error: "أرسل رسالة صحيحة أولاً." }, 400);
  }
  if (messages.reduce((n, m) => n + m.content.length, 0) > 22000) {
    return json({ error: "المحادثة طويلة جداً. ابدأ محادثة جديدة أو اختصر الرسائل." }, 413);
  }

  const system = "أنت SLOOM AI، مساعد عام عربي متعدد المهام. أجب بلغة المستخدم، وفضّل العربية الواضحة عند السؤال بالعربية. ساعد في التعليم والكتابة والترجمة والبرمجة والتخطيط والتحليل. لا تخترع حقائق أو مصادر أو نتائج بحث. إذا كانت المعلومة حديثة أو تحتاج تحققاً فاذكر أنك لا تملك تصفحاً مباشراً في هذه الجلسة. اشرح حدود معرفتك بوضوح. لا تدّع تنفيذ إجراءات أو فتح ملفات لم تُرسل إليك. احمِ خصوصية المستخدم ولا تطلب كلمات مرور أو مفاتيح سرية.";

  const providers = [
    {
      name: "Gemini",
      enabled: !!env.GEMINI_API_KEY,
      run: () => callGemini(env.GEMINI_API_KEY, env.GEMINI_MODEL || "gemini-3.5-flash-lite", system, messages)
    },
    {
      name: "Groq",
      enabled: !!env.GROQ_API_KEY,
      run: () => callOpenAICompatible(
        "https://api.groq.com/openai/v1/chat/completions",
        env.GROQ_API_KEY,
        env.GROQ_MODEL || "llama-3.3-70b-versatile",
        system,
        messages
      )
    },
    {
      name: "Cloudflare Workers AI Free",
      enabled: !!env.AI || !!(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_AI_API_TOKEN),
      run: () => env.AI
        ? callCloudflareBinding(env.AI, env.CLOUDFLARE_AI_MODEL || "@cf/google/gemma-4-26b-a4b-it", system, messages)
        : callCloudflareAI(
            env.CLOUDFLARE_ACCOUNT_ID,
            env.CLOUDFLARE_AI_API_TOKEN,
            env.CLOUDFLARE_AI_MODEL || "@cf/google/gemma-4-26b-a4b-it",
            system,
            messages
          )
    },
    {
      name: "OpenRouter Free",
      enabled: !!env.OPENROUTER_API_KEY,
      run: () => callOpenAICompatible(
        "https://openrouter.ai/api/v1/chat/completions",
        env.OPENROUTER_API_KEY,
        env.OPENROUTER_FREE_MODEL || "openrouter/free",
        system,
        messages,
        { "HTTP-Referer": "https://sloom-ai-platform.pages.dev", "X-Title": "SLOOM AI" }
      )
    }
  ].filter(p => p.enabled);

  if (!providers.length) {
    return json({
      error: "لم يتم إعداد أي مزود ذكاء اصطناعي مجاني بعد. أضف مفتاح مزود مجاني مؤهل في إعدادات Pages السرية، دون تفعيل الفوترة.",
      setup: [
        "GEMINI_API_KEY",
        "GROQ_API_KEY",
        "CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_AI_API_TOKEN",
        "OPENROUTER_API_KEY"
      ],
      fallback: true
    }, 503);
  }

  const failures = [];
  for (const provider of providers) {
    try {
      const answer = await provider.run();
      if (answer) {
        return json({
          answer,
          provider: provider.name,
          fallbackUsed: failures.length > 0,
          fallbackCount: failures.length
        });
      }
      failures.push(provider.name + ": empty response");
    } catch (error) {
      failures.push(provider.name + ": " + (error.publicMessage || "temporarily unavailable"));
    }
  }

  return json({
    error: "تعذّر الحصول على رد من مزودات الذكاء الاصطناعي المجانية المتاحة حالياً. قد تكون الحصص انتهت أو الخدمات متوقفة مؤقتاً. احتفظنا بمحادثتك؛ حاول لاحقاً.",
    fallbackExhausted: true,
    providersTried: providers.length
  }, 503);
}

export async function onRequest({ request }) {
  if (request.method === "GET") {
    return json({ service: "SLOOM AI API", status: "ready-for-provider-configuration" });
  }
  return json({ error: "استخدم POST." }, 405);
}
