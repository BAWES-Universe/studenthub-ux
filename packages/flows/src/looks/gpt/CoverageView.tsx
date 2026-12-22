import { useState } from 'react';
import ledger from './Coverage.md?raw';
import { useHub } from './hub';
import { Field, Modal, Note } from './ui';
import { useSpace } from './space';
const rows = ledger
  .split('\n')
  .filter((r) => /^\| [A-Z]+-B\d/.test(r))
  .map((r) => {
    const [, id, line, name, , code, url, reason] = r
      .split('|')
      .map((v) => v.trim().replaceAll('**', '').replaceAll('`', ''));
    return { id, line, name, code, url, reason };
  });
export default function CoverageView({ close }: { close: () => void }) {
  const { t } = useHub(),
    { navigate } = useSpace();
  const [q, query] = useState(''),
    [filter, select] = useState('');
  const label: Record<string, string> = {
    W: t('Equivalent', 'مكافئ'),
    I: t('Redesigned', 'تصميم جديد'),
    M: t('Missing or partial', 'ناقص أو جزئي'),
    R: t('Retirement pending', 'بانتظار قرار الإيقاف'),
  };
  const visible = rows.filter(
    (r) =>
      (!filter || filter === r.code) &&
      [r.name, r.url, r.reason, r.id, label[r.code]].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <Modal title={t('Coverage & gaps', 'التغطية والنواقص')} close={close}>
      <Note>
        {t(
          'The English inventory covers five legacy clients. Links on partial entries open the closest available record. No retirement is approved here.',
          'يغطي الجرد الإنجليزي خمسة تطبيقات سابقة. الروابط الجزئية تفتح أقرب سجل. لا اعتماد لإيقاف أي وظيفة هنا.',
        )}
      </Note>
      <Field label={t('Search the inventory', 'البحث في الجرد')}>
        <input
          type="search"
          data-first=""
          value={q}
          onChange={(e) => query(e.target.value)}
          placeholder="C-13 · WEB-B059"
        />
      </Field>
      <div className="row">
        {Object.entries(label).map(([k, name]) => (
          <button
            key={k}
            className="nx-flag"
            aria-pressed={filter === k}
            onClick={() => select(filter === k ? '' : k)}
          >
            {name} · {rows.filter((r) => r.code === k).length}
          </button>
        ))}
      </div>
      <strong aria-live="polite">
        {visible.length} / {rows.length}
      </strong>
      {visible.map((r) => (
        <section className="sg-logrow tight" key={r.id}>
          <small>
            {label[r.code]} ·{' '}
            <bdi>
              {r.id} · L{r.line}
            </bdi>
          </small>
          <strong lang="en" dir="ltr">
            {r.name}
          </strong>
          <span dir="ltr" lang="en">
            {r.reason.replace(/\[Browser check\]\(.*?\)/, 'Browser check')}
          </span>
          {/^[a-z]+\/[a-z]+(\/[A-Z0-9-]+)?$/.test(r.url) && (
            <button className="nx-link" onClick={() => navigate(r.url)}>
              {t('Open view', 'عرض الوجهة')} · <bdi>{r.url}</bdi>
            </button>
          )}
        </section>
      ))}
    </Modal>
  );
}
