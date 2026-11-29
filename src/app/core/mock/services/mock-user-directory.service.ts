import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import rawData from '../data/user-directory.json';

export interface UserDirectoryEntry {
  userId: string;
  name: string;
  role: string;
  email: string;
  // BMPCC-22666: shown as "Out of office until ..." in the reassign picker.
  outOfOfficeUntil?: string;
}

// "today+Nd" keeps an out-of-office date in the future whenever the app is
// opened (the fixed 2026-11-28 had gone stale by 29-11). Same idea as the
// "today-Nd" seeds in mock-state.service.ts resolveRelativeDate().
function resolveFutureDate(value: string | undefined): string | undefined {
  const m = value ? /^today\+(\d+)d$/.exec(value) : null;
  if (!m) return value;
  const d = new Date();
  d.setDate(d.getDate() + Number(m[1]));
  return d.toISOString().split('T')[0];
}

const USERS = (rawData as UserDirectoryEntry[]).map(u =>
  u.outOfOfficeUntil ? { ...u, outOfOfficeUntil: resolveFutureDate(u.outOfOfficeUntil) } : u
);

@Injectable({ providedIn: 'root' })
export class MockUserDirectoryService {
  search(query: string): Observable<UserDirectoryEntry[]> {
    const q = query.trim().toLowerCase();
    if (!q) return of([]);
    const results = USERS.filter(
      u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    ).slice(0, 5);
    return of(results).pipe(delay(150));
  }

  getAll(): Observable<UserDirectoryEntry[]> {
    return of(USERS);
  }

  getClaimHandlers(): Observable<UserDirectoryEntry[]> {
    return of(USERS.filter(u => u.role === 'Claims Handler'));
  }
}
