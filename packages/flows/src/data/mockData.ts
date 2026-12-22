// Shared fake data for every look in studenthub-ux.
//
// EVERY person, company, store, phone-free contact detail and amount here is MADE UP.
// All three competing looks (gpt, grok-bot, muse) must read from this one file, so the
// looks are compared on the same candidates, requests, invitations and pay terms.
//
// The staff search filters copy the 28 filters of the legacy staff portal
// (studenthub-staff src/app/components/candidate-filter/candidate-filter.html).

export type Governorate =
  | 'Capital'
  | 'Hawalli'
  | 'Farwaniya'
  | 'Ahmadi'
  | 'Jahra'
  | 'Mubarak Al-Kabeer';

export type IdCardStatus = 'Verified' | 'Pending review' | 'Expired' | 'Not uploaded';
export type Availability = 'Mornings' | 'Afternoons' | 'Evenings' | 'Weekends' | 'Full time';
export type Gender = 'Female' | 'Male';

export interface Candidate {
  id: string;
  nameEn: string;
  nameAr: string;
  gender: Gender;
  age: number;
  nationality: string;
  nationalityAr: string;
  motherKuwaiti: boolean;
  governorate: Governorate;
  homeArea: string;
  homeAreaAr: string;
  drivingLicence: boolean;
  hasVideo: boolean;
  hasResume: boolean;
  committed: boolean;
  bankName: string | null;
  currency: 'KWD';
  profileComplete: boolean;
  tags: string[];
  skills: string[];
  experience: string[];
  university: string;
  currentlyStudying: boolean;
  graduationYear: number;
  degree: string;
  fieldOfStudy: string;
  certificates: string[];
  availability: Availability[];
  assigned: boolean;
  assignedCompanyId: string | null;
  assignedStoreId: string | null;
  assignedStart: string | null;
  idCardStatus: IdCardStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  nameEn: string;
  nameAr: string;
  sector: string;
}

export interface Store {
  id: string;
  companyId: string;
  nameEn: string;
  nameAr: string;
  area: string;
  governorate: Governorate;
}

export interface WorkRequest {
  id: string;
  companyId: string;
  storeId: string;
  titleEn: string;
  titleAr: string;
  role: string;
  headcount: number;
  filled: number;
  startDate: string;
  endDate: string;
  shifts: Availability[];
  status: 'Open' | 'Partly filled' | 'Filled' | 'Closed';
}

export type InvitationStatus = 'Sent' | 'Seen' | 'Accepted' | 'Declined' | 'Expired';

export interface WorkInvitation {
  id: string;
  requestId: string;
  candidateId: string;
  status: InvitationStatus;
  sentAt: string;
  respondedAt: string | null;
}

export type PayModel = 'hourly' | 'fixed_price' | 'monthly_salary';

/** Amounts are KWD with 3 decimals, as strings, to avoid rounding surprises. */
export interface PayTerms {
  id: string;
  candidateId: string;
  companyId: string;
  storeId: string;
  requestId: string | null;
  model: PayModel;
  candidateRateKwd: string;
  companyRateKwd: string;
  unit: 'hour' | 'project' | 'month';
  salaryDay: number | null;
  transferCostKwd: string;
  startDate: string;
  endDate: string | null;
  status: 'Draft' | 'Active' | 'Ended';
  signedAt: string | null;
}

