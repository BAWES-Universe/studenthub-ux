import { useHub } from './hub';
import { Note } from './ui';
export function Extension() {
  const { t } = useHub();
  return (
    <div className="nx-focus stack">
      <Note>
        {t(
          'This destination is in the next linked review. Use the separate first-run or baseline preview meanwhile.',
          'هذه الوجهة في المراجعة التالية. المعاينة السابقة متاحة بشكل منفصل.',
        )}
      </Note>
      <a className="nx-link" href="#/gpt/start">
        {t('First-run preview', 'معاينة البدء')}
      </a>
      <a className="nx-link" href="#/gpt/home">
        {t('Compare previous design', 'مقارنة التصميم السابق')}
      </a>
    </div>
  );
}
