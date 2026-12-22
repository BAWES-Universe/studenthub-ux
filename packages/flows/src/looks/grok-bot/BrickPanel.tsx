import { t } from './i18n';
import { LOOP_CASE_ID } from './seed';
import { useStore } from './store';
import { Banner, Touch } from './ui';

export function BrickPanel() {
  const { state, patch, correctHours } = useStore();
  const { lang } = state;
  const hours = state.hours.find((h) => h.id === LOOP_CASE_ID);
  if (!state.brickOpen) return null;
  const discrepancy =
    hours && hours.hours !== 5
      ? lang === 'ar'
        ? `الجدول ${hours.id} فيه ${hours.hours.toFixed(3)} ساعة والسجل التجريبي يقول 5.000.`
        : `${hours.id} shows ${hours.hours.toFixed(3)} hours; the made-up roster says 5.000.`
      : lang === 'ar'
        ? 'لا يوجد فرق مفتوح على حالة العرض.'
        : 'No open discrepancy on the demo case.';

  return (
    <aside className="gb-brick gb-card gb-stack">
      <div className="gb-row" style={{ justifyContent: 'space-between' }}>
        <strong>{t(lang, 'brick')}</strong>
        <button type="button" className="gb-btn" onClick={() => patch({ brickOpen: false })}>
          {t(lang, 'close')}
        </button>
      </div>
      <Touch lang={lang} kind="Reply Card / Brick Artifact" />
      <p className="gb-muted">{t(lang, 'brickHelp')}</p>
      <Banner tone="warn">{discrepancy}</Banner>
      <button type="button" className="gb-btn" onClick={() => patch({ demoNote: discrepancy })}>
        {t(lang, 'brickExplain')}
      </button>
      <button
        type="button"
        className="gb-btn primary"
        onClick={() => {
          patch({
            demoNote:
              lang === 'ar'
                ? 'جهّز Brick تصحيحاً إلى 5.000 ساعة لمراجعة بشرية. لم يُعتمد بعد.'
                : 'Brick prepared a correction to 5.000 hours for human review. Not applied yet.',
          });
        }}
      >
        {t(lang, 'brickPrepare')}
      </button>
      {state.role === 'staff' && hours?.status === 'Rejected' && (
        <button type="button" className="gb-btn terra" onClick={() => correctHours(LOOP_CASE_ID, 5, 'Human applied the Brick-prepared correction.')}>
          {t(lang, 'correctOnce')}
        </button>
      )}
      <Touch lang={lang} kind="Agent-only" />
    </aside>
  );
}
