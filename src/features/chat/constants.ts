export interface ModelOption {
  id: string;
  label: string;
  badge?: string;
}

export const FAST_ROUTER_MODEL = 'allam-2-7b';
export const DEFAULT_CHAT_MODEL = 'qwen/qwen3.8-27b';

export const FALLBACK_MODELS: ModelOption[] = [
  { id: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B', badge: 'Default' },
  { id: 'openai/gpt-oss-20b', label: 'GPT OSS 20B', badge: 'Fast' },
  { id: 'openai/gpt-oss-120b', label: 'GPT OSS 120B', badge: 'Deep' },
];

export const QUICK_CUSTOMER_QUESTIONS: { label: string; prompt: string }[] = [
  { label: 'Kahan jaana chahiye?', prompt: 'Kahan jaana chahiye? Recommend best places based on trip style.' },
  { label: 'Hotel asli me kaisa hoga?', prompt: 'Hotel asli me kaisa hoga? Can I check real photos before paying?' },
  { label: 'Kab jaana chahiye?', prompt: 'Kab jaana chahiye Himachal aur Uttarakhand?' },
  { label: 'Road khuli hogi ya nhi?', prompt: 'Road khuli hogi ya nhi? Tell me seasonal road conditions.' },
  { label: 'Any extra cost?', prompt: 'Is there any other cost after package price?' },
  { label: 'Pay half start & mid-trip?', prompt: 'Should I be able to pay half in starting and half in mid of trip?' },
  { label: 'Driver trusted hai?', prompt: 'Should I trust on driver? How do you verify drivers?' },
  { label: 'Koi dikkat hui toh?', prompt: 'Koi dikkat hui toh during the trip, what support do I get?' },
  { label: 'Emergency number?', prompt: 'Which number can I call in emergency?' },
];

export const INTENT_LABELS: Record<string, string> = {
  destination: 'Destination guide',
  stay: 'Hotel reality',
  weather_road: 'Weather & roads',
  pricing_pay: 'Pricing & payment',
  safety_support: 'Driver & emergency',
  general_trip: 'Trip planning',
  off_topic: 'Trip assistant',
};
