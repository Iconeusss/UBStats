import { useEffect, useState } from 'react';
import type { Career } from './scouting';

export const noteFields = {
  style: '技术特点',
  strengths: '优势',
  questions: '待观察项',
  verdict: '综合评价',
};
export type NoteField = keyof typeof noteFields;
export type Entry = Partial<Record<NoteField, string>> & { watched?: boolean; edited?: string };
export const hasNotes = (entry: Entry) => Object.keys(noteFields).some(k => entry[k as NoteField]?.trim());
const prefix = 'ubstats.scouting.v1/';

function readEntries() {
  const entries = new Map<string, Entry>();
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const record = JSON.parse(localStorage.getItem(key) || '{}');
    if (record && typeof record === 'object') entries.set(key.slice(prefix.length), record);
  }
  return entries;
}

export function useScoutBook() {
  const [entries, setEntries] = useState(() => {
    try { return readEntries(); } catch { return new Map<string, Entry>(); }
  });
  const [unsaved, setUnsaved] = useState<Set<string>>(new Set());
  useEffect(() => {
    function receive(e: StorageEvent) {
      if (!e.key?.startsWith(prefix)) return;
      const id = e.key.slice(prefix.length);
      if (unsaved.has(id)) return;
      setEntries(prev => new Map(prev).set(id, JSON.parse(e.newValue || '{}')));
    }
    window.addEventListener('storage', receive);
    return () => window.removeEventListener('storage', receive);
  }, [unsaved]);

  function update(career: Career, changes: Entry) {
    const { id } = career;
    const value = { ...entries.get(id), ...changes };
    const failures = new Set(unsaved);
    try {
      if (value.watched || hasNotes(value)) localStorage.setItem(prefix + id, JSON.stringify(value));
      else localStorage.removeItem(prefix + id);
      failures.delete(id);
    } catch {
      failures.add(id);
    }
    setUnsaved(failures);
    setEntries(prev => new Map(prev).set(id, value));
  }
  return { entries, update, unsaved };
}

export type Book = ReturnType<typeof useScoutBook>;
