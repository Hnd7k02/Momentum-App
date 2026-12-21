import { DB_NAME } from '../db';

// Device-specific permission, separate from the diary and its portable backups.
const key = DB_NAME + ':auto-food-search';
export function autoSearchEnabled(): boolean {
  try {
    return localStorage.getItem(key) === 'yes';
  } catch {
    return false;
  }
}
export function saveAutoSearch(enabled: boolean) {
  try {
    if (enabled) localStorage.setItem(key, 'yes');
    else localStorage.removeItem(key);
  } catch {
    // Storage may be disabled. The switch still works for this open search.
  }
}
