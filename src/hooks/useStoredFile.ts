import { useEffect, useState } from 'react';
import type { MedicalRecord } from '../types/clinic';
import { getFile } from '../utils/fileStore';

type StoredFile =
  { status: 'loading' | 'none' | 'missing'; url: null } | { status: 'ready'; url: string };

/**
 * Loads an uploaded record's file and exposes a temporary preview URL for it. Doctors pass their own
 * `load`, which checks the permission first.
 */
export function useStoredFile(
  record: Pick<MedicalRecord, 'id' | 'uploaded'> | undefined,
  load: (id: string) => Promise<File | null> = getFile,
): StoredFile {
  const id = record?.uploaded ? record.id : null;
  const [state, setState] = useState<StoredFile>({ status: id ? 'loading' : 'none', url: null });

  useEffect(() => {
    if (!id) {
      setState({ status: 'none', url: null });
      return;
    }
    let active = true;
    let url: string | null = null;
    setState({ status: 'loading', url: null });
    void load(id).then((file) => {
      if (!active) return;
      if (!file) {
        setState({ status: 'missing', url: null });
        return;
      }
      url = URL.createObjectURL(file);
      setState({ status: 'ready', url });
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, load]);

  return state;
}
