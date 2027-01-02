import { useState, useEffect } from "react";
import type { State } from "./team-time";
export const statusNames: Record<State, [string, string, string, string]> = {
  online: ["متصل", "Online", "ऑनलाइन", "অনলাইন"],
  available: ["متاح", "Available", "उपलब्ध", "উপলব্ধ"],
  busy: ["مشغول", "Busy", "व्यस्त", "ব্যস্ত"],
  field: ["مهمة ميدانية", "Field task", "बाहरी कार्य", "মাঠের কাজ"],
  meeting: ["اجتماع", "Meeting", "बैठक", "মিটিং"],
  training: ["تدريب", "Training", "प्रशिक्षण", "প্রশিক্ষণ"],
  break: ["استراحة", "Break", "ब्रेक", "বিরতি"],
  bathroom: ["حمام", "Restroom", "शौचालय", "শৌচাগার"],
  meal: ["وجبة", "Meal", "भोजन", "খাবার"],
  offline: ["غير متصل", "Offline", "ऑफ़लाइन", "অফলাইন"],
};
export const tones: Record<State, string> = {
  online: "bg-sky-700",
  available: "bg-teal-700",
  busy: "bg-indigo-700",
  field: "bg-violet-700",
  meeting: "bg-purple-700",
  training: "bg-blue-700",
  break: "bg-amber-600",
  bathroom: "bg-cyan-700",
  meal: "bg-orange-700",
  offline: "bg-slate-500",
};
export function useCounter() {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const i = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);
  return now;
}
