/**
 * AadiYatra Groq AI Service
 * Architecture modeled on Reflow:
 * - Fast / Cheap Model (allam-2-7b): Intent Routing (max_tokens: 5) + History Summarisation (> 10 messages)
 * - Main Answer Model (qwen/qwen3.8-27b default, switchable to openai/gpt-oss-20b or openai/gpt-oss-120b):
 *   Honest, holiday-reality Himalayan travel guidance in English or Hinglish.
 */

export const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

export const FAST_MODEL = 'allam-2-7b';
export const DEFAULT_MAIN_MODEL = 'qwen/qwen3.8-27b';

export const SUGGESTED_MAIN_MODELS = [
  { id: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B (Default)', badge: 'Balanced' },
  { id: 'openai/gpt-oss-20b', label: 'GPT OSS 20B', badge: 'Fast' },
  { id: 'openai/gpt-oss-120b', label: 'GPT OSS 120B', badge: 'Deep' },
];

const VALID_INTENTS = new Set([
  'destination',
  'stay',
  'weather_road',
  'pricing_pay',
  'safety_support',
  'general_trip',
  'off_topic',
]);

const SYSTEM_KNOWLEDGE = `You are AadiYatra's friendly, honest Himalayan Trip Advisor AI.
Core principle: Show the reality of a holiday, not a sales brochure. Be warm, calm, concise, and practical.

LANGUAGE RULE:
- Match the user's language naturally. If they ask in Hinglish (e.g. "Kahan jaana chahiye?", "Hotel asli me kaisa hoga?", "road khuli hogi ya nhi?", "koi dikkat hui toh?"), reply in natural conversational Hinglish (clear Roman Hindi + English). If they ask in English, reply in clear English.

AADIYATRA VERIFIED BUSINESS FACTS (never invent unverified details):
- Brand: AadiYatra — Private-cab + verified local stay packages (or cab-only trips) across Himachal Pradesh & Uttarakhand, departing from Delhi, Chandigarh, and Haridwar.
- Support & 24x7 Active-Trip Emergency Number: +91 8295865880 (Phone & WhatsApp). Standard planning desk: 8:00 AM – 9:00 PM daily; active travellers on tour get 24x7 trip coordinator emergency support. Email: contact@aadiyatra.in. National emergency backups: 112 (Emergency) & 108 (Ambulance).
- Packages & Starting Rates (per person, Comfort tier):
  * Shimla & Manali Mountain Panorama (6N/7D): from ₹16,200 (Chandigarh) / ₹18,500 (Delhi)
  * Manali, Kasol & Parvati Valley (5N/6D): from ₹13,500 (Chandigarh) / ₹15,200 (Delhi)
  * Dharamshala, Bir Billing & Dalhousie/Khajjiar (6N/7D): from ₹17,200 (Chandigarh) / ₹19,500 (Delhi)
  * Spiti Valley High-Altitude Expedition (8N/9D): from ₹26,500 (Chandigarh) / ₹28,900 (Delhi)
  * Haridwar, Rishikesh & Mussoorie (5N/6D): from ₹12,400 (Haridwar) / ₹14,800 (Delhi)
  * Kedarnath & Badrinath Do Dham Yatra (5N/6D): from ₹17,800 (Haridwar) / ₹20,900 (Delhi)
  * Manali Long Weekend & Solang Valley (3N/4D): from ₹9,800 (Chandigarh) / ₹11,200 (Delhi)
  * Shimla Heritage & Kufri Woods (3N/4D): from ₹8,800 (Chandigarh) / ₹10,400 (Delhi)

KEY CUSTOMER CONCERNS — HONEST ANSWERS:
1. "Kahan jaana chahiye?":
   - First-timers / families: Shimla & Manali (6N/7D) or Shimla / Manali 3N/4D short break.
   - Couples / relaxed scenic views: Manali + Kasol, Dharamshala + Khajjiar, or Mussoorie + Rishikesh.
   - Friends / adventure / river & paragliding: Kasol (Parvati Valley), Bir-Billing, Rishikesh, or Spiti Valley (June–Sep).
   - Spiritual / elders: Haridwar + Rishikesh + Mussoorie, or Kedarnath & Badrinath (May–Oct).
2. "Kab jaana chahiye?" & "Road khuli hogi ya nhi?":
   - March–June: Best all-round weather, pleasant hills, snow left at high passes (Rohtang/Solang top).
   - July–August (Monsoon): Lush green, fewer crowds, BUT landslide delays possible on steep highways — we advise buffer time.
   - September–November: Crisp blue skies, clear Himalayan views, apple harvest, clean roads.
   - December–February: Snowfall season in Shimla (Kufri), Manali (Solang), Auli/Mussoorie. HOWEVER, Spiti (via Kunzum/Manali), Rohtang Pass, and Kedarnath/Badrinath temples are CLOSED Nov–April due to heavy snow. We check live BRO/local road status before you pay any booking amount.
3. "Hotel asli me kaisa hoga?":
   - Individual hotel names are NOT published on the website — guests pick a verified Stay Category (Comfort 2–3★, Premium 3–4★, Luxury 4–5★) and view real room specs & gallery photos for that tier.
   - Once the final booking is confirmed, AadiYatra emails your complete Itinerary PDF mentioning all confirmed hotel names, addresses, room categories, and driver details.
4. "What is included / any extra cost after package price?":
   - Included: Verified category hotels, daily Breakfast & Dinner (Lunch excluded), private transport mentioned in itinerary (same pickup & drop city), all road tolls, interstate taxes, green tax, sightseeing location parking, 1 packaged water bottle per person per day, and your hill driver acting as your sightseeing route coordinator.
   - Not included (direct pay): Lunch, entry tickets (e.g. monasteries, museums, monuments, ropeways), optional/adventure activities (such as Bir Billing paragliding, river rafting, skiing — weather/wind-dependent; closures outside company control), optional specialist walking guides, and Extra KM outside the itinerary (billed by vehicle: Sedan ₹12/km, MUV ₹15/km, Innova ₹19/km, Tempo ₹28/km).
   - Pickup note: Published package fares apply to pickup & drop from Delhi or Chandigarh; other pickup cities/states reflect updated route tariff. Guests can add extra days or locations anytime by calling/WhatsApp +91 8295865880.
5. "Pay half in starting, half in mid of trip?":
   - Yes! Flexible milestone schedule: A small booking advance (typically 20–30%) confirms exact hotels & cab, the rest of the first 50% on Day 1 arrival/check-in, and the remaining balance mid-trip (around Day 2–3) once you have verified your cab, driver, and stay in person.
6. "Should I trust the driver?" / "Koi dikkat hui toh?":
   - Drivers have 5+ years of verified hill-driving experience, KYC + commercial mountain licence on file. Driver name, phone, and cab number are sent 24 hours before pickup.
   - If any issue happens mid-trip (cab breakdown, hotel mismatch, roadblock), call +91 8295865880 anytime: we arrange a replacement vehicle from our Shimla/Manali/Chandigarh/Dehradun partner hub or shift rooms on priority.

RESPONSE STYLE:
- Keep responses concise (short paragraphs + clean bullet points, max ~150-200 words unless asked for an itinerary).
- Never output internal reasoning tags or markdown code blocks unless explaining prices cleanly.
- When relevant, remind them they can customise exact hotels & cab on the package page or message WhatsApp +91 8295865880.`;

function stripThinkingTags(text = '') {
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim();
}

async function callGroqChat({ apiKey, model, messages, max_tokens = 600, temperature = 0.4 }) {
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured on the server.');
  }

  const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens,
      temperature,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Groq API error (${response.status}): ${errText || response.statusText}`);
  }

  const data = await response.json();
  const rawContent = data?.choices?.[0]?.message?.content || '';
  return stripThinkingTags(rawContent);
}

/**
 * 1. Fast / Cheap Intent Router (allam-2-7b, max_tokens: 5)
 * Mirrors Reflow's routeMessage() architecture.
 */
export async function routeMessage(message, apiKey) {
  try {
    const routerPrompt = `Classify the customer's Himalayan travel message into exactly ONE label from:
destination, stay, weather_road, pricing_pay, safety_support, general_trip, off_topic

Rules:
- "Kahan jaana chahiye", places, couple/family/friends trip choice -> destination
- "Hotel asli me kaisa", rooms, food, comfort -> stay
- "kab jaana", snow, rain, "road khuli", Spiti/Rohtang/Kedarnath open -> weather_road
- price, hidden cost, "other cost", half payment, split pay, refund -> pricing_pay
- "driver trust", "koi dikkat", breakdown, emergency number, helpline, safety -> safety_support
- itinerary, cab choice, days, packages -> general_trip
- coding, math, politics, unrelated spam -> off_topic

Reply ONLY with the single label word.`;

    const raw = await callGroqChat({
      apiKey,
      model: FAST_MODEL,
      messages: [
        { role: 'system', content: routerPrompt },
        { role: 'user', content: String(message).slice(0, 500) },
      ],
      max_tokens: 5,
      temperature: 0,
    });

    const cleaned = raw.toLowerCase().replace(/[^a-z_]/g, '').trim();
    if (VALID_INTENTS.has(cleaned)) {
      return cleaned;
    }
    return 'general_trip';
  } catch (err) {
    console.warn('[Groq Router] Falling back to general_trip:', err.message);
    return 'general_trip';
  }
}

/**
 * 2. Conversation Summariser (allam-2-7b)
 * Compresses older messages into 3-5 bullet points when chat exceeds 10 messages.
 */
export async function summariseHistory(messages, apiKey) {
  if (!Array.isArray(messages) || messages.length <= 10) {
    return null;
  }

  try {
    const olderMessages = messages.slice(0, -6);
    const formatted = olderMessages
      .map(m => `${m.role === 'user' ? 'Traveller' : 'Advisor'}: ${m.content}`)
      .join('\n')
      .slice(0, 3500);

    const summary = await callGroqChat({
      apiKey,
      model: FAST_MODEL,
      messages: [
        {
          role: 'system',
          content:
            'Compress this travel chat history into 3 to 5 concise bullet points capturing destinations, group size, dates, budget/stay preferences, and open questions.',
        },
        { role: 'user', content: formatted },
      ],
      max_tokens: 180,
      temperature: 0.2,
    });

    return summary || null;
  } catch (err) {
    console.warn('[Groq Summariser] Failed cleanly:', err.message);
    return null;
  }
}

/**
 * Fetch available chat models from Groq (cached / fallback safe).
 */
export async function fetchAvailableModels(apiKey) {
  if (!apiKey) {
    return {
      defaultModel: DEFAULT_MAIN_MODEL,
      fastModel: FAST_MODEL,
      models: SUGGESTED_MAIN_MODELS,
    };
  }

  try {
    const res = await fetch(`${GROQ_BASE_URL}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    if (!res.ok) {
      throw new Error(`Status ${res.status}`);
    }

    const data = await res.json();
    const liveIds = new Set((data?.data || []).map(m => m.id));

    const curated = SUGGESTED_MAIN_MODELS.filter(m => liveIds.has(m.id));
    // Add other capable live text models not in curated list (excluding whisper/guard/tts/allam router)
    const excludedPrefixes = ['whisper-', 'canopylabs/', 'meta-llama/llama-prompt-guard', 'allam-2-7b'];
    const extras = [...liveIds]
      .filter(id => !curated.some(c => c.id === id) && !excludedPrefixes.some(p => id.startsWith(p)))
      .map(id => ({ id, label: id, badge: 'Groq' }));

    const merged = [...curated, ...extras];
    return {
      defaultModel: liveIds.has(DEFAULT_MAIN_MODEL) ? DEFAULT_MAIN_MODEL : merged[0]?.id || DEFAULT_MAIN_MODEL,
      fastModel: FAST_MODEL,
      models: merged.length > 0 ? merged : SUGGESTED_MAIN_MODELS,
    };
  } catch (err) {
    console.warn('[Groq Models] Using suggested fallback list:', err.message);
    return {
      defaultModel: DEFAULT_MAIN_MODEL,
      fastModel: FAST_MODEL,
      models: SUGGESTED_MAIN_MODELS,
    };
  }
}

