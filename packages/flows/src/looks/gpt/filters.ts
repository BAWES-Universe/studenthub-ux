import {
  candidates,
  companyById,
  staffSearchFilters,
  storeById,
  type Candidate,
  type StaffSearchFilter,
} from '../../data/mockData';

export type Facets = Partial<Record<number, string[]>>;
type Field = StaffSearchFilter;

// Translation keys only. Option sets and their counts are derived from candidate fields at render time.
const labels: Record<string, string> = {
  'Barista trained': 'تدريب باريستا',
  'Weekend available': 'متاح في عطلة الأسبوع',
  'Team lead': 'قائد فريق',
  'Event crew': 'طاقم فعاليات',
  'Fast learner': 'سريع التعلّم',
  Cashier: 'أمين صندوق',
  'Fitness front desk': 'استقبال في نادٍ رياضي',
  Bilingual: 'ثنائي اللغة',
  Driver: 'سائق',
  Female: 'أنثى',
  Male: 'ذكر',
  true: 'نعم',
  false: 'لا',
  'Gulf Demo Bank': 'بنك الخليج التجريبي',
  'Demo National Bank': 'البنك الوطني التجريبي',
  Capital: 'العاصمة',
  Hawalli: 'حولي',
  Farwaniya: 'الفروانية',
  Ahmadi: 'الأحمدي',
  Jahra: 'الجهراء',
  'Mubarak Al-Kabeer': 'مبارك الكبير',
  'Customer service': 'خدمة العملاء',
  Barista: 'باريستا',
  English: 'الإنجليزية',
  'Cash handling': 'التعامل مع النقد',
  Inventory: 'إدارة المخزون',
  Arabic: 'العربية',
  'Social media': 'التواصل الاجتماعي',
  'Event setup': 'تجهيز الفعاليات',
  'Crowd guidance': 'إرشاد الحضور',
  Stocking: 'ترتيب البضائع',
  'Team leadership': 'قيادة الفريق',
  'Delivery coordination': 'تنسيق التوصيل',
  Reception: 'الاستقبال',
  Tutoring: 'التدريس',
  'Sound setup': 'تجهيز الصوت',
  'Latte art': 'الرسم على القهوة',
  Driving: 'القيادة',
  'Event hosting': 'تقديم الفعاليات',
  'Data entry': 'إدخال البيانات',
  'Membership sales': 'بيع الاشتراكات',
  'Content writing': 'كتابة المحتوى',
  French: 'الفرنسية',
  'Café crew': 'طاقم مقهى',
  'Retail sales': 'مبيعات التجزئة',
  'Stock clerk': 'أمين مخزن',
  Promoter: 'مروّج',
  'Shift supervisor': 'مشرف وردية',
  'Warehouse assistant': 'مساعد مستودع',
  Receptionist: 'موظف استقبال',
  Tutor: 'مدرّس',
  'Bookstore assistant': 'مساعد مكتبة',
  'Delivery driver': 'سائق توصيل',
  'Office assistant': 'مساعد إداري',
  'Sales assistant': 'مساعد مبيعات',
  'Kuwait University': 'جامعة الكويت',
  'Public Authority for Applied Education and Training': 'الهيئة العامة للتعليم التطبيقي والتدريب',
  'American University of Kuwait': 'الجامعة الأمريكية في الكويت',
  'High school': 'الثانوية العامة',
  'Gulf University for Science and Technology': 'جامعة الخليج للعلوم والتكنولوجيا',
  'Australian College of Kuwait': 'الكلية الأسترالية في الكويت',
  Bachelor: 'بكالوريوس',
  Diploma: 'دبلوم',
  'Business Administration': 'إدارة الأعمال',
  Accounting: 'المحاسبة',
  Media: 'الإعلام',
  Marketing: 'التسويق',
  Science: 'العلوم',
  Logistics: 'الخدمات اللوجستية',
  'Physical Education': 'التربية البدنية',
  'Computer Science': 'علوم الحاسوب',
  'English Literature': 'الأدب الإنجليزي',
  'Electrical Technology': 'التقنية الكهربائية',
  Architecture: 'الهندسة المعمارية',
  Arts: 'الآداب',
  Finance: 'التمويل',
  Hospitality: 'الضيافة',
  Law: 'القانون',
  Psychology: 'علم النفس',
  Education: 'التربية',
  Verified: 'موثّقة',
  'Pending review': 'قيد المراجعة',
  Expired: 'منتهية الصلاحية',
  'Not uploaded': 'غير مرفوعة',
  'Food safety': 'سلامة الأغذية',
  'First aid': 'الإسعافات الأولية',
  'Barista level 2': 'باريستا المستوى الثاني',
  'Forklift basics': 'أساسيات الرافعة الشوكية',
  'Barista level 1': 'باريستا المستوى الأول',
  Evenings: 'مساءً',
  Mornings: 'صباحًا',
  'Full time': 'دوام كامل',
  Weekends: 'عطلة الأسبوع',
  Afternoons: 'بعد الظهر',
};
for (const person of candidates) {
  labels[person.nationality] = person.nationalityAr;
  labels[person.homeArea] = person.homeAreaAr;
}

export function optionLabel(value: string, ar: boolean) {
  const unit = companyById(value) ?? storeById(value);
  if (unit) return ar ? unit.nameAr : unit.nameEn;
  if (ar) return labels[value] ?? value;
  if (value === 'true' || value === 'false') return value === 'true' ? 'Yes' : 'No';
  return value;
}

export function normalize(value: string) {
  return value
    .normalize('NFD')
    .toLowerCase()
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16))
    .replace(/[\p{M}ـ]/gu, '')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[-\s]+/g, ' ')
    .trim();
}
export function values(person: Candidate, filter: Field): string[] {
  return filter.candidateFields.flatMap((field) => {
    const value = person[field];
    if (value === null) return [];
    return Array.isArray(value) ? value : [String(value)];
  });
}

export function validBounds(field: Field, range: string[]) {
  const [from, to] = range;
  if (
    field.control === 'number-range' &&
    range.some((v) => v && (!Number.isInteger(Number(v)) || Number(v) < 0))
  )
    return false;
  if (!from || !to) return true;
  return field.control === 'number-range' ? Number(from) <= Number(to) : from <= to;
}
export function matchesFacet(person: Candidate, field: Field, choice: string[]) {
  const entries = values(person, field);
  if (field.control === 'number-range' || field.control === 'date-range') {
    const [from, to] = choice;
    return entries.some((value) =>
      field.control === 'number-range'
        ? (!from || Number(value) >= Number(from)) && (!to || Number(value) <= Number(to))
        : (!from || value >= from) && (!to || value <= to),
    );
  }
  return entries.some((value) => choice.includes(value));
}

// OR between values of one facet, AND between facets. Both bounds include their endpoints.
export function filterPeople(people: Candidate[], selection: Facets) {
  const active = staffSearchFilters.filter((field) => selection[field.position]?.some(Boolean));
  return people.filter((person) =>
    active.every((field) => matchesFacet(person, field, selection[field.position]!)),
  );
}

export function searchIndex(person: Candidate) {
  const terms = [
    person.id,
    person.nameEn,
    person.nameAr,
    person.homeArea,
    person.governorate,
    person.university,
    person.fieldOfStudy,
    ...person.skills,
    ...person.tags,
    ...person.experience,
    ...person.certificates,
  ];
  return normalize([...terms, ...terms.map((value) => optionLabel(value, true))].join(' '));
}
