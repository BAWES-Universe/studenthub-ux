import { LookPlaceholder } from '../../shared/LookPlaceholder';
import type { LookProps } from '../registry';

// Slot for the GPT look. Only the GPT seat edits files in this folder.
// Replace this placeholder with the look's two taste-lock screens:
//   1. Candidate Discover (EN + Arabic RTL, 390px phone and desktop)
//   2. Staff Candidate Search & Assignment (desktop + 420–600px CoWebsite panel)
// Read all people, companies, requests, invitations and pay terms from '../../data/mockData'.
export function GptLook({ lang }: LookProps) {
  return <LookPlaceholder lookId="gpt" lang={lang} />;
}
