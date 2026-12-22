/** 535 synthetic admin contexts. Local to this look; never a 535-row menu. */

export interface AdminOrg {
  id: string;
  nameEn: string;
  nameAr: string;
  kind: 'Company' | 'Campus' | 'Agency' | 'Store group';
  governorate: string;
}

const KINDS: AdminOrg['kind'][] = ['Company', 'Campus', 'Agency', 'Store group'];
const GOVS = ['Capital', 'Hawalli', 'Farwaniya', 'Ahmadi', 'Jahra', 'Mubarak Al-Kabeer'];
const STEMS_EN = ['Dana', 'Burgan', 'Seef', 'Failaka', 'Salmiya', 'Hawalli', 'Rawda', 'Qurain', 'Shuwaikh', 'Fintas'];
const STEMS_AR = ['دانة', 'برقان', 'السيف', 'فيلكا', 'السالمية', 'حولي', 'الروضة', 'القرين', 'الشويخ', 'الفنطاس'];

export const ADMIN_ORGS: AdminOrg[] = Array.from({ length: 535 }, (_, i) => {
  const n = i + 1;
  const stem = i % STEMS_EN.length;
  const kind = KINDS[i % KINDS.length];
  const gov = GOVS[i % GOVS.length];
  const pad = String(n).padStart(3, '0');
  return {
    id: `ORG-${pad}`,
    nameEn: `${STEMS_EN[stem]} ${kind} ${pad}`,
    nameAr: `${STEMS_AR[stem]} ${kind === 'Company' ? 'شركة' : kind === 'Campus' ? 'حرم' : kind === 'Agency' ? 'وكالة' : 'فروع'} ${pad}`,
    kind,
    governorate: gov,
  };
});

export function searchOrgs(query: string, limit = 8): AdminOrg[] {
  const q = query.trim().toLowerCase();
  if (!q) return ADMIN_ORGS.slice(0, limit);
  const hits: AdminOrg[] = [];
  for (const org of ADMIN_ORGS) {
    if (
      org.id.toLowerCase().includes(q) ||
      org.nameEn.toLowerCase().includes(q) ||
      org.nameAr.includes(query.trim()) ||
      org.governorate.toLowerCase().includes(q) ||
      org.kind.toLowerCase().includes(q)
    ) {
      hits.push(org);
      if (hits.length >= limit) break;
    }
  }
  return hits;
}
