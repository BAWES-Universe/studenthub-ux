import { companyName, myHistory, workHistory } from './day';
import { stateOf, windows } from './period';
import { useEffect, useRef, useState } from 'react';
import { candidateById, companyById, storeById } from '../../data/mockData';
import { named, useHub, when, type Placement, type Pair, type T } from './hub';
import { Btn, Chip, Field, I, KeyValue, Modal, Note } from './ui';
import './certificate.css';

export type Edition = { first: string; last: string; includeRole: boolean; version: number };
type Series = { owner: string; draft?: Edition; issued: Edition[] };
export type CertificateBook = Record<string, Series>;
type Mode = 'source' | 'draft' | 'issued';
export type Evidence = {
  id: string;
  role: string;
  from: string;
  through: string;
  recipient: string;
  reference: string;
  company: string;
  store: string;
  ar: boolean;
  t: T;
};

function title(s: Evidence) {
  return s.t('Certificate of Appreciation', 'شهادة تقدير');
}
function dates(s: Evidence, e: Edition) {
  return when(e.first, s.ar) + (e.last !== e.first ? ' – ' + when(e.last, s.ar) : '');
}
function stamp(s: Evidence, e: Edition, m: Mode) {
  const type =
    m === 'draft'
      ? s.t('Staff draft', 'مسودة التوظيف')
      : m === 'source'
        ? s.t('Work history', 'سجل العمل')
        : s.t('Issued by staff', 'صادرة عن فريق التوظيف');
  return type + '   /   ' + s.reference + '   /   ' + s.id + (m === 'source' ? '' : '   /   v' + e.version);
}

// The same in-browser typesetting is used for the preview and the PDF.
// The watermark is baked into the image. There is no real signature.
function draw(c: HTMLCanvasElement, s: Evidence, e: Edition, m: Mode) {
  const g = c.getContext('2d');
  if (!g) throw Error();
  c.width = 1680;
  c.height = 1188;
  const ink = '#211d4d',
    blue = '#493bd7',
    lavender = '#e7e4ff',
    apricot = '#ff8b60';
  g.fillStyle = '#fffdf9';
  g.fillRect(0, 0, c.width, c.height);
  g.lineWidth = 3;
  g.strokeStyle = lavender;
  g.strokeRect(40, 40, 1600, 1108);
  g.lineWidth = 1.5;
  g.strokeStyle = blue;
  g.strokeRect(55, 55, 1570, 1078);
  for (const [x, y, k] of [
    [55, 55, 1],
    [1625, 1133, -1],
  ]) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = [blue, '#867cf2', lavender, apricot][i];
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 184 - i * 40, 0, Math.PI / 2);
      g.fill();
    }
    g.restore();
  }
  function line(text: string, y: number, size: number, weight: number, color = ink, latin = false) {
    g!.font = weight + ' ' + size + 'px SGInter,SGArabic,Arial,sans-serif';
    g!.direction = s.ar && !latin ? 'rtl' : 'ltr';
    g!.textAlign = 'center';
    g!.fillStyle = color;
    g!.fillText(text, 840, y, 1260);
  }
  line('StudentHub', 165, 52, 780, ink, true);
  line(title(s), 318, 85, 730, blue);
  line(s.t('Presented to', 'تُمنح إلى'), 432, 34, 500);
  line(s.recipient, 550, 78, 720);
  g.fillStyle = apricot;
  g.fillRect(785, 600, 110, 7);
  line(s.t('In recognition of work with', 'تقديرًا للعمل لدى'), 678, 34, 500);
  line(s.company, 755, 50, 710);
  line(s.store + (e.includeRole ? '    /    ' + s.role : ''), 822, 35, 560);
  line(dates(s, e), 900, 38, 690);
  line(stamp(s, e, m), 1010, 27, 600, blue);
  line(s.t('DEMO   /   Unsigned sample', 'DEMO   /   نموذج غير موقّع'), 1082, 27, 700, ink);
  g.save();
  g.translate(840, 606);
  g.rotate(-0.44);
  g.font = '850 385px SGInter,Arial,sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(73,59,215,.135)';
  g.fillText('DEMO', 0, 128);
  g.restore();
}

