import { companyById, storeById, type Candidate } from '../../data/mockData';
import type { State } from './hub';

export function applicationRecord(data: State, base: Candidate, requestId: string) {
  const profile = data.applications.find(
    (v) => v.candidateId === base.id && v.requestId === requestId,
  )?.profile;
  const snapshot = profile
    ? {
        ...base,
        homeArea: profile.area,
        homeAreaAr: profile.area,
        university: profile.education,
        skills: profile.skill
          .split(/[,،]/)
          .map((x) => x.trim())
          .filter(Boolean),
        experience: profile.experience
          .split(/[,،]/)
          .map((x) => x.trim())
          .filter(Boolean),
        availability: profile.availability,
      }
    : base;
  return snapshot;
}
export type FileKind = 'civil' | 'photo';
export type ReviewAction = 'request' | 'upload' | 'expire' | 'verify' | 'return';
export type ReviewStep = { kind: FileKind; action: ReviewAction; version: number; expiry?: string };
export type DocumentBook = Record<string, ReviewStep[]>;
export function withDocumentStatus(data: State, person: Candidate): Candidate {
  const latest = data.documents?.[person.id]?.find(
    (item) => item.kind === 'civil' && item.action !== 'request',
  );
  if (!latest)
    return data.journey && person.id === 'C-1020' && !data.journey.samples
      ? { ...person, idCardStatus: 'Not uploaded' }
      : person;
  const idCardStatus: Candidate['idCardStatus'] =
    latest.action === 'verify'
      ? 'Verified'
      : latest.action === 'expire'
        ? 'Expired'
        : latest.action === 'upload'
          ? 'Pending review'
          : 'Not uploaded';
  return { ...person, idCardStatus };
}

// Extend the staff search index only with released experience certificates.
export function withStaffCertificates(data: State, person: Candidate): Candidate {
  if (!data.certificates && !data.letters) return person;
  const labels = new Set(person.certificates);
  for (const item of data.letters || []) {
    if (item.owner !== person.id || !item.issued.length) continue;
    const store = storeById(item.issued[0].site);
    const issuer = store && companyById(store.companyId);
    if (issuer) labels.add('Worked at ' + issuer.nameEn + ' · عمل لدى ' + issuer.nameAr);
  }
  for (const p of data.placements) {
    if (p.candidateId !== person.id) continue;
    const row = data.certificates?.[p.id];
    if (!row?.issued.length || row.owner !== person.id) continue;
    const request = data.requests.find((r) => r.id === p.requestId);
    const issuer = request && companyById(request.companyId);
    if (issuer) labels.add('Worked at ' + issuer.nameEn + ' · عمل لدى ' + issuer.nameAr);
  }
  return labels.size === person.certificates.length ? person : { ...person, certificates: [...labels] };
}
