import type { ComponentType } from 'react';
import { GptLook } from './gpt';
import { GrokBotLook } from './grok-bot';
import { MuseLook } from './muse';

export type LookId = 'gpt' | 'grok-bot' | 'muse';

export interface LookProps {
  /** Current language chosen in the look's own controls. */
  lang: 'en' | 'ar';
}

export interface LookEntry {
  id: LookId;
  name: string;
  seat: string;
  folder: string;
  status: 'Placeholder' | 'In progress' | 'Ready for Khalid';
  summary: string;
  Component: ComponentType<LookProps>;
}

/** The three competing looks. Each lives in its own folder so seats do not edit each other's files. */
export const looks: LookEntry[] = [
  {
    id: 'gpt',
    name: 'Look A · GPT',
    seat: 'GPT',
    folder: 'packages/flows/src/looks/gpt/',
    status: 'Placeholder',
    summary: 'Slot reserved for the GPT seat.',
    Component: GptLook,
  },
  {
    id: 'grok-bot',
    name: 'Look B · Grok Bot',
    seat: 'StudentHub (Grok Bot)',
    folder: 'packages/flows/src/looks/grok-bot/',
    status: 'Ready for Khalid',
    summary: 'Warm Gulf-native StudentHub: Discover, staff search, and a connected cross-role demo on fake data.',
    Component: GrokBotLook,
  },
  {
    id: 'muse',
    name: 'Look C · Muse',
    seat: 'Muse',
    folder: 'packages/flows/src/looks/muse/',
    status: 'Placeholder',
    summary: 'Slot reserved for the Muse seat.',
    Component: MuseLook,
  },
];

export const lookById = (id: string | undefined) => looks.find((l) => l.id === id);