export interface HoursEntry {
  id: string;
  candidateId: string;
  storeId: string;
  payTermsId: string;
  date: string;
  hours: number;
  source: 'Clock in/out' | 'Manual entry';
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface InvoiceLine {
  description: string;
  sourceIds: string[];
  quantity: number;
  unitPriceKwd: string;
  amountKwd: string;
}

export interface ClientInvoice {
  id: string;
  companyId: string;
  issuedAt: string;
  dueAt: string;
  status: 'Draft' | 'Issued' | 'Paid' | 'Overdue' | 'Void';
  lines: InvoiceLine[];
  totalKwd: string;
}

// ---------------------------------------------------------------------------
// The 28 legacy staff candidate search filters
// ---------------------------------------------------------------------------

export type FilterControl = 'multi-select' | 'yes-no' | 'number-range' | 'date-range';

export interface StaffSearchFilter {
  /** 1-based position in the legacy filter panel, top to bottom. */
  position: number;
  group: 'Profile' | 'Education' | 'Current Assignment' | 'Certificates';
  labelEn: string;
  labelAr: string;
  /** Legacy search-index attribute, kept so parity with legacy can be checked. */
  legacyAttribute: string;
  control: FilterControl;
  searchable: boolean;
  /** Candidate field(s) in this file that the filter reads. */
  candidateFields: (keyof Candidate)[];
}

export const staffSearchFilters: StaffSearchFilter[] = [
  { position: 1, group: 'Profile', labelEn: 'Tags', labelAr: 'الوسوم', legacyAttribute: 'candidateTags.tag', control: 'multi-select', searchable: true, candidateFields: ['tags'] },
  { position: 2, group: 'Profile', labelEn: 'Gender', labelAr: 'الجنس', legacyAttribute: 'candidate_gender', control: 'multi-select', searchable: false, candidateFields: ['gender'] },
  { position: 3, group: 'Profile', labelEn: 'Age', labelAr: 'العمر', legacyAttribute: 'candidate_birth_timestamp', control: 'number-range', searchable: false, candidateFields: ['age'] },
  { position: 4, group: 'Profile', labelEn: 'Created By', labelAr: 'تاريخ الإنشاء', legacyAttribute: 'candidate_created_at_timestamp', control: 'date-range', searchable: false, candidateFields: ['createdAt'] },
  { position: 5, group: 'Profile', labelEn: 'Update By', labelAr: 'تاريخ التحديث', legacyAttribute: 'candidate_updated_at_timestamp', control: 'date-range', searchable: false, candidateFields: ['updatedAt'] },
  { position: 6, group: 'Profile', labelEn: 'Driving license', labelAr: 'رخصة القيادة', legacyAttribute: 'candidate_driving_license', control: 'yes-no', searchable: false, candidateFields: ['drivingLicence'] },
  { position: 7, group: 'Profile', labelEn: 'Have Video?', labelAr: 'لديه فيديو؟', legacyAttribute: 'have_video', control: 'yes-no', searchable: false, candidateFields: ['hasVideo'] },
  { position: 8, group: 'Profile', labelEn: 'Have Resume?', labelAr: 'لديه سيرة ذاتية؟', legacyAttribute: 'have_resume', control: 'yes-no', searchable: false, candidateFields: ['hasResume'] },
  { position: 9, group: 'Profile', labelEn: 'Committed?', labelAr: 'ملتزم؟', legacyAttribute: 'candidate_committed', control: 'yes-no', searchable: false, candidateFields: ['committed'] },
  { position: 10, group: 'Profile', labelEn: 'Bank', labelAr: 'البنك', legacyAttribute: 'bank.bank_name', control: 'multi-select', searchable: true, candidateFields: ['bankName'] },
  { position: 11, group: 'Profile', labelEn: 'Home Location', labelAr: 'منطقة السكن', legacyAttribute: 'currentLocations.en', control: 'multi-select', searchable: true, candidateFields: ['homeArea', 'governorate'] },
  { position: 12, group: 'Profile', labelEn: 'Nationality', labelAr: 'الجنسية', legacyAttribute: 'country.country_name_en', control: 'multi-select', searchable: true, candidateFields: ['nationality'] },
  { position: 13, group: 'Profile', labelEn: 'Mom Kuwaiti', labelAr: 'الأم كويتية', legacyAttribute: 'candidate_mom_kuwaiti', control: 'yes-no', searchable: false, candidateFields: ['motherKuwaiti'] },
  { position: 14, group: 'Profile', labelEn: 'Currency Code', labelAr: 'رمز العملة', legacyAttribute: 'currency_code', control: 'multi-select', searchable: false, candidateFields: ['currency'] },
  { position: 15, group: 'Profile', labelEn: 'Is Profile Completed?', labelAr: 'هل الملف مكتمل؟', legacyAttribute: 'isProfileCompleted', control: 'yes-no', searchable: false, candidateFields: ['profileComplete'] },
  { position: 16, group: 'Education', labelEn: 'Skill', labelAr: 'المهارة', legacyAttribute: 'candidateSkills.skill', control: 'multi-select', searchable: true, candidateFields: ['skills'] },
  { position: 17, group: 'Education', labelEn: 'Experience', labelAr: 'الخبرة', legacyAttribute: 'candidateExperiences.experience', control: 'multi-select', searchable: true, candidateFields: ['experience'] },
  { position: 18, group: 'Education', labelEn: 'School/University', labelAr: 'المدرسة/الجامعة', legacyAttribute: 'university.university_name', control: 'multi-select', searchable: true, candidateFields: ['university'] },
  { position: 19, group: 'Education', labelEn: 'Currently Studying', labelAr: 'يدرس حالياً', legacyAttribute: 'candidateEducations.is_currently_studying', control: 'yes-no', searchable: false, candidateFields: ['currentlyStudying'] },
  { position: 20, group: 'Education', labelEn: 'Graduation Year', labelAr: 'سنة التخرج', legacyAttribute: 'candidateEducations.graduation_year', control: 'multi-select', searchable: true, candidateFields: ['graduationYear'] },
  { position: 21, group: 'Education', labelEn: 'Degree', labelAr: 'الشهادة', legacyAttribute: 'candidateEducations.degree.degree_name_en', control: 'multi-select', searchable: true, candidateFields: ['degree'] },
  { position: 22, group: 'Education', labelEn: 'Field of Study', labelAr: 'التخصص', legacyAttribute: 'candidateEducations.major.major_name_en', control: 'multi-select', searchable: true, candidateFields: ['fieldOfStudy'] },
  { position: 23, group: 'Current Assignment', labelEn: 'Company', labelAr: 'الشركة', legacyAttribute: 'store.company.company_name', control: 'multi-select', searchable: true, candidateFields: ['assignedCompanyId'] },
  { position: 24, group: 'Current Assignment', labelEn: 'Store', labelAr: 'الفرع', legacyAttribute: 'store.store_name', control: 'multi-select', searchable: true, candidateFields: ['assignedStoreId'] },
  { position: 25, group: 'Current Assignment', labelEn: 'Assigned', labelAr: 'معيّن', legacyAttribute: 'assigned', control: 'yes-no', searchable: false, candidateFields: ['assigned'] },
  { position: 26, group: 'Current Assignment', labelEn: 'Assigned date range', labelAr: 'فترة التعيين', legacyAttribute: 'start_date_timestamp', control: 'date-range', searchable: false, candidateFields: ['assignedStart'] },
  { position: 27, group: 'Current Assignment', labelEn: 'ID Status', labelAr: 'حالة البطاقة المدنية', legacyAttribute: 'candidateIdCard.status', control: 'multi-select', searchable: false, candidateFields: ['idCardStatus'] },
  { position: 28, group: 'Certificates', labelEn: 'Certificate Name', labelAr: 'اسم الشهادة', legacyAttribute: 'candidateCertificates.certificateName.en', control: 'multi-select', searchable: true, candidateFields: ['certificates'] },
];

// ---------------------------------------------------------------------------
// Companies and stores
// ---------------------------------------------------------------------------

export const companies: Company[] = [
  { id: 'CO-01', nameEn: 'Dana Coffee House', nameAr: 'بيت قهوة دانة', sector: 'Cafés' },
  { id: 'CO-02', nameEn: 'Burgan Books', nameAr: 'كتب برقان', sector: 'Retail' },
  { id: 'CO-03', nameEn: 'Seef Events Co.', nameAr: 'شركة السيف للفعاليات', sector: 'Events' },
  { id: 'CO-04', nameEn: 'Lulu Market (made-up branch group)', nameAr: 'سوق لولو (مجموعة فروع تجريبية)', sector: 'Grocery' },
  { id: 'CO-05', nameEn: 'Failaka Fitness', nameAr: 'فيلكا للياقة', sector: 'Fitness' },
];

export const stores: Store[] = [
  { id: 'ST-01', companyId: 'CO-01', nameEn: 'Dana Coffee – Salmiya', nameAr: 'قهوة دانة – السالمية', area: 'Salmiya', governorate: 'Hawalli' },
  { id: 'ST-02', companyId: 'CO-01', nameEn: 'Dana Coffee – The Avenues', nameAr: 'قهوة دانة – الأفنيوز', area: 'Al Rai', governorate: 'Farwaniya' },
  { id: 'ST-03', companyId: 'CO-02', nameEn: 'Burgan Books – Kuwait City', nameAr: 'كتب برقان – مدينة الكويت', area: 'Sharq', governorate: 'Capital' },
  { id: 'ST-04', companyId: 'CO-03', nameEn: 'Seef Events – Marina Hall', nameAr: 'السيف للفعاليات – قاعة المارينا', area: 'Salmiya', governorate: 'Hawalli' },
  { id: 'ST-05', companyId: 'CO-04', nameEn: 'Lulu Market – Fahaheel', nameAr: 'سوق لولو – الفحيحيل', area: 'Fahaheel', governorate: 'Ahmadi' },
  { id: 'ST-06', companyId: 'CO-04', nameEn: 'Lulu Market – Jahra', nameAr: 'سوق لولو – الجهراء', area: 'Jahra', governorate: 'Jahra' },
  { id: 'ST-07', companyId: 'CO-05', nameEn: 'Failaka Fitness – Sabah Al-Salem', nameAr: 'فيلكا للياقة – صباح السالم', area: 'Sabah Al-Salem', governorate: 'Mubarak Al-Kabeer' },
];

// ---------------------------------------------------------------------------
// Candidates (32 made-up people)
// ---------------------------------------------------------------------------

const KU = 'Kuwait University';
const AUK = 'American University of Kuwait';
const GUST = 'Gulf University for Science and Technology';
const PAAET = 'Public Authority for Applied Education and Training';
const ACM = 'Australian College of Kuwait';

export const candidates: Candidate[] = [
  { id: 'C-1001', nameEn: 'Noor Salem', nameAr: 'نور سالم', gender: 'Female', age: 21, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Hawalli', homeArea: 'Salmiya', homeAreaAr: 'السالمية', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Barista trained', 'Weekend available'], skills: ['Customer service', 'Barista', 'English'], experience: ['Café crew'], university: KU, currentlyStudying: true, graduationYear: 2028, degree: 'Bachelor', fieldOfStudy: 'Business Administration', certificates: ['Food safety'], availability: ['Evenings', 'Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Verified', createdAt: '2026-02-11', updatedAt: '2026-12-02' },
  { id: 'C-1002', nameEn: 'Faisal Al-Otaibi', nameAr: 'فيصل العتيبي', gender: 'Male', age: 23, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: false, governorate: 'Capital', homeArea: 'Kaifan', homeAreaAr: 'كيفان', drivingLicence: true, hasVideo: false, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Team lead'], skills: ['Cash handling', 'Inventory', 'Arabic'], experience: ['Retail sales', 'Stock clerk'], university: PAAET, currentlyStudying: false, graduationYear: 2025, degree: 'Diploma', fieldOfStudy: 'Accounting', certificates: [], availability: ['Full time'], assigned: true, assignedCompanyId: 'CO-02', assignedStoreId: 'ST-03', assignedStart: '2026-09-01', idCardStatus: 'Verified', createdAt: '2025-11-03', updatedAt: '2026-11-20' },
  { id: 'C-1003', nameEn: 'Mariam Al-Mutairi', nameAr: 'مريم المطيري', gender: 'Female', age: 20, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Farwaniya', homeArea: 'Khaitan', homeAreaAr: 'خيطان', drivingLicence: false, hasVideo: true, hasResume: false, committed: false, bankName: null, currency: 'KWD', profileComplete: false, tags: [], skills: ['Customer service', 'Social media'], experience: [], university: KU, currentlyStudying: true, graduationYear: 2029, degree: 'Bachelor', fieldOfStudy: 'Media', certificates: [], availability: ['Afternoons'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Pending review', createdAt: '2026-06-19', updatedAt: '2026-10-05' },
  { id: 'C-1004', nameEn: 'Yousef Hassan', nameAr: 'يوسف حسن', gender: 'Male', age: 22, nationality: 'Egyptian', nationalityAr: 'مصري', motherKuwaiti: false, governorate: 'Hawalli', homeArea: 'Hawalli', homeAreaAr: 'حولي', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: ['Event crew', 'Fast learner'], skills: ['Event setup', 'Crowd guidance', 'English', 'Arabic'], experience: ['Event crew', 'Promoter'], university: AUK, currentlyStudying: true, graduationYear: 2027, degree: 'Bachelor', fieldOfStudy: 'Marketing', certificates: ['First aid'], availability: ['Evenings', 'Weekends'], assigned: true, assignedCompanyId: 'CO-03', assignedStoreId: 'ST-04', assignedStart: '2026-10-15', idCardStatus: 'Verified', createdAt: '2025-08-22', updatedAt: '2026-12-10' },
  { id: 'C-1005', nameEn: 'Lulwa Al-Ajmi', nameAr: 'لولوة العجمي', gender: 'Female', age: 24, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Ahmadi', homeArea: 'Fahaheel', homeAreaAr: 'الفحيحيل', drivingLicence: true, hasVideo: false, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: ['Cashier'], skills: ['Cash handling', 'Customer service'], experience: ['Cashier'], university: PAAET, currentlyStudying: false, graduationYear: 2024, degree: 'Diploma', fieldOfStudy: 'Business Administration', certificates: ['Food safety'], availability: ['Mornings', 'Afternoons'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Expired', createdAt: '2025-05-14', updatedAt: '2026-09-30' },
  { id: 'C-1006', nameEn: 'Abdulaziz Al-Shammari', nameAr: 'عبدالعزيز الشمري', gender: 'Male', age: 19, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: false, governorate: 'Jahra', homeArea: 'Jahra', homeAreaAr: 'الجهراء', drivingLicence: false, hasVideo: false, hasResume: false, committed: false, bankName: null, currency: 'KWD', profileComplete: false, tags: [], skills: ['Stocking'], experience: [], university: 'High school', currentlyStudying: true, graduationYear: 2026, degree: 'High school', fieldOfStudy: 'Science', certificates: [], availability: ['Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Not uploaded', createdAt: '2026-09-02', updatedAt: '2026-09-02' },
  { id: 'C-1007', nameEn: 'Shaikha Al-Enezi', nameAr: 'شيخة العنزي', gender: 'Female', age: 22, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Capital', homeArea: 'Adailiya', homeAreaAr: 'العديلية', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Barista trained', 'Team lead'], skills: ['Barista', 'Team leadership', 'English'], experience: ['Café crew', 'Shift supervisor'], university: GUST, currentlyStudying: true, graduationYear: 2027, degree: 'Bachelor', fieldOfStudy: 'Business Administration', certificates: ['Food safety', 'Barista level 2'], availability: ['Mornings', 'Afternoons'], assigned: true, assignedCompanyId: 'CO-01', assignedStoreId: 'ST-01', assignedStart: '2026-08-10', idCardStatus: 'Verified', createdAt: '2025-03-09', updatedAt: '2026-12-15' },
  { id: 'C-1008', nameEn: 'Omar Farouk', nameAr: 'عمر فاروق', gender: 'Male', age: 25, nationality: 'Jordanian', nationalityAr: 'أردني', motherKuwaiti: false, governorate: 'Farwaniya', homeArea: 'Farwaniya', homeAreaAr: 'الفروانية', drivingLicence: true, hasVideo: true, hasResume: true, committed: false, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: [], skills: ['Inventory', 'Delivery coordination'], experience: ['Warehouse assistant'], university: ACM, currentlyStudying: false, graduationYear: 2023, degree: 'Diploma', fieldOfStudy: 'Logistics', certificates: ['Forklift basics'], availability: ['Full time'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Verified', createdAt: '2025-01-27', updatedAt: '2026-07-18' },
  { id: 'C-1009', nameEn: 'Dalal Al-Rashidi', nameAr: 'دلال الرشيدي', gender: 'Female', age: 21, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: false, governorate: 'Mubarak Al-Kabeer', homeArea: 'Sabah Al-Salem', homeAreaAr: 'صباح السالم', drivingLicence: false, hasVideo: true, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Fitness front desk'], skills: ['Reception', 'Customer service', 'English'], experience: ['Receptionist'], university: KU, currentlyStudying: true, graduationYear: 2028, degree: 'Bachelor', fieldOfStudy: 'Physical Education', certificates: ['First aid'], availability: ['Evenings'], assigned: true, assignedCompanyId: 'CO-05', assignedStoreId: 'ST-07', assignedStart: '2026-11-01', idCardStatus: 'Verified', createdAt: '2026-01-15', updatedAt: '2026-12-01' },
  { id: 'C-1010', nameEn: 'Hamad Al-Kandari', nameAr: 'حمد الكندري', gender: 'Male', age: 20, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: true, governorate: 'Hawalli', homeArea: 'Jabriya', homeAreaAr: 'الجابرية', drivingLicence: true, hasVideo: false, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: [], skills: ['Customer service', 'Arabic'], experience: ['Retail sales'], university: GUST, currentlyStudying: true, graduationYear: 2029, degree: 'Bachelor', fieldOfStudy: 'Computer Science', certificates: [], availability: ['Afternoons', 'Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Pending review', createdAt: '2026-07-07', updatedAt: '2026-11-11' },
  { id: 'C-1011', nameEn: 'Aisha Mahmoud', nameAr: 'عائشة محمود', gender: 'Female', age: 23, nationality: 'Egyptian', nationalityAr: 'مصرية', motherKuwaiti: false, governorate: 'Hawalli', homeArea: 'Salmiya', homeAreaAr: 'السالمية', drivingLicence: false, hasVideo: true, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Bilingual'], skills: ['Tutoring', 'English', 'Arabic', 'Customer service'], experience: ['Tutor', 'Bookstore assistant'], university: AUK, currentlyStudying: false, graduationYear: 2025, degree: 'Bachelor', fieldOfStudy: 'English Literature', certificates: ['IELTS 7.5'], availability: ['Mornings', 'Afternoons'], assigned: true, assignedCompanyId: 'CO-02', assignedStoreId: 'ST-03', assignedStart: '2026-06-01', idCardStatus: 'Verified', createdAt: '2025-04-18', updatedAt: '2026-10-29' },
  { id: 'C-1012', nameEn: 'Bader Al-Dosari', nameAr: 'بدر الدوسري', gender: 'Male', age: 22, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: false, governorate: 'Ahmadi', homeArea: 'Mangaf', homeAreaAr: 'المنقف', drivingLicence: true, hasVideo: true, hasResume: false, committed: false, bankName: null, currency: 'KWD', profileComplete: false, tags: ['Event crew'], skills: ['Event setup', 'Sound setup'], experience: ['Event crew'], university: PAAET, currentlyStudying: true, graduationYear: 2027, degree: 'Diploma', fieldOfStudy: 'Electrical Technology', certificates: [], availability: ['Evenings', 'Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Pending review', createdAt: '2026-03-30', updatedAt: '2026-08-14' },
  { id: 'C-1013', nameEn: 'Reem Al-Fadhli', nameAr: 'ريم الصباح', gender: 'Female', age: 20, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Capital', homeArea: 'Shuwaikh', homeAreaAr: 'الشويخ', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: ['Barista trained'], skills: ['Barista', 'Latte art', 'English'], experience: ['Café crew'], university: KU, currentlyStudying: true, graduationYear: 2028, degree: 'Bachelor', fieldOfStudy: 'Architecture', certificates: ['Barista level 1'], availability: ['Mornings', 'Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Verified', createdAt: '2026-04-21', updatedAt: '2026-12-08' },
  { id: 'C-1014', nameEn: 'Mohammad Al-Balushi', nameAr: 'محمد البلوشي', gender: 'Male', age: 26, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: true, governorate: 'Jahra', homeArea: 'Sulaibiya', homeAreaAr: 'الصليبية', drivingLicence: true, hasVideo: false, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Driver'], skills: ['Driving', 'Delivery coordination'], experience: ['Delivery driver', 'Stock clerk'], university: PAAET, currentlyStudying: false, graduationYear: 2022, degree: 'Diploma', fieldOfStudy: 'Logistics', certificates: [], availability: ['Full time'], assigned: true, assignedCompanyId: 'CO-04', assignedStoreId: 'ST-06', assignedStart: '2026-05-20', idCardStatus: 'Verified', createdAt: '2024-12-02', updatedAt: '2026-11-05' },
  { id: 'C-1015', nameEn: 'Fatima Al-Azmi', nameAr: 'فاطمة العازمي', gender: 'Female', age: 19, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: false, governorate: 'Mubarak Al-Kabeer', homeArea: 'Qurain', homeAreaAr: 'القرين', drivingLicence: false, hasVideo: false, hasResume: false, committed: false, bankName: null, currency: 'KWD', profileComplete: false, tags: [], skills: ['Customer service'], experience: [], university: 'High school', currentlyStudying: true, graduationYear: 2026, degree: 'High school', fieldOfStudy: 'Arts', certificates: [], availability: ['Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Not uploaded', createdAt: '2026-10-10', updatedAt: '2026-10-10' },
  { id: 'C-1016', nameEn: 'Khaled Nasser', nameAr: 'خالد ناصر', gender: 'Male', age: 24, nationality: 'Syrian', nationalityAr: 'سوري', motherKuwaiti: false, governorate: 'Farwaniya', homeArea: 'Jleeb Al-Shuyoukh', homeAreaAr: 'جليب الشيوخ', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: ['Cashier'], skills: ['Cash handling', 'Inventory', 'Arabic'], experience: ['Cashier', 'Stock clerk'], university: ACM, currentlyStudying: false, graduationYear: 2024, degree: 'Bachelor', fieldOfStudy: 'Accounting', certificates: ['Food safety'], availability: ['Mornings', 'Afternoons', 'Evenings'], assigned: true, assignedCompanyId: 'CO-04', assignedStoreId: 'ST-05', assignedStart: '2026-07-01', idCardStatus: 'Verified', createdAt: '2025-02-25', updatedAt: '2026-12-12' },
  { id: 'C-1017', nameEn: 'Noura Al-Failakawi', nameAr: 'نورة الفيلكاوي', gender: 'Female', age: 22, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Hawalli', homeArea: 'Salwa', homeAreaAr: 'سلوى', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Event crew', 'Bilingual'], skills: ['Event hosting', 'English', 'Arabic'], experience: ['Promoter', 'Event crew'], university: AUK, currentlyStudying: true, graduationYear: 2027, degree: 'Bachelor', fieldOfStudy: 'Marketing', certificates: ['First aid'], availability: ['Evenings', 'Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Verified', createdAt: '2025-10-19', updatedAt: '2026-11-27' },
  { id: 'C-1018', nameEn: 'Saad Al-Harbi', nameAr: 'سعد الحربي', gender: 'Male', age: 21, nationality: 'Saudi', nationalityAr: 'سعودي', motherKuwaiti: false, governorate: 'Capital', homeArea: 'Qortuba', homeAreaAr: 'قرطبة', drivingLicence: false, hasVideo: false, hasResume: true, committed: false, bankName: null, currency: 'KWD', profileComplete: true, tags: [], skills: ['Data entry', 'Excel'], experience: ['Office assistant'], university: GUST, currentlyStudying: true, graduationYear: 2028, degree: 'Bachelor', fieldOfStudy: 'Finance', certificates: [], availability: ['Afternoons'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Pending review', createdAt: '2026-05-05', updatedAt: '2026-09-19' },
  { id: 'C-1019', nameEn: 'Hessa Al-Otaibi', nameAr: 'حصة العتيبي', gender: 'Female', age: 23, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Farwaniya', homeArea: 'Andalous', homeAreaAr: 'الأندلس', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: ['Team lead'], skills: ['Team leadership', 'Customer service', 'Cash handling'], experience: ['Shift supervisor', 'Retail sales'], university: KU, currentlyStudying: false, graduationYear: 2026, degree: 'Bachelor', fieldOfStudy: 'Business Administration', certificates: ['Food safety'], availability: ['Mornings', 'Full time'], assigned: true, assignedCompanyId: 'CO-01', assignedStoreId: 'ST-02', assignedStart: '2026-04-12', idCardStatus: 'Verified', createdAt: '2025-06-06', updatedAt: '2026-12-18' },
  { id: 'C-1020', nameEn: 'Ali Reza Karimi', nameAr: 'علي رضا', gender: 'Male', age: 22, nationality: 'Iranian', nationalityAr: 'إيراني', motherKuwaiti: false, governorate: 'Hawalli', homeArea: 'Hawalli', homeAreaAr: 'حولي', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: [], skills: ['Barista', 'Customer service'], experience: ['Café crew'], university: ACM, currentlyStudying: true, graduationYear: 2027, degree: 'Diploma', fieldOfStudy: 'Hospitality', certificates: ['Barista level 1'], availability: ['Evenings'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Verified', createdAt: '2026-02-02', updatedAt: '2026-10-22' },
  { id: 'C-1021', nameEn: 'Latifa Al-Mutairi', nameAr: 'لطيفة المطيري', gender: 'Female', age: 25, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: false, governorate: 'Ahmadi', homeArea: 'Fintas', homeAreaAr: 'الفنطاس', drivingLicence: true, hasVideo: false, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: ['Fitness front desk'], skills: ['Reception', 'Membership sales'], experience: ['Receptionist', 'Sales assistant'], university: PAAET, currentlyStudying: false, graduationYear: 2023, degree: 'Diploma', fieldOfStudy: 'Business Administration', certificates: [], availability: ['Mornings', 'Afternoons'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Expired', createdAt: '2025-07-12', updatedAt: '2026-06-25' },
  { id: 'C-1022', nameEn: 'Jassim Al-Enezi', nameAr: 'جاسم العنزي', gender: 'Male', age: 20, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: true, governorate: 'Jahra', homeArea: 'Jahra', homeAreaAr: 'الجهراء', drivingLicence: true, hasVideo: true, hasResume: false, committed: false, bankName: null, currency: 'KWD', profileComplete: false, tags: [], skills: ['Stocking', 'Customer service'], experience: [], university: KU, currentlyStudying: true, graduationYear: 2029, degree: 'Bachelor', fieldOfStudy: 'Law', certificates: [], availability: ['Weekends', 'Evenings'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Pending review', createdAt: '2026-08-28', updatedAt: '2026-11-02' },
  { id: 'C-1023', nameEn: 'Sara Al-Kandari', nameAr: 'سارة الكندري', gender: 'Female', age: 21, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Mubarak Al-Kabeer', homeArea: 'Sabah Al-Salem', homeAreaAr: 'صباح السالم', drivingLicence: false, hasVideo: true, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Bilingual'], skills: ['Social media', 'Content writing', 'English'], experience: ['Promoter'], university: AUK, currentlyStudying: true, graduationYear: 2028, degree: 'Bachelor', fieldOfStudy: 'Media', certificates: [], availability: ['Afternoons', 'Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Verified', createdAt: '2026-03-03', updatedAt: '2026-12-05' },
  { id: 'C-1024', nameEn: 'Talal Al-Rashidi', nameAr: 'طلال الرشيدي', gender: 'Male', age: 23, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: false, governorate: 'Capital', homeArea: 'Kaifan', homeAreaAr: 'كيفان', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: ['Event crew'], skills: ['Event setup', 'Crowd guidance', 'Team leadership'], experience: ['Event crew', 'Shift supervisor'], university: GUST, currentlyStudying: false, graduationYear: 2026, degree: 'Bachelor', fieldOfStudy: 'Marketing', certificates: ['First aid'], availability: ['Evenings', 'Weekends', 'Full time'], assigned: true, assignedCompanyId: 'CO-03', assignedStoreId: 'ST-04', assignedStart: '2026-09-20', idCardStatus: 'Verified', createdAt: '2025-09-09', updatedAt: '2026-12-14' },
  { id: 'C-1025', nameEn: 'Anoud Al-Shammari', nameAr: 'عنود الشمري', gender: 'Female', age: 22, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Hawalli', homeArea: 'Salmiya', homeAreaAr: 'السالمية', drivingLicence: true, hasVideo: false, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Barista trained'], skills: ['Barista', 'Customer service'], experience: ['Café crew'], university: KU, currentlyStudying: true, graduationYear: 2027, degree: 'Bachelor', fieldOfStudy: 'Psychology', certificates: [], availability: ['Mornings'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Verified', createdAt: '2025-12-12', updatedAt: '2026-11-16' },
  { id: 'C-1026', nameEn: 'Rakan Al-Ajmi', nameAr: 'راكان العجمي', gender: 'Male', age: 19, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: false, governorate: 'Ahmadi', homeArea: 'Fahaheel', homeAreaAr: 'الفحيحيل', drivingLicence: false, hasVideo: false, hasResume: false, committed: false, bankName: null, currency: 'KWD', profileComplete: false, tags: [], skills: ['Stocking'], experience: [], university: 'High school', currentlyStudying: true, graduationYear: 2026, degree: 'High school', fieldOfStudy: 'Science', certificates: [], availability: ['Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Not uploaded', createdAt: '2026-11-01', updatedAt: '2026-11-01' },
  { id: 'C-1027', nameEn: 'Dana Yousef', nameAr: 'دانة يوسف', gender: 'Female', age: 24, nationality: 'Lebanese', nationalityAr: 'لبنانية', motherKuwaiti: false, governorate: 'Hawalli', homeArea: 'Jabriya', homeAreaAr: 'الجابرية', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: ['Bilingual', 'Team lead'], skills: ['English', 'French', 'Customer service', 'Team leadership'], experience: ['Shift supervisor', 'Bookstore assistant'], university: AUK, currentlyStudying: false, graduationYear: 2025, degree: 'Bachelor', fieldOfStudy: 'Business Administration', certificates: ['IELTS 8.0'], availability: ['Full time'], assigned: true, assignedCompanyId: 'CO-02', assignedStoreId: 'ST-03', assignedStart: '2026-03-01', idCardStatus: 'Verified', createdAt: '2025-01-08', updatedAt: '2026-12-03' },
  { id: 'C-1028', nameEn: 'Mubarak Al-Dosari', nameAr: 'مبارك الدوسري', gender: 'Male', age: 22, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: true, governorate: 'Farwaniya', homeArea: 'Khaitan', homeAreaAr: 'خيطان', drivingLicence: true, hasVideo: true, hasResume: true, committed: false, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: [], skills: ['Cash handling', 'Inventory'], experience: ['Cashier'], university: PAAET, currentlyStudying: true, graduationYear: 2027, degree: 'Diploma', fieldOfStudy: 'Accounting', certificates: [], availability: ['Afternoons', 'Evenings'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Pending review', createdAt: '2026-06-06', updatedAt: '2026-10-17' },
  { id: 'C-1029', nameEn: 'Ghanima Al-Azmi', nameAr: 'غنيمة العازمي', gender: 'Female', age: 20, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: false, governorate: 'Mubarak Al-Kabeer', homeArea: 'Qurain', homeAreaAr: 'القرين', drivingLicence: false, hasVideo: true, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: [], skills: ['Tutoring', 'Arabic', 'Data entry'], experience: ['Tutor'], university: KU, currentlyStudying: true, graduationYear: 2029, degree: 'Bachelor', fieldOfStudy: 'Education', certificates: [], availability: ['Afternoons'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Verified', createdAt: '2026-04-04', updatedAt: '2026-11-23' },
  { id: 'C-1030', nameEn: 'Nawaf Al-Balushi', nameAr: 'نواف البلوشي', gender: 'Male', age: 25, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: true, governorate: 'Jahra', homeArea: 'Sulaibiya', homeAreaAr: 'الصليبية', drivingLicence: true, hasVideo: false, hasResume: true, committed: true, bankName: 'Demo National Bank', currency: 'KWD', profileComplete: true, tags: ['Driver'], skills: ['Driving', 'Stocking'], experience: ['Delivery driver'], university: PAAET, currentlyStudying: false, graduationYear: 2023, degree: 'Diploma', fieldOfStudy: 'Logistics', certificates: [], availability: ['Full time', 'Mornings'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Expired', createdAt: '2025-03-21', updatedAt: '2026-08-08' },
  { id: 'C-1031', nameEn: 'Layan Al-Harbi', nameAr: 'ليان الحربي', gender: 'Female', age: 21, nationality: 'Kuwaiti', nationalityAr: 'كويتية', motherKuwaiti: true, governorate: 'Capital', homeArea: 'Adailiya', homeAreaAr: 'العديلية', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Event crew'], skills: ['Event hosting', 'English', 'Social media'], experience: ['Promoter'], university: GUST, currentlyStudying: true, graduationYear: 2028, degree: 'Bachelor', fieldOfStudy: 'Marketing', certificates: [], availability: ['Evenings', 'Weekends'], assigned: false, assignedCompanyId: null, assignedStoreId: null, assignedStart: null, idCardStatus: 'Verified', createdAt: '2026-05-25', updatedAt: '2026-12-09' },
  { id: 'C-1032', nameEn: 'Abdullah Al-Failakawi', nameAr: 'عبدالله الفيلكاوي', gender: 'Male', age: 23, nationality: 'Kuwaiti', nationalityAr: 'كويتي', motherKuwaiti: false, governorate: 'Hawalli', homeArea: 'Salwa', homeAreaAr: 'سلوى', drivingLicence: true, hasVideo: true, hasResume: true, committed: true, bankName: 'Gulf Demo Bank', currency: 'KWD', profileComplete: true, tags: ['Fitness front desk'], skills: ['Reception', 'Customer service', 'Membership sales'], experience: ['Receptionist'], university: ACM, currentlyStudying: false, graduationYear: 2026, degree: 'Bachelor', fieldOfStudy: 'Physical Education', certificates: ['First aid'], availability: ['Evenings', 'Full time'], assigned: true, assignedCompanyId: 'CO-05', assignedStoreId: 'ST-07', assignedStart: '2026-10-01', idCardStatus: 'Verified', createdAt: '2025-08-30', updatedAt: '2026-12-16' },
];

// ---------------------------------------------------------------------------
// Work requests, invitations, pay terms, hours and invoices
// ---------------------------------------------------------------------------

export const workRequests: WorkRequest[] = [
  { id: 'R-1042', companyId: 'CO-01', storeId: 'ST-01', titleEn: 'Evening barista, weekends', titleAr: 'باريستا مسائي، عطلة نهاية الأسبوع', role: 'Barista', headcount: 3, filled: 1, startDate: '2027-01-08', endDate: '2027-03-31', shifts: ['Evenings', 'Weekends'], status: 'Partly filled' },
  { id: 'R-1043', companyId: 'CO-03', storeId: 'ST-04', titleEn: 'Event crew for winter season', titleAr: 'طاقم فعاليات لموسم الشتاء', role: 'Event crew', headcount: 8, filled: 2, startDate: '2027-01-15', endDate: '2027-02-28', shifts: ['Evenings', 'Weekends'], status: 'Partly filled' },
  { id: 'R-1044', companyId: 'CO-04', storeId: 'ST-05', titleEn: 'Morning cashier', titleAr: 'أمين صندوق صباحي', role: 'Cashier', headcount: 2, filled: 0, startDate: '2027-01-05', endDate: '2027-06-30', shifts: ['Mornings'], status: 'Open' },
  { id: 'R-1045', companyId: 'CO-02', storeId: 'ST-03', titleEn: 'Full-time bookstore assistant', titleAr: 'مساعد مكتبة بدوام كامل', role: 'Sales assistant', headcount: 1, filled: 1, startDate: '2026-03-01', endDate: '2027-02-28', shifts: ['Full time'], status: 'Filled' },
  { id: 'R-1046', companyId: 'CO-05', storeId: 'ST-07', titleEn: 'Front desk, evenings', titleAr: 'استقبال مسائي', role: 'Receptionist', headcount: 2, filled: 2, startDate: '2026-10-01', endDate: '2027-03-31', shifts: ['Evenings'], status: 'Filled' },
];

export const workInvitations: WorkInvitation[] = [
  { id: 'INV-W-001', requestId: 'R-1042', candidateId: 'C-1001', status: 'Accepted', sentAt: '2026-12-14', respondedAt: '2026-12-15' },
  { id: 'INV-W-002', requestId: 'R-1042', candidateId: 'C-1013', status: 'Seen', sentAt: '2026-12-14', respondedAt: null },
  { id: 'INV-W-003', requestId: 'R-1042', candidateId: 'C-1025', status: 'Declined', sentAt: '2026-12-14', respondedAt: '2026-12-16' },
  { id: 'INV-W-004', requestId: 'R-1042', candidateId: 'C-1020', status: 'Sent', sentAt: '2026-12-18', respondedAt: null },
  { id: 'INV-W-005', requestId: 'R-1043', candidateId: 'C-1017', status: 'Accepted', sentAt: '2026-12-10', respondedAt: '2026-12-11' },
  { id: 'INV-W-006', requestId: 'R-1043', candidateId: 'C-1031', status: 'Seen', sentAt: '2026-12-10', respondedAt: null },
  { id: 'INV-W-007', requestId: 'R-1043', candidateId: 'C-1012', status: 'Expired', sentAt: '2026-12-01', respondedAt: null },
  { id: 'INV-W-008', requestId: 'R-1044', candidateId: 'C-1005', status: 'Sent', sentAt: '2026-12-19', respondedAt: null },
  { id: 'INV-W-009', requestId: 'R-1044', candidateId: 'C-1028', status: 'Declined', sentAt: '2026-12-19', respondedAt: '2026-12-20' },
];

export const payTerms: PayTerms[] = [
  { id: 'CTR-1042', candidateId: 'C-1001', companyId: 'CO-01', storeId: 'ST-01', requestId: 'R-1042', model: 'hourly', candidateRateKwd: '3.250', companyRateKwd: '5.000', unit: 'hour', salaryDay: null, transferCostKwd: '0.250', startDate: '2027-01-08', endDate: '2027-03-31', status: 'Active', signedAt: '2026-12-16' },
  { id: 'CTR-1043', candidateId: 'C-1017', companyId: 'CO-03', storeId: 'ST-04', requestId: 'R-1043', model: 'fixed_price', candidateRateKwd: '45.000', companyRateKwd: '70.000', unit: 'project', salaryDay: null, transferCostKwd: '0.250', startDate: '2027-01-15', endDate: '2027-02-28', status: 'Draft', signedAt: null },
  { id: 'CTR-1045', candidateId: 'C-1027', companyId: 'CO-02', storeId: 'ST-03', requestId: 'R-1045', model: 'monthly_salary', candidateRateKwd: '320.000', companyRateKwd: '410.000', unit: 'month', salaryDay: 28, transferCostKwd: '0.500', startDate: '2026-03-01', endDate: '2027-02-28', status: 'Active', signedAt: '2026-02-25' },
  { id: 'CTR-1046', candidateId: 'C-1009', companyId: 'CO-05', storeId: 'ST-07', requestId: 'R-1046', model: 'hourly', candidateRateKwd: '3.000', companyRateKwd: '4.750', unit: 'hour', salaryDay: null, transferCostKwd: '0.250', startDate: '2026-11-01', endDate: '2027-03-31', status: 'Active', signedAt: '2026-10-28' },
  { id: 'CTR-1047', candidateId: 'C-1032', companyId: 'CO-05', storeId: 'ST-07', requestId: 'R-1046', model: 'hourly', candidateRateKwd: '3.000', companyRateKwd: '4.750', unit: 'hour', salaryDay: null, transferCostKwd: '0.250', startDate: '2026-10-01', endDate: '2027-03-31', status: 'Active', signedAt: '2026-09-27' },
  { id: 'CTR-1016', candidateId: 'C-1016', companyId: 'CO-04', storeId: 'ST-05', requestId: null, model: 'hourly', candidateRateKwd: '2.750', companyRateKwd: '4.250', unit: 'hour', salaryDay: null, transferCostKwd: '0.250', startDate: '2026-07-01', endDate: null, status: 'Active', signedAt: '2026-06-28' },
  { id: 'CTR-1019', candidateId: 'C-1019', companyId: 'CO-01', storeId: 'ST-02', requestId: null, model: 'monthly_salary', candidateRateKwd: '350.000', companyRateKwd: '450.000', unit: 'month', salaryDay: 1, transferCostKwd: '0.500', startDate: '2026-04-12', endDate: null, status: 'Active', signedAt: '2026-04-10' },
];

export const hoursEntries: HoursEntry[] = [
  { id: 'TS-R-1042-01', candidateId: 'C-1001', storeId: 'ST-01', payTermsId: 'CTR-1042', date: '2026-12-18', hours: 5, source: 'Clock in/out', status: 'Approved' },
  { id: 'TS-R-1042-02', candidateId: 'C-1001', storeId: 'ST-01', payTermsId: 'CTR-1042', date: '2026-12-19', hours: 4.5, source: 'Clock in/out', status: 'Approved' },
  { id: 'TS-R-1042-03', candidateId: 'C-1001', storeId: 'ST-01', payTermsId: 'CTR-1042', date: '2026-12-20', hours: 6, source: 'Manual entry', status: 'Pending' },
  { id: 'TS-1046-01', candidateId: 'C-1009', storeId: 'ST-07', payTermsId: 'CTR-1046', date: '2026-12-17', hours: 4, source: 'Clock in/out', status: 'Approved' },
  { id: 'TS-1047-01', candidateId: 'C-1032', storeId: 'ST-07', payTermsId: 'CTR-1047', date: '2026-12-17', hours: 5, source: 'Manual entry', status: 'Rejected' },
  { id: 'TS-1016-01', candidateId: 'C-1016', storeId: 'ST-05', payTermsId: 'CTR-1016', date: '2026-12-16', hours: 8, source: 'Clock in/out', status: 'Approved' },
];

export const clientInvoices: ClientInvoice[] = [
  {
    id: 'INV-1042', companyId: 'CO-01', issuedAt: '2026-12-21', dueAt: '2027-01-05', status: 'Issued',
    lines: [{ description: 'Noor Salem – approved hours (TS-R-1042)', sourceIds: ['CTR-1042', 'TS-R-1042-01'], quantity: 5, unitPriceKwd: '5.000', amountKwd: '25.000' }],
    totalKwd: '25.000',
  },
  {
    id: 'INV-1046', companyId: 'CO-05', issuedAt: '2026-12-01', dueAt: '2026-12-15', status: 'Overdue',
    lines: [
      { description: 'Dalal Al-Rashidi – approved hours', sourceIds: ['CTR-1046', 'TS-1046-01'], quantity: 4, unitPriceKwd: '4.750', amountKwd: '19.000' },
      { description: 'Abdullah Al-Failakawi – approved hours', sourceIds: ['CTR-1047'], quantity: 10, unitPriceKwd: '4.750', amountKwd: '47.500' },
    ],
    totalKwd: '66.500',
  },
  {
    id: 'INV-1045', companyId: 'CO-02', issuedAt: '2026-11-28', dueAt: '2026-12-12', status: 'Paid',
    lines: [{ description: 'Dana Yousef – November monthly salary', sourceIds: ['CTR-1045'], quantity: 1, unitPriceKwd: '410.000', amountKwd: '410.000' }],
    totalKwd: '410.000',
  },
];

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------

export const candidateById = (id: string) => candidates.find((c) => c.id === id);
export const companyById = (id: string) => companies.find((c) => c.id === id);
export const storeById = (id: string) => stores.find((s) => s.id === id);
export const requestById = (id: string) => workRequests.find((r) => r.id === id);
