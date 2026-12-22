import {
  companyById,
  storeById,
  workRequests,
  payTerms,
  type WorkRequest,
  type Availability,
  type Store,
} from '../../data/mockData';
import {
  eligible,
  placed,
  money,
  fils,
  remaining,
  labels,
  named,
  when,
  type T,
  type Hub,
  type Placement,
} from './hub';
import { normalize, optionLabel } from './filters';
import { I } from './ui';

export const shiftName = (s: Availability, t: T) => t(s, optionLabel(s, true));
export const unitName = (p: Pick<Placement, 'unit'>, t: T) =>
  p.unit === 'hour'
    ? t('per hour', 'للساعة')
    : p.unit === 'month'
      ? t('per month', 'للشهر')
      : t('per project', 'للمشروع');
export function Mark({ r }: { r: WorkRequest }) {
  const i = Number(r.companyId.slice(-2)) - 1;
  return (
    <span aria-hidden className={'sg-mark paint' + i}>
      <I size={23} name={['coffee', 'layers', 'star', 'wallet', 'sparkles'][i] || 'building'} />
    </span>
  );
}

export function branchArea(s: Store, ar: boolean) {
  if (!ar) return s.area;
  const local = optionLabel(s.area, true);
  if (local !== s.area) return local;
  const same = s.nameEn.split(' – ')[1] === s.area;
  if (same) return s.nameAr.split(' – ')[1] || s.area;
  return (
    ({ Sharq: 'شرق', 'Al Rai': 'الري', Salmiya: 'السالمية' } as Record<string, string>)[s.area] ?? s.area
  );
}

// These are examples of role descriptions for review. They never gate a real or simulated decision.
function duties(role: string, t: T) {
  switch (role) {
    case 'Barista':
      return [
        t(
          'Prepare drinks, take orders and reset the coffee station between shifts.',
          'حضّر المشروبات واستقبل الطلبات وجهّز ركن القهوة للوردية التالية.',
        ),
        t('Coffee preparation and customer service', 'تحضير القهوة وخدمة العملاء'),
      ];
    case 'Cashier':
      return [
        t(
          'Scan items, handle checkout and help shoppers with returns.',
          'سجّل المشتريات وأتمم عمليات الدفع وساعد المتسوقين في الإرجاع.',
        ),
        t('Cash handling and customer service', 'التعامل مع النقد وخدمة العملاء'),
      ];
    case 'Event crew':
      return [
        t(
          'Welcome guests, check registrations and guide groups around the venue.',
          'استقبل الضيوف وراجع التسجيل وأرشد المجموعات داخل موقع الفعالية.',
        ),
        t('Guest service and teamwork', 'خدمة الضيوف والعمل الجماعي'),
      ];
    case 'Receptionist':
      return [
        t(
          'Welcome members, check bookings and answer front desk enquiries.',
          'استقبل المشتركين وراجع الحجوزات وأجب عن الاستفسارات.',
        ),
        t('Customer service and scheduling', 'خدمة العملاء وتنظيم المواعيد'),
      ];
    case 'Sales assistant':
      return [
        t(
          'Help shoppers find items, restock shelves and prepare displays.',
          'ساعد المتسوقين في البحث عن المنتجات ورتّب الأرفف وجهّز المعروضات.',
        ),
        t('Retail sales and customer service', 'مبيعات التجزئة وخدمة العملاء'),
      ];
    default:
      return [
        t('Duties pending', 'المهام قيد التحديد'),
        t('Ask for requirements before accepting', 'استفسر عن المتطلبات قبل القبول'),
      ];
  }
}

