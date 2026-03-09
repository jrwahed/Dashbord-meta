import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const { budget, cpl, conversionRate, dealValue, platform, propertyType, area, competition } =
      await req.json();

    const AI_GATEWAY_KEY = Deno.env.get("AI_GATEWAY_KEY");
    if (!AI_GATEWAY_KEY) throw new Error("AI_GATEWAY_KEY is not configured");

    const prompt = `أنت خبير تسويق عقاري في السوق المصري. بناءً على البيانات التالية قدم تحليلاً استراتيجياً احترافياً:

- الميزانية: ${budget} جنيه
- تكلفة الليد الحالية: ${cpl} جنيه
- معدل التحويل: ${conversionRate}%
- متوسط قيمة الصفقة: ${dealValue} جنيه
- المنصة: ${platform}
- نوع العقار: ${propertyType}
- المنطقة: ${area}
- مستوى المنافسة: ${competition}

قدم:
1. تقييم أداء الحملة الحالية
2. مقارنة بمتوسط السوق المصري (CPL مرجعي: 420 جنيه)
3. 3 توصيات استراتيجية محددة وقابلة للتنفيذ
4. توقع النمو خلال 3 أشهر لو طُبقت التوصيات
5. تحذيرات أو مخاطر يجب الانتباه إليها

الرد يكون احترافي ومباشر بدون مقدمات.`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${AI_GATEWAY_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content:
                "أنت محلل تسويق عقاري محترف. تقدم تحليلات دقيقة ومباشرة باللغة العربية. لا تستخدم إيموجي. استخدم تنسيق واضح مع عناوين مرقمة.",
            },
            { role: "user", content: prompt },
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "تم تجاوز حد الطلبات، يرجى المحاولة لاحقاً" }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "يرجى إضافة رصيد لاستخدام التحليل الذكي" }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "خطأ في خدمة التحليل الذكي" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("calculator-ai error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
