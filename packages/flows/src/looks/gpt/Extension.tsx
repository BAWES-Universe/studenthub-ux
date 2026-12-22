import { lazy, Suspense } from 'react';
import { useHub } from './hub';
const Certificates = lazy(() => import('./NextCertificates').then((x) => ({ default: x.NextCertificates })));
const Biz = lazy(() => import('./Business').then((x) => ({ default: x.Business })));
const Resolve = lazy(() => import('./Resolution').then((x) => ({ default: x.Resolution })));
export function Extension() {
  const { screen, t } = useHub();
  return (
    <Suspense fallback={<p role="status">{t('Opening records…', 'جارٍ فتح السجلات…')}</p>}>
      {['history', 'letters'].includes(screen) ? (
        <Certificates />
      ) : ['exceptions', 'reports', 'transfers'].includes(screen) ? (
        <Resolve />
      ) : (
        <Biz />
      )}
    </Suspense>
  );
}