// A single A4 landscape page with a locally rendered JPEG. Stream lengths
// and xref offsets are byte counts, so shaped Arabic needs no external fonts.
function pagePdf(c: HTMLCanvasElement) {
  const jpg = Uint8Array.from(atob(c.toDataURL('image/jpeg', 0.95).split(',')[1]), (a) => a.charCodeAt(0));
  const parts: BlobPart[] = [],
    offsets: number[] = [];
  let size = 0;
  function put(text: string) {
    const b = new TextEncoder().encode(text);
    parts.push(b);
    size += b.length;
  }
  function obj(n: number, text: string) {
    offsets.push(size);
    put(n + ' 0 obj\n' + text);
  }
  put('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  obj(2, '<< /Type /Pages /Count 1 /Kids [3 0 R] >>\nendobj\n');
  obj(
    3,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Art 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
  );
  obj(
    4,
    '<< /Type /XObject /Subtype /Image /Width ' +
      c.width +
      ' /Height ' +
      c.height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
      jpg.length +
      ' >>\nstream\n',
  );
  parts.push(jpg);
  size += jpg.length;
  put('\nendstream\nendobj\n');
  const draw = 'q 842 0 0 595 0 0 cm /Art Do Q\n';
  obj(5, '<< /Length ' + draw.length + ' >>\nstream\n' + draw + 'endstream\nendobj\n');
  const table = size;
  put('xref\n0 6\n0000000000 65535 f \n');
  for (const offset of offsets) put(String(offset).padStart(10, '0') + ' 00000 n \n');
  put('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + table + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}

export function Paper({ source: s, edition: e, mode }: { source: Evidence; edition: Edition; mode: Mode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current!;
    draw(c, s, e, mode);
    if (document.fonts.status === 'loading')
      void document.fonts.ready.then(() => {
        if (canvas.current === c) draw(c, s, e, mode);
      });
  }, [s, e, mode]);
  return (
    <canvas
      ref={canvas}
      className="sg-award"
      role="img"
      aria-label={[
        'DEMO',
        title(s),
        s.recipient,
        s.company,
        s.store,
        e.includeRole ? s.role : '',
        dates(s, e),
        stamp(s, e, mode),
      ]
        .filter(Boolean)
        .join(' · ')}
    />
  );
}

export function Download({
  compact = false,
  source: s,
  edition: e,
  mode,
}: {
  compact?: boolean;
  source: Evidence;
  edition: Edition;
  mode: 'source' | 'issued';
}) {
  const [failed, fail] = useState(false);
  function download() {
    try {
      const c = document.createElement('canvas');
      draw(c, s, e, mode);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(pagePdf(c));
      a.download =
        'DEMO-' + (mode === 'source' ? 'history-' : 'certificate-v' + e.version + '-') + s.id + '.pdf';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      fail(false);
    } catch {
      fail(true);
    }
  }
  return (
    <>
      <Btn
        small
        icon="download"
        aria-label={compact ? s.t('Download work history PDF', 'تنزيل ملف سجل العمل') : undefined}
        kind={mode === 'source' ? 'line' : 'main'}
        onClick={download}
      >
        {compact
          ? 'PDF'
          : mode === 'source'
            ? s.t('Work history PDF', 'ملف سجل العمل PDF')
            : s.t('Download PDF', 'تنزيل PDF')}
      </Btn>
      {failed && (
        <Note tone="red">
          {s.t('The file could not be created. Try again.', 'تعذّر تجهيز الملف. حاول مجددًا.')}
        </Note>
      )}
    </>
  );
}

// Only an approved allocation belonging to the current worker can supply a PDF.
// This uses the existing unsigned work-history template, separate from staff issuance.
export function PeriodCertificate({
  id = workHistory.id,
  preview = false,
  compact = false,
}: {
  id?: string;
  preview?: boolean;
  compact?: boolean;
}) {
  const { ar, t, role, person, data, personalSeat } = useHub();
  const a = myHistory(data, person.id, id);
  if (!personalSeat || role !== 'worker' || !a) return null;
  const row = stateOf(data).cells[a.id];
  if (!row.early && !row.late) return null;
  const from = (row.early ? windows.early : windows.late)[0];
  const through = (row.late ? windows.late : windows.early)[1];
  const source: Evidence = {
    id: a.id,
    reference: person.id,
    recipient: named(person, ar),
    company: companyName(a.site, ar),
    store: named(a.site, ar),
    from,
    through,
    role: '',
    ar,
    t,
  };
  const edition = { first: from, last: through, includeRole: false, version: row.version };
  return (
    <>
      {preview && <Paper source={source} edition={edition} mode="source" />}
      <Download compact={compact} source={source} edition={edition} mode="source" />
    </>
  );
}

function CertificateRow({ p }: { p: Placement }) {
  const { role, data, t, ar, save, focusCase, switchSeat } = useHub();
  const staff = role === 'staff';
  const request = data.requests.find((r) => r.id === p.requestId);
  const c = candidateById(p.candidateId),
    company = request && companyById(request.companyId),
    store = request && storeById(request.storeId);
  const series = data.certificates?.[p.id];
  const active = series?.issued[0];
  const draft = staff ? series?.draft : undefined;
  const [mode, setMode] = useState<'edit' | 'check' | 'view'>(),
    [editing, edit] = useState<Edition>();
  if (!request || !company || !store || !c || (series && series.owner !== c.id)) return null;
  const complete =
    p.stage === 'approved' &&
    p.hours > 0 &&
    !!p.shiftDate &&
    p.shiftDate >= request.startDate &&
    p.shiftDate <= request.endDate;
  if (!complete || !p.shiftDate)
    return (
      <div className="sg-edition tight">
        <div className="between">
          <strong>{named(store, ar)}</strong>
          <Chip tone="amber">{t('No approved shift', 'لا وردية معتمدة')}</Chip>
        </div>
        <p className="small muted">
          {t(
            'This demo needs a dated, approved work record to preview a certificate.',
            'تحتاج المعاينة إلى سجل عمل مؤرخ ومعتمد لإنشاء شهادة.',
          )}
        </p>
      </div>
    );
  const source: Evidence = {
    id: p.id,
    from: request.startDate,
    through: p.shiftDate,
    recipient: named(c, ar),
    reference: c.id,
    company: named(company, ar),
    store: named(store, ar),
    role: ar ? request.titleAr : request.titleEn,
    ar,
    t,
  };
  const base: Edition = { first: p.shiftDate, last: p.shiftDate, includeRole: false, version: 1 };
  const next = (active?.version ?? 0) + 1;
  const version = mode === 'edit' ? editing : mode === 'check' ? draft : active;
  const valid =
    !!version &&
    version.first >= source.from &&
    version.last <= source.through &&
    version.first <= version.last;
  const changed =
    !!version &&
    (!active ||
      version.first !== active.first ||
      version.last !== active.last ||
      version.includeRole !== active.includeRole);
  const safeSave = valid && changed && JSON.stringify(version) !== JSON.stringify(draft);
  function showDraft() {
    edit({ ...(draft ?? active ?? base), version: next });
    setMode('edit');
  }
  function act(issue: boolean) {
    if (!staff || !version || !valid || !changed || version.version !== next) return;
    if (issue ? mode !== 'check' || version !== draft : mode !== 'edit' || !safeSave) return;
    const msg: Pair = issue
      ? active
        ? ['Certificate corrected', 'صُححت الشهادة']
        : ['Certificate issued', 'صدرت الشهادة']
      : active
        ? ['Correction drafted', 'أُعدّت مسودة تصحيح']
        : ['Certificate drafted', 'أُعدّت مسودة الشهادة'];
    if (
      save(
        msg,
        (d) => {
          const book = (d.certificates ??= {});
          const row = (book[p.id] ??= { owner: p.candidateId, issued: [] });
          if (row.owner !== p.candidateId || row.issued.length + 1 !== next) return;
          if (issue) {
            if (!row.draft || JSON.stringify(row.draft) !== JSON.stringify(version)) return;
            row.issued.unshift(row.draft);
            delete row.draft;
          } else row.draft = { ...version };
        },
        'EXP-' + p.id,
      )
    ) {
      setMode(issue ? 'view' : 'check');
    }
  }
  const wording = (e: Edition) =>
    e.includeRole
      ? t('Company, store and job', 'الشركة والفرع والوظيفة')
      : t('Company and store', 'الشركة والفرع');
  return (
    <section className="sg-edition tight">
      <div className="between">
        <div>
          <strong>{source.store}</strong>
          <p className="muted small">
            <bdi>{p.id}</bdi> · {when(p.shiftDate, ar)}
          </p>
        </div>
        <div className="row">
          {active && (
            <Chip tone="green">
              {t('Issued', 'صادرة')} <bdi>v{active.version}</bdi>
            </Chip>
          )}
          {draft && (
            <Chip tone="amber">
              {t('Draft', 'مسودة')} <bdi>v{draft.version}</bdi>
            </Chip>
          )}
        </div>
      </div>
      {!active && !draft && (
        <p className="muted small">
          {staff
            ? t('Approved work record. Ready for a draft.', 'سجل عمل معتمد. يمكنك إعداد مسودة.')
            : t(
                'Staff haven’t issued a copy yet. You can download your work history now.',
                'لم تصدر نسخة من فريق التوظيف بعد. يمكنك تنزيل سجل عملك الآن.',
              )}
        </p>
      )}
      {draft && (
        <p className="muted small">
          {t('This draft is visible only to staff.', 'هذه المسودة ظاهرة لفريق التوظيف فقط.')}
        </p>
      )}
      {!!active && active.version > 1 && (
        <p className="small">
          {t(
            'Corrected edition. The latest copy is available below.',
            'نسخة مصحّحة. يمكنك تنزيل آخر إصدار أدناه.',
          )}
        </p>
      )}
      <div className="row">
        {staff &&
          (draft ? (
            <Btn small onClick={() => setMode('check')}>
              {t('Review draft', 'مراجعة المسودة')}
            </Btn>
          ) : (
            <Btn small icon="file-check" onClick={showDraft}>
              {active ? t('Correct certificate', 'تصحيح الشهادة') : t('Prepare certificate', 'إعداد شهادة')}
            </Btn>
          ))}
        {active && (
          <>
            <Btn small kind="line" icon="eye" onClick={() => setMode('view')}>
              {t('View certificate', 'عرض الشهادة')}
            </Btn>
            <Download source={source} edition={active} mode="issued" />
          </>
        )}
        {!staff && <Download source={source} edition={base} mode="source" />}
      </div>
      {mode && version && (
        <Modal
          title={
            mode === 'view'
              ? title(source)
              : mode === 'edit'
                ? t('Prepare certificate', 'إعداد شهادة')
                : t('Review draft', 'مراجعة المسودة')
          }
          close={() => setMode(undefined)}
          footer={
            <>
              {mode === 'edit' && staff && (
                <Btn disabled={!safeSave} onClick={() => act(false)}>
                  {active ? t('Save correction draft', 'حفظ مسودة التصحيح') : t('Save draft', 'حفظ المسودة')}
                </Btn>
              )}
              {mode === 'check' && staff && (
                <>
                  <Btn kind="line" onClick={showDraft}>
                    {t('Edit', 'تعديل')}
                  </Btn>
                  <Btn onClick={() => act(true)} disabled={!valid || !changed}>
                    {active
                      ? t('Issue correction', 'إصدار التصحيح')
                      : t('Issue certificate', 'إصدار الشهادة')}
                  </Btn>
                </>
              )}
              {mode === 'view' && active && (
                <>
                  <Download source={source} edition={active} mode="issued" />
                  {staff && (
                    <Btn
                      kind="line"
                      onClick={() => {
                        focusCase(p.id);
                        switchSeat('worker', 'profile');
                      }}
                    >
                      {t('View as worker', 'عرض كعامل')}
                    </Btn>
                  )}
                </>
              )}
            </>
          }
        >
          <div className="between">
            <Chip tone={mode === 'view' ? 'green' : 'amber'}>
              {mode === 'view' ? t('Issued', 'صادرة') : t('Draft · staff only', 'مسودة · للتوظيف فقط')}{' '}
              <bdi>v{version.version}</bdi>
            </Chip>
            <span className="small muted">
              {t('Source', 'المصدر')} · <bdi>{p.id}</bdi> · {p.hours} {t('h approved', 'ساعة معتمدة')}
            </span>
          </div>
          {valid && <Paper source={source} edition={version} mode={mode === 'view' ? 'issued' : 'draft'} />}
          {mode === 'edit' && staff && (
            <>
              <Field label={t('Certificate wording', 'صيغة الشهادة')}>
                <select
                  name="certificateWording"
                  value={version.includeRole ? 'role' : 'standard'}
                  onChange={(ev) => edit({ ...version, includeRole: ev.target.value === 'role' })}
                >
                  <option value="standard">{wording(base)}</option>
                  <option value="role">{wording({ ...base, includeRole: true })}</option>
                </select>
              </Field>
              {source.from !== source.through ? (
                <div className="grid2">
                  <Field label={t('From', 'من')}>
                    <input
                      type="date"
                      min={source.from}
                      max={source.through}
                      value={version.first}
                      onChange={(ev) => edit({ ...version, first: ev.target.value })}
                    />
                  </Field>
                  <Field label={t('Through', 'إلى')}>
                    <input
                      type="date"
                      min={source.from}
                      max={source.through}
                      value={version.last}
                      onChange={(ev) => edit({ ...version, last: ev.target.value })}
                    />
                  </Field>
                </div>
              ) : (
                <KeyValue label={t('Worked on', 'يوم العمل')} value={when(source.through, ar)} />
              )}
              {!valid && (
                <Note tone="red">
                  {t('Check the date range against the work record.', 'راجع فترة الشهادة مع سجل العمل.')}
                </Note>
              )}
              {active && !changed && (
                <Note>
                  {t(
                    'Change the wording or available dates before saving a correction.',
                    'غيّر الصيغة أو التواريخ المتاحة قبل حفظ التصحيح.',
                  )}
                </Note>
              )}
            </>
          )}
          {mode === 'check' && staff && (
            <Note>
              {t(
                'Issuing makes this version visible on the worker’s profile. The document is an unsigned, watermarked demo.',
                'سيظهر هذا الإصدار في ملف العامل. المستند تجريبي بعلامة مائية وبدون توقيع.',
              )}
            </Note>
          )}
          {active && (
            <div className="tight">
              <h3>{t('Issue history', 'سجل الإصدار')}</h3>
              {series!.issued.map((x) => (
                <div key={x.version} className="sg-series">
                  <bdi>v{x.version}</bdi>
                  <div>
                    <strong>
                      {x.version === 1
                        ? t('Issued by staff', 'أصدرها فريق التوظيف')
                        : t('Corrected by staff', 'صححها فريق التوظيف')}
                    </strong>
                    <p className="small muted">
                      {dates(source, x)} · {wording(x)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </section>
  );
}

export function CertificatePanel({
  candidateId,
  placementId,
}: {
  candidateId: string;
  placementId?: string;
}) {
  const { data, role, person, t, personalSeat, ar } = useHub();
  const hasHistory = personalSeat && role === 'worker' && !!myHistory(data, person.id, workHistory.id);
  if (!(role === 'staff' || (role === 'worker' && candidateId === person.id))) return null;
  const rows = data.placements.filter(
    (p) =>
      p.candidateId === candidateId &&
      (!placementId || placementId === p.id) &&
      ['confirmed', 'submitted', 'disputed', 'corrected', 'approved'].includes(p.stage),
  );
  return (
    <section className="sg-certificates tight">
      <div className="row">
        <I name="file-check" />
        <h3>{t('Experience certificates', 'شهادات الخبرة')}</h3>
      </div>
      {hasHistory && (
        <div className="between sg-edition">
          <strong>
            {named(workHistory.site, ar)} · <bdi>{workHistory.id}</bdi>
          </strong>
          <PeriodCertificate />
        </div>
      )}
      {!rows.length && !hasHistory && (
        <p className="muted small">
          {t('Certificates will appear here when work is on record.', 'ستظهر الشهادات هنا عند تسجيل العمل.')}
        </p>
      )}
      {rows.map((p) => (
        <CertificateRow key={p.id} p={p} />
      ))}
      {rows.length > 0 && (
        <p className="muted small">
          {t(
            'Proposal · use an approved shift for eligibility, then review and release a staff edition. Work history is a separate on-demand copy.',
            'مقترح · تعتمد الأهلية على وردية معتمدة تليها مراجعة وإصدار من فريق التوظيف. سجل العمل نسخة مستقلة عند الطلب.',
          )}
        </p>
      )}
    </section>
  );
}
