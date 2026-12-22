import {
  candidates,
  companies,
  staffSearchFilters,
  stores,
  type Candidate,
  type StaffSearchFilter,
} from '../../data/mockData';

export type YesNo = 'yes' | 'no' | '';

export interface FilterState {
  query: string;
  multi: Record<number, string[]>;
  yesNo: Record<number, YesNo>;
  num: Record<number, { min: string; max: string }>;
  dates: Record<number, { from: string; to: string }>;
}

export const emptyFilters = (): FilterState => ({
  query: '',
  multi: {},
  yesNo: {},
  num: {},
  dates: {},
});

export function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

export function optionsFor(filter: StaffSearchFilter): string[] {
  switch (filter.position) {
    case 1:
      return uniqueSorted(candidates.flatMap((c) => c.tags));
    case 2:
      return ['Female', 'Male'];
    case 10:
      return uniqueSorted(candidates.map((c) => c.bankName ?? '—'));
    case 11:
      return uniqueSorted(candidates.flatMap((c) => [c.homeArea, c.governorate]));
    case 12:
      return uniqueSorted(candidates.map((c) => c.nationality));
    case 14:
      return uniqueSorted(candidates.map((c) => c.currency));
    case 16:
      return uniqueSorted(candidates.flatMap((c) => c.skills));
    case 17:
      return uniqueSorted(candidates.flatMap((c) => c.experience));
    case 18:
      return uniqueSorted(candidates.map((c) => c.university));
    case 20:
      return uniqueSorted(candidates.map((c) => String(c.graduationYear)));
    case 21:
      return uniqueSorted(candidates.map((c) => c.degree));
    case 22:
      return uniqueSorted(candidates.map((c) => c.fieldOfStudy));
    case 23:
      return companies.map((c) => c.id);
    case 24:
      return stores.map((s) => s.id);
    case 27:
      return ['Verified', 'Pending review', 'Expired', 'Not uploaded'];
    case 28:
      return uniqueSorted(candidates.flatMap((c) => c.certificates));
    default:
      return [];
  }
}

function inDateRange(value: string | null, from: string, to: string): boolean {
  if (!value) return false;
  if (from && value < from) return false;
  if (to && value > to) return false;
  return true;
}

function matchesMulti(filter: StaffSearchFilter, c: Candidate, selected: string[]): boolean {
  if (!selected.length) return true;
  switch (filter.position) {
    case 1:
      return selected.some((v) => c.tags.includes(v));
    case 2:
      return selected.includes(c.gender);
    case 10:
      return selected.includes(c.bankName ?? '—');
    case 11:
      return selected.includes(c.homeArea) || selected.includes(c.governorate);
    case 12:
      return selected.includes(c.nationality);
    case 14:
      return selected.includes(c.currency);
    case 16:
      return selected.some((v) => c.skills.includes(v));
    case 17:
      return selected.some((v) => c.experience.includes(v));
    case 18:
      return selected.includes(c.university);
    case 20:
      return selected.includes(String(c.graduationYear));
    case 21:
      return selected.includes(c.degree);
    case 22:
      return selected.includes(c.fieldOfStudy);
    case 23:
      return !!c.assignedCompanyId && selected.includes(c.assignedCompanyId);
    case 24:
      return !!c.assignedStoreId && selected.includes(c.assignedStoreId);
    case 27:
      return selected.includes(c.idCardStatus);
    case 28:
      return selected.some((v) => c.certificates.includes(v));
    default:
      return true;
  }
}

function matchesYesNo(filter: StaffSearchFilter, c: Candidate, yn: YesNo): boolean {
  if (!yn) return true;
  const want = yn === 'yes';
  switch (filter.position) {
    case 6:
      return c.drivingLicence === want;
    case 7:
      return c.hasVideo === want;
    case 8:
      return c.hasResume === want;
    case 9:
      return c.committed === want;
    case 13:
      return c.motherKuwaiti === want;
    case 15:
      return c.profileComplete === want;
    case 19:
      return c.currentlyStudying === want;
    case 25:
      return c.assigned === want;
    default:
      return true;
  }
}

