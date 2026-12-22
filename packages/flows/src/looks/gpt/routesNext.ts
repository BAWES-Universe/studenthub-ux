import { named, roleLabels, type Role, type T, type State } from './hub';
import { focusPerson } from './period';
import { candidates, stores, workRequests } from '../../data/mockData';
export type Way = { path: string; name: string; icon: string; note?: string };
export const selfService = ['setup', 'hire', 'team', 'files'];
export const sections: Record<Role, string[]> = {
  worker: [
    'home',
    'account',
    'files',
    'access',
    'help',
    'discover',
    'today',
    'shifts',
    'invites',
    'pay',
    'profile',
    'transfers',
    'clock',
    'history',
  ],
  employer: [
    ...selfService,
    'requests',
    'shortlist',
    'hours',
    'statements',
    'company',
    'period',
    'transfers',
  ],
  delegate: ['requests', 'shortlist', 'hours', 'statements', 'company', 'period'],
  staff: ['people', 'intake', 'queue', 'period', 'company', 'exceptions', 'transfers', 'reports', 'letters'],
  group: ['period', 'company', 'transfers'],
  finance: ['salary', 'export', 'billing', 'period', 'company', 'reports'],
  admin: ['orgs', 'company', 'audit', 'reports', 'contexts', 'permissions'],
  support: ['cases', 'inbox'],
};
export const offices: Role[] = ['staff', 'group', 'employer', 'delegate', 'finance', 'admin', 'support'];
export const isBusiness = (r: Role, k: string) => r === 'employer' && selfService.includes(k);
export function canVisit(role: Role, screen: string, d: State) {
  return (
    !!sections[role]?.includes(screen) &&
    (role === 'worker' ||
      isBusiness(role, screen) ||
      (!!d.journey?.roles?.includes(role) && (role !== 'delegate' || d.delegate)))
  );
}
export function destinations(t: T): Record<string, [string, string]> {
  return {
    home: [t('My work', 'عملي'), 'home'],
    account: [t('Edit profile', 'تعديل الملف'), 'user'],
    files: [t('Files', 'الملفات'), 'file-check'],
    access: [t('Access', 'الصلاحيات'), 'shield'],
    help: [t('Help', 'المساعدة'), 'message'],
    discover: [t('Find jobs', 'الوظائف'), 'compass'],
    today: [t('Today', 'اليوم'), 'home'],
    shifts: [t('Shifts', 'الورديات'), 'calendar-days'],
    invites: [t('Invitations & interviews', 'الدعوات والمقابلات'), 'mail'],
    pay: [t('Pay', 'الأجر'), 'wallet'],
    profile: [t('My profile', 'ملفي'), 'user'],
    transfers: [t('Transfers', 'النقل'), 'arrow-right'],
    history: [t('Certificates', 'الشهادات'), 'file-check'],
    clock: [t('Time clock', 'الحضور'), 'clock'],
    hire: [t('Hire', 'توظيف'), 'briefcase-business'],
    setup: [t('Company setup', 'إعداد الشركة'), 'building'],
    team: [t('Team', 'الفريق'), 'users'],
    requests: [t('Requests', 'الطلبات'), 'briefcase-business'],
    shortlist: [t('Shortlist', 'المرشحون'), 'user-check'],
    hours: [t('Timesheets', 'الساعات'), 'clock'],
    statements: [t('Invoices', 'الفواتير'), 'receipt-text'],
    company: [t('Companies', 'الشركات'), 'building'],
    period: [t('Roster', 'الدوام'), 'file-spreadsheet'],
    people: [t('People', 'الأشخاص'), 'users'],
    intake: [t('Hiring inbox', 'طلبات التوظيف'), 'mail'],
    queue: [t('Assignments', 'التعيينات'), 'clipboard-check'],
    exceptions: [t('Resolve hours', 'تسوية الساعات'), 'triangle-alert'],
    reports: [t('Reports', 'التقارير'), 'list'],
    letters: [t('Issue certificates', 'إصدار الشهادات'), 'file-check'],
    salary: [t('Salaries', 'الرواتب'), 'calculator'],
    export: [t('Payroll', 'كشوف الرواتب'), 'banknote'],
    billing: [t('Reconcile', 'المطابقة'), 'receipt-text'],
    orgs: [t('Organizations', 'المؤسسات'), 'building'],
    audit: [t('Audit', 'السجل'), 'history'],
    contexts: [t('Find a workspace', 'بحث عن مساحة'), 'search'],
    permissions: [t('Team access', 'وصول الفريق'), 'shield'],
    cases: [t('Support', 'الدعم'), 'message'],
    inbox: [t('Tickets', 'التذاكر'), 'mail'],
  };
}
export function describe(role: Role, ar: boolean, t: T) {
  return role === 'worker'
    ? t('Personal', 'شخصي')
    : role === 'employer'
      ? named(stores[0], ar).split(' – ')[0] + ' · ' + t(...roleLabels[role])
      : role === 'delegate'
        ? named(stores[0], ar) + ' · ' + t(...roleLabels[role])
        : t(...roleLabels[role]);
}
export function catalog(t: T, ar: boolean, d: State, signed: boolean) {
  const items: Way[] = [];
  const add = (path: string, name: string, icon: string, note = '') => items.push({ path, name, icon, note });
  const all = destinations(t);
  add('worker/home', t('My work', 'عملي'), 'home');
  add(
    'employer/hire/new',
    t('Hire · New request', 'توظيف · طلب جديد'),
    'plus',
    t('Save a draft', 'حفظ مسودة'),
  );
  add('run', t('Run operations', 'إدارة العمليات'), 'layers');
  add('worker/discover', t('Find jobs', 'البحث عن وظائف'), 'compass');
  add('employer/setup', t('Create or join a company', 'إنشاء شركة أو الانضمام إليها'), 'building');
  if (!signed) {
    add('signup', t('Create account', 'إنشاء حساب'), 'user');
    add('login', t('Sign in', 'تسجيل الدخول'), 'user-check');
  }
  for (const r of ['worker', ...offices] as Role[])
    for (const screen of sections[r]) {
      const path = r + '/' + screen;
      if (signed && canVisit(r, screen, d) && !items.some((e) => e.path === path)) {
        add(
          path,
          ...all[screen],
          isBusiness(r, screen) ? d.business?.company || t('My business', 'شركتي') : describe(r, ar, t),
        );
      }
    }
  for (const r of workRequests)
    add(
      (signed ? 'worker/discover/' : 'guest/') + r.id,
      t(r.titleEn, r.titleAr),
      'compass',
      r.id +
        ' · ' +
        named(
          stores.find((s) => s.id === r.storeId)!,
          ar,
        ),
    );
  if (signed) {
    if (canVisit('staff', 'people', d)) {
      add(
        'staff/exceptions/ST-05',
        t('Fahaheel hours', 'ساعات الفحيحيل'),
        'clock',
        named(
          stores.find((s) => s.id === 'ST-05')!,
          ar,
        ),
      );
      add(
        'staff/exceptions/A-001',
        t('Disputed hours', 'ساعات متنازع عليها'),
        'triangle-alert',
        'A-001 · ' + named(focusPerson, ar),
      );
      for (const c of candidates) add('staff/people/' + c.id, named(c, ar), 'user', c.id);
    }
    for (const p of d.placements)
      if (p.candidateId === focusPerson.id)
        add('worker/invites/' + p.id, p.id, 'mail', t('My invitation', 'دعوتي'));
    for (const req of d.business?.requests || [])
      add('employer/hire/' + req.id, req.title, 'briefcase-business', req.id);
  }
  return items;
}
