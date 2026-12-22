import type { Lang } from './types';

const MAP: Record<string, { en: string; ar: string }> = {
  Mornings: { en: 'Mornings', ar: 'صباحي' },
  Afternoons: { en: 'Afternoons', ar: 'بعد الظهر' },
  Evenings: { en: 'Evenings', ar: 'مسائي' },
  Weekends: { en: 'Weekends', ar: 'عطلة نهاية الأسبوع' },
  'Full time': { en: 'Full time', ar: 'دوام كامل' },
  Verified: { en: 'Verified', ar: 'موثّقة' },
  'Pending review': { en: 'Pending review', ar: 'قيد المراجعة' },
  Expired: { en: 'Expired', ar: 'منتهية' },
  'Not uploaded': { en: 'Not uploaded', ar: 'غير مرفوعة' },
  Female: { en: 'Female', ar: 'أنثى' },
  Male: { en: 'Male', ar: 'ذكر' },
  Profile: { en: 'Profile', ar: 'الملف' },
  Education: { en: 'Education', ar: 'التعليم' },
  'Current Assignment': { en: 'Current Assignment', ar: 'التعيين الحالي' },
  Certificates: { en: 'Certificates', ar: 'الشهادات' },
  Pending: { en: 'Pending', ar: 'معلّق' },
  Approved: { en: 'Approved', ar: 'معتمد' },
  Rejected: { en: 'Rejected', ar: 'مرفوض' },
  Draft: { en: 'Draft', ar: 'مسودة' },
  Active: { en: 'Active', ar: 'نشط' },
  hourly: { en: 'Hourly', ar: 'بالساعة' },
  fixed_price: { en: 'Fixed price', ar: 'سعر ثابت' },
  monthly_salary: { en: 'Monthly', ar: 'شهري' },
};

export function label(lang: Lang, value: string): string {
  const hit = MAP[value];
  if (!hit) return value;
  return lang === 'ar' ? hit.ar : hit.en;
}

export function joinLabels(lang: Lang, values: string[]): string {
  return values.map((v) => label(lang, v)).join(lang === 'ar' ? '، ' : ' · ');
}