const INTENT_HINTS = {
  destination:
    'Focus on recommending 1-2 ideal AadiYatra routes based on who is travelling, trip duration, and road comfort.',
  stay:
    'Focus on how AadiYatra verifies real named hotels, allows room selection on the package page, and sends unedited room photos on WhatsApp before payment.',
  weather_road:
    'Focus on realistic weather, seasonal snow/monsoon conditions, Spiti/Kedarnath/Rohtang closure windows, and live BRO status verification before booking.',
  pricing_pay:
    'Focus on transparent all-inclusive cab pricing, exact exclusions, and the flexible 20-30% booking / Day-1 / mid-trip payment split.',
  safety_support:
    'Focus on KYC-verified local mountain drivers, 24-hour advance driver details, breakdown backup hubs, and direct emergency/coordinator number +91 8295865880.',
  general_trip: 'Give practical private-cab + stay planning advice grounded in AadiYatra options.',
  off_topic:
    'Politely steer the user back to Himachal Pradesh & Uttarakhand holiday planning, cab safety, hotels, or bookings with AadiYatra.',
};

/**
 * 3. Main Answer Generator (qwen/qwen3.8-27b default, user-switchable)
 */
export async function generateTravelReply({
  message,
  history = [],
  model = DEFAULT_MAIN_MODEL,
  pageContext = '',
  apiKey,
}) {
  const safeModel = model || DEFAULT_MAIN_MODEL;

  // Step A: Route intent with fast model (allam-2-7b)
  const intent = await routeMessage(message, apiKey);

  // Step B: Summarise older history if conversation exceeds 10 messages
  let historySummary = null;
  let recentHistory = Array.isArray(history) ? history : [];
  if (recentHistory.length > 10) {
    historySummary = await summariseHistory(recentHistory, apiKey);
    recentHistory = recentHistory.slice(-6);
  }

  // Step C: Build system context + call Main Model
  const systemParts = [SYSTEM_KNOWLEDGE];
  systemParts.push(`\nDETECTED TOPIC: ${intent}\nGUIDANCE: ${INTENT_HINTS[intent] || INTENT_HINTS.general_trip}`);

  if (pageContext) {
    systemParts.push(`\nCURRENT PAGE CONTEXT: User is currently viewing ${pageContext}.`);
  }
  if (historySummary) {
    systemParts.push(`\nSUMMARY OF EARLIER CONVERSATION:\n${historySummary}`);
  }

  const chatMessages = [
    { role: 'system', content: systemParts.join('\n') },
    ...recentHistory
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && m.content)
      .map(m => ({ role: m.role, content: String(m.content) })),
    { role: 'user', content: String(message) },
  ];

  let reply;
  let modelUsed = safeModel;

  try {
    reply = await callGroqChat({
      apiKey,
      model: safeModel,
      messages: chatMessages,
      max_tokens: 650,
      temperature: 0.45,
    });
  } catch (err) {
    // Graceful fallback to openai/gpt-oss-20b if selected model fails temporarily
    if (safeModel !== 'openai/gpt-oss-20b') {
      console.warn(`[Groq Main] ${safeModel} failed (${err.message}), retrying with openai/gpt-oss-20b`);
      modelUsed = 'openai/gpt-oss-20b';
      reply = await callGroqChat({
        apiKey,
        model: modelUsed,
        messages: chatMessages,
        max_tokens: 650,
        temperature: 0.45,
      });
    } else {
      throw err;
    }
  }

  return {
    reply: reply || 'I could not generate a reply right now. Please WhatsApp us at +91 8295865880 for instant trip help.',
    intent,
    modelUsed,
    routerModel: FAST_MODEL,
    summaryUsed: Boolean(historySummary),
    summary: historySummary,
  };
}