export function candidateHaystack(c: Candidate): string {
  return [
    c.id,
    c.nameEn,
    c.nameAr,
    c.homeArea,
    c.homeAreaAr,
    c.university,
    c.nationality,
    c.skills.join(' '),
    c.tags.join(' '),
    c.fieldOfStudy,
  ]
    .join(' ')
    .toLowerCase();
}

const HAY = new Map(candidates.map((c) => [c.id, candidateHaystack(c)]));

export function applyFilters(list: Candidate[], state: FilterState): Candidate[] {
  const q = state.query.trim().toLowerCase();
  return list.filter((c) => {
    if (q && !(HAY.get(c.id) ?? candidateHaystack(c)).includes(q)) return false;
    for (const filter of staffSearchFilters) {
      if (filter.control === 'multi-select') {
        if (!matchesMulti(filter, c, state.multi[filter.position] ?? [])) return false;
      } else if (filter.control === 'yes-no') {
        if (!matchesYesNo(filter, c, state.yesNo[filter.position] ?? '')) return false;
      } else if (filter.control === 'number-range') {
        const range = state.num[filter.position];
        if (range?.min && c.age < Number(range.min)) return false;
        if (range?.max && c.age > Number(range.max)) return false;
      } else if (filter.control === 'date-range') {
        const range = state.dates[filter.position];
        if (!range || (!range.from && !range.to)) continue;
        const field =
          filter.position === 4 ? c.createdAt : filter.position === 5 ? c.updatedAt : c.assignedStart;
        if (!inDateRange(field, range.from, range.to)) return false;
      }
    }
    return true;
  });
}

export function activeFilterCount(state: FilterState): number {
  let n = state.query.trim() ? 1 : 0;
  for (const vals of Object.values(state.multi)) if (vals.length) n += 1;
  for (const yn of Object.values(state.yesNo)) if (yn) n += 1;
  for (const r of Object.values(state.num)) if (r.min || r.max) n += 1;
  for (const r of Object.values(state.dates)) if (r.from || r.to) n += 1;
  return n;
}

export function optionLabel(filter: StaffSearchFilter, value: string, lang: 'en' | 'ar'): string {
  if (filter.position === 23) {
    const co = companies.find((c) => c.id === value);
    return co ? (lang === 'ar' ? co.nameAr : co.nameEn) : value;
  }
  if (filter.position === 24) {
    const st = stores.find((s) => s.id === value);
    return st ? (lang === 'ar' ? st.nameAr : st.nameEn) : value;
  }
  if (filter.position === 2) {
    if (lang === 'ar') return value === 'Female' ? 'أنثى' : 'ذكر';
  }
  if (filter.position === 27 && lang === 'ar') {
    const map: Record<string, string> = {
      Verified: 'موثّقة',
      'Pending review': 'قيد المراجعة',
      Expired: 'منتهية',
      'Not uploaded': 'غير مرفوعة',
    };
    return map[value] ?? value;
  }
  return value;
}

export const QUICK_CHIPS: { id: string; en: string; ar: string; apply: (s: FilterState) => FilterState }[] = [
  {
    id: 'unassigned',
    en: 'Unassigned',
    ar: 'غير معيّن',
    apply: (s) => ({ ...s, yesNo: { ...s.yesNo, 25: s.yesNo[25] === 'no' ? '' : 'no' } }),
  },
  {
    id: 'verified',
    en: 'ID verified',
    ar: 'بطاقة موثّقة',
    apply: (s) => ({
      ...s,
      multi: { ...s.multi, 27: (s.multi[27] ?? []).includes('Verified') ? [] : ['Verified'] },
    }),
  },
  {
    id: 'barista',
    en: 'Barista',
    ar: 'باريستا',
    apply: (s) => ({
      ...s,
      multi: { ...s.multi, 16: (s.multi[16] ?? []).includes('Barista') ? [] : ['Barista'] },
    }),
  },
  {
    id: 'complete',
    en: 'Profile complete',
    ar: 'ملف مكتمل',
    apply: (s) => ({ ...s, yesNo: { ...s.yesNo, 15: s.yesNo[15] === 'yes' ? '' : 'yes' } }),
  },
  {
    id: 'video',
    en: 'Has video',
    ar: 'لديه فيديو',
    apply: (s) => ({ ...s, yesNo: { ...s.yesNo, 7: s.yesNo[7] === 'yes' ? '' : 'yes' } }),
  },
];
