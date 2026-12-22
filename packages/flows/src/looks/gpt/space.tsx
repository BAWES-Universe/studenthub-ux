import { createContext, useContext, useState } from 'react';
import type { Role, State } from './hub';
import type { Availability } from '../../data/mockData';

export type Profile = {
  name: string;
  area: string;
  education: string;
  skill: string;
  experience: string;
  availability: Availability[];
};
export type Journey = {
  created?: boolean;
  profile?: Profile;
  roles?: Role[];
  nameAtSignup?: string;
  assistant?: { kind: 'brick' | 'external'; scope: string };
  resume?: boolean;
  record?: boolean;
  files?: string[];
  support?: {
    topic: string;
    message: string;
    by: Role;
    response?: string;
    closed?: boolean;
    handoff?: boolean;
  }[];
  samples?: boolean;
  clock?: { id: string; start: string; end?: string };
};
export type Space = {
  profile?: Profile;
  training: boolean;
  signed: boolean;
  path: string;
  roles: Role[];
  navigate: (path: string, replace?: boolean) => void;
  enable: (path: string) => void;
  help: () => void;
  create: (target: string) => void;
  auth: (target: string) => void;
  signout: () => void;
  intent: string;
  request: (path: string) => void;
  setIntent: (path: string) => void;
};
export const SpaceContext = createContext<Space | null>(null);
export function useSpace() {
  const s = useContext(SpaceContext);
  if (!s) throw Error('Workspace unavailable');
  return s;
}
export const ns = 'sh-next:';
export function read(key: string) {
  try {
    return sessionStorage.getItem(ns + key) || '';
  } catch {
    return '';
  }
}
export function keep(key: string, value: string) {
  try {
    if (value) sessionStorage.setItem(ns + key, value);
    else sessionStorage.removeItem(ns + key);
    return true;
  } catch {
    return false;
  }
}
export function useScratch<T>(data: State, id: string, fresh: T) {
  const key = 'draft:' + data.epoch + ':' + id;
  const [v, set] = useState<T>(() => {
    try {
      return data.journey ? (JSON.parse(read(key)) ?? fresh) : fresh;
    } catch {
      return fresh;
    }
  });
  return [
    v,
    (next: T) => {
      set(next);
      if (data.journey) keep(key, JSON.stringify(next));
    },
    () => keep(key, ''),
  ] as const;
}