export function jobInfo(r: WorkRequest, h: Hub) {
  const { person, data, ar, t } = h;
  const offer = data.placements.find((x) => x.candidateId === person.id && x.requestId === r.id);
  const application = data.applications.find((x) => x.candidateId === person.id && x.requestId === r.id);
  const branch = storeById(r.storeId)!,
    store = named(branch, ar),
    company = companyById(r.companyId)!;
  const brand = store.split(' – ')[0];
  const label = named(company, ar);
  const location = branchArea(branch, ar) + ' · ' + optionLabel(branch.governorate, ar);
  const proposed = payTerms.find((x) => x.requestId === r.id);
  const rate = offer?.rate ?? (proposed ? fils(proposed.candidateRateKwd) : 0);
  const unit = offer?.unit ?? proposed?.unit;
  const pay =
    rate && unit ? money(rate) + ' · ' + unitName({ unit }, t) : t('Pay not listed', 'الأجر غير مُعلن');
  const w = data.jobWindows?.[r.id];
  const shifts = r.shifts.map((s) => shiftName(s, t)).join(' · ');
  const example = !w && r.id === workRequests[0].id;
  const window =
    w?.start && w.end
      ? w.start + ' – ' + w.end
      : example
        ? '16:00 – 22:00'
        : t('Times pending', 'التوقيت قيد التحديد');
  const deadline = w?.deadline ? when(w.deadline, ar) : t('No deadline listed', 'الموعد الأخير غير مُعلن');
  const count = remaining(data, r);
  const filled = !count || r.status === 'Filled';
  const closed = filled || r.status === 'Closed';
  const applied = !!application || offer?.stage === 'applied';
  const rejected = application?.status === 'rejected';
  const shortlisted = application?.status === 'shortlisted';
  const invited = offer?.stage === 'invited';
  const blocked = person.assigned || data.placements.some((x) => x.candidateId === person.id && placed(x));
  const canAccept = invited && !closed && eligible(person) && !blocked && !!rate;
  const changed =
    invited &&
    !closed &&
    !!offer.previousOffer &&
    (offer.previousOffer.rate !== rate || offer.previousOffer.unit !== unit);
  const canApply = !closed && !applied && !offer;
  const active =
    offer &&
    ['assigned', 'confirmed', 'submitted', 'rejected', 'disputed', 'corrected', 'approved'].includes(
      offer.stage,
    );
  const status =
    closed && !active
      ? t('Closed', 'مغلقة')
      : offer && offer.stage !== 'applied'
        ? t(...labels[offer.stage])
        : rejected
          ? t('Rejected', 'لم يتم الاختيار')
          : shortlisted
            ? t('Shortlisted', 'ضمن القائمة المختصرة')
            : applied
              ? t('Applied', 'تم التقديم')
              : t('Open', 'مفتوحة');
  const eligibility =
    !invited || closed
      ? status
      : blocked
        ? t('Already assigned', 'لديك تعيين')
        : !eligible(person)
          ? t('ID review needed', 'مراجعة الهوية مطلوبة')
          : !rate
            ? t('Rate pending', 'الأجر قيد التحديد')
            : t('Eligible', 'مؤهّل');
  const next =
    closed && !active
      ? t('Applications have closed for this role.', 'أُغلق باب التقديم لهذه الوظيفة.')
      : invited
        ? canAccept
          ? t(
              'Accept to join the shortlist. The employer confirms your place.',
              'اقبل الدعوة للانضمام إلى القائمة المختصرة. يؤكد صاحب العمل تعيينك.',
            )
          : eligibility + ' · ' + t('Resolve this before accepting.', 'يجب معالجة ذلك قبل القبول.')
        : offer?.stage === 'accepted'
          ? t(
              'Staff will match you to the shift. Placement is pending.',
              'سيتولى فريق التوظيف إسناد الوردية. التعيين بانتظار التأكيد.',
            )
          : offer?.stage === 'assigned'
            ? t('Awaiting confirmation by the employer.', 'بانتظار تأكيد صاحب العمل.')
            : active
              ? t('Open your placement for next steps.', 'افتح تفاصيل التعيين للمتابعة.')
              : offer?.stage === 'expired' || offer?.stage === 'declined' || rejected
                ? t('You can explore other open roles.', 'يمكنك تصفح الشواغر الأخرى.')
                : shortlisted
                  ? t(
                      'You are on the shortlist. Watch for an invitation.',
                      'أنت ضمن القائمة المختصرة. ترقّب الدعوة.',
                    )
                  : applied
                    ? t(
                        'Staff will review your application. Follow it in Invitations.',
                        'سيراجع فريق التوظيف طلبك. تابعه في الدعوات.',
                      )
                    : t(
                        'Share your profile for review. A work invitation may follow.',
                        'أرسل ملفك للمراجعة. قد تصلك دعوة للعمل بعدها.',
                      );
  const [duty, skill] = duties(r.role, t);
  const title = t(r.titleEn, r.titleAr);
  const search = normalize(
    [
      r.id,
      r.titleEn,
      r.titleAr,
      company.nameEn,
      company.nameAr,
      branch.nameEn,
      branch.nameAr,
      r.role,
      branch.area,
      branchArea(branch, true),
      ...duties(r.role, (s) => s),
      ...duties(r.role, (_, a) => a),
      shifts,
    ].join(' '),
  );
  const key = person.id + r.id;
  const suggested = t('I’m interested in this shift.', 'أرغب في هذه الوردية.');
  return {
    title,
    offer,
    application,
    store,
    branch,
    brand,
    label,
    location,
    company,
    rate,
    unit,
    pay,
    shifts,
    window,
    example,
    deadline,
    count,
    closed,
    applied,
    invited,
    canAccept,
    changed,
    canApply,
    status,
    eligibility,
    next,
    duty,
    skill,
    search,
    suggested,
    marked: data.saved.includes(key),
    toggle: () =>
      h.save(
        data.saved.includes(key)
          ? ['Removed from saved', 'أُزيلت من المحفوظات']
          : ['Opportunity saved', 'حُفظت الفرصة'],
        (d) => {
          d.saved = d.saved.includes(key) ? d.saved.filter((x) => x !== key) : [...d.saved, key];
        },
        r.id,
      ),
    respond: (accept: boolean, message: string, reviewed = false) => {
      if (
        !offer ||
        !invited ||
        closed ||
        !message.trim() ||
        (accept && (!canAccept || (changed && !reviewed)))
      )
        return false;
      return h.save(
        accept ? ['Invitation accepted', 'تم قبول الدعوة'] : ['Invitation declined', 'تم رفض الدعوة'],
        (d) => {
          const row = d.placements.find((x) => x.id === offer.id && x.candidateId === person.id)!;
          row.stage = accept ? 'accepted' : 'declined';
          row.response = message.trim();
          d.current = row.id;
        },
        offer.id,
      );
    },
    apply: (note: string) =>
      canApply &&
      (!h.next || !!data.journey?.profile) &&
      !!note.trim() &&
      h.save(
        ['Application submitted', 'أُرسل طلب التوظيف'],
        (d) => {
          d.applications.push({
            candidateId: person.id,
            requestId: r.id,
            note: note.trim(),
            ...(h.next ? { profile: h.data.journey?.profile } : {}),
          });
        },
        r.id,
      ),
  };
}
export type JobInfo = ReturnType<typeof jobInfo>;
