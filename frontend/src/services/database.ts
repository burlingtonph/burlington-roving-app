import { Platform } from 'react-native';

// Types
export interface Expense {
  id: string;
  visit_id: string;
  photo_base64: string;
  from_location: string;
  to_location: string;
  vehicle_type: string;
  vehicle_other_specify?: string;
  fare?: number;
  odo_start?: number;
  odo_end?: number;
  odo_start_photo?: string;
  odo_end_photo?: string;
  odo_pending: boolean;
  created_at: string;
}

export interface StoreVisit {
  id: string;
  store_destination: string;
  visit_date: string;
  check_in_time?: string;
  check_out_time?: string;
  check_in_photo?: string;
  check_out_photo?: string;
  expenses: Expense[];
  meal_allowance?: number;
  parking_fee?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Settings {
  id: string;
  full_name: string;
  fuel_rate_per_liter: number;
  km_per_liter: number;
  per_km_rate: number;
  updated_at: string;
}

export interface BackupData {
  store_visits: StoreVisit[];
  settings: Settings;
  backup_date: string;
}

// Platform detection
const isNative = Platform.OS !== 'web';
const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

// SQLite module holder - loaded dynamically on native
let sqliteModule: any = null;
let db: any = null;

// Generate UUID
export const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Initialize database
export const initDatabase = async (): Promise<void> => {
  if (isNative) {
    try {
      // Dynamic import for native only
      sqliteModule = await import('expo-sqlite');
      db = sqliteModule.openDatabaseSync('roving_expenses.db');
      
      // Create tables
      db.execSync(`
        CREATE TABLE IF NOT EXISTS store_visits (
          id TEXT PRIMARY KEY,
          store_destination TEXT NOT NULL,
          visit_date TEXT NOT NULL,
          check_in_time TEXT,
          check_out_time TEXT,
          check_in_photo TEXT,
          check_out_photo TEXT,
          meal_allowance REAL,
          parking_fee REAL,
          is_active INTEGER DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `);

      db.execSync(`
        CREATE TABLE IF NOT EXISTS expenses (
          id TEXT PRIMARY KEY,
          visit_id TEXT NOT NULL,
          photo_base64 TEXT NOT NULL,
          from_location TEXT NOT NULL,
          to_location TEXT NOT NULL,
          vehicle_type TEXT NOT NULL,
          vehicle_other_specify TEXT,
          fare REAL,
          odo_start REAL,
          odo_end REAL,
          odo_start_photo TEXT,
          odo_end_photo TEXT,
          odo_pending INTEGER DEFAULT 0,
          created_at TEXT NOT NULL,
          FOREIGN KEY (visit_id) REFERENCES store_visits(id) ON DELETE CASCADE
        )
      `);

      db.execSync(`
        CREATE TABLE IF NOT EXISTS settings (
          id TEXT PRIMARY KEY DEFAULT 'settings',
          full_name TEXT DEFAULT '',
          fuel_rate_per_liter REAL DEFAULT 80.0,
          km_per_liter REAL DEFAULT 25.0,
          per_km_rate REAL DEFAULT 3.20,
          updated_at TEXT NOT NULL
        )
      `);

      // Initialize default settings if not exists
      const existingSettings = db.getFirstSync('SELECT id FROM settings WHERE id = ?', ['settings']);
      if (!existingSettings) {
        db.runSync(
          'INSERT INTO settings (id, full_name, fuel_rate_per_liter, km_per_liter, per_km_rate, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
          ['settings', '', 80.0, 25.0, 3.20, new Date().toISOString()]
        );
      }

      console.log('SQLite database initialized successfully');
    } catch (error) {
      console.error('Error initializing SQLite database:', error);
      throw error;
    }
  } else {
    console.log('Web platform detected - using backend API');
  }
};

// ============== SETTINGS ==============

export const getSettings = async (): Promise<Settings> => {
  if (isNative && db) {
    try {
      const result = db.getFirstSync('SELECT * FROM settings WHERE id = ?', ['settings']);
      if (!result) {
        const now = new Date().toISOString();
        db.runSync(
          'INSERT INTO settings (id, full_name, fuel_rate_per_liter, km_per_liter, per_km_rate, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
          ['settings', '', 80.0, 25.0, 3.20, now]
        );
        return {
          id: 'settings',
          full_name: '',
          fuel_rate_per_liter: 80.0,
          km_per_liter: 25.0,
          per_km_rate: 3.20,
          updated_at: now,
        };
      }
      return result;
    } catch (error) {
      console.error('Error getting settings from SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/settings`);
    return response.json();
  }
};

export const updateSettings = async (updates: Partial<Settings>): Promise<Settings> => {
  if (isNative && db) {
    try {
      const current = await getSettings();
      const now = new Date().toISOString();
      
      let perKmRate = current.per_km_rate;
      if (updates.fuel_rate_per_liter !== undefined || updates.km_per_liter !== undefined) {
        const fuelRate = updates.fuel_rate_per_liter ?? current.fuel_rate_per_liter;
        const kmPerLiter = updates.km_per_liter ?? current.km_per_liter;
        perKmRate = Math.round((fuelRate / kmPerLiter) * 100) / 100;
      }

      const newSettings = {
        ...current,
        ...updates,
        per_km_rate: updates.fuel_rate_per_liter !== undefined || updates.km_per_liter !== undefined ? perKmRate : (updates.per_km_rate ?? current.per_km_rate),
        updated_at: now,
      };

      db.runSync(
        'UPDATE settings SET full_name = ?, fuel_rate_per_liter = ?, km_per_liter = ?, per_km_rate = ?, updated_at = ? WHERE id = ?',
        [newSettings.full_name, newSettings.fuel_rate_per_liter, newSettings.km_per_liter, newSettings.per_km_rate, now, 'settings']
      );

      return newSettings;
    } catch (error) {
      console.error('Error updating settings in SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    return response.json();
  }
};

// ============== STORE VISITS ==============

export const createStoreVisit = async (visit: Omit<StoreVisit, 'id' | 'expenses' | 'created_at' | 'updated_at'>): Promise<StoreVisit> => {
  if (isNative && db) {
    try {
      const id = generateUUID();
      const now = new Date().toISOString();

      if (visit.meal_allowance && visit.meal_allowance > 0) {
        const visitDate = new Date(visit.visit_date);
        const startOfDay = new Date(visitDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(visitDate);
        endOfDay.setHours(23, 59, 59, 999);

        const existing = db.getFirstSync(
          'SELECT id FROM store_visits WHERE visit_date >= ? AND visit_date <= ? AND meal_allowance > 0',
          [startOfDay.toISOString(), endOfDay.toISOString()]
        );

        if (existing) {
          throw new Error('Meal allowance already added for today');
        }
      }

      db.runSync(
        `INSERT INTO store_visits (id, store_destination, visit_date, check_in_time, check_out_time, check_in_photo, check_out_photo, meal_allowance, parking_fee, is_active, created_at, updated_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          visit.store_destination,
          visit.visit_date,
          visit.check_in_time || null,
          visit.check_out_time || null,
          visit.check_in_photo || null,
          visit.check_out_photo || null,
          visit.meal_allowance || null,
          visit.parking_fee || null,
          visit.is_active !== false ? 1 : 0,
          now,
          now,
        ]
      );

      return {
        id,
        ...visit,
        expenses: [],
        is_active: visit.is_active !== false,
        created_at: now,
        updated_at: now,
      };
    } catch (error) {
      console.error('Error creating store visit in SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/store-visits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(visit),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create store visit');
    }
    return response.json();
  }
};

export const getStoreVisits = async (options?: {
  startDate?: string;
  endDate?: string;
  activeOnly?: boolean;
}): Promise<StoreVisit[]> => {
  if (isNative && db) {
    try {
      let query = 'SELECT * FROM store_visits WHERE 1=1';
      const params: any[] = [];

      if (options?.startDate && options?.endDate) {
        query += ' AND visit_date >= ? AND visit_date <= ?';
        params.push(options.startDate, options.endDate);
      }

      if (options?.activeOnly) {
        query += ' AND is_active = 1';
      }

      query += ' ORDER BY visit_date DESC';

      const visits = db.getAllSync(query, params);

      const result: StoreVisit[] = [];
      for (const visit of visits) {
        const expenses = db.getAllSync('SELECT * FROM expenses WHERE visit_id = ? ORDER BY created_at ASC', [visit.id]);
        result.push({
          ...visit,
          is_active: visit.is_active === 1,
          expenses: expenses.map((exp: any) => ({
            ...exp,
            odo_pending: exp.odo_pending === 1,
          })),
        });
      }

      return result;
    } catch (error) {
      console.error('Error getting store visits from SQLite:', error);
      throw error;
    }
  } else {
    let url = `${BACKEND_URL}/api/store-visits`;
    const params = new URLSearchParams();
    if (options?.startDate) params.append('start_date', options.startDate);
    if (options?.endDate) params.append('end_date', options.endDate);
    if (params.toString()) url += `?${params.toString()}`;
    
    const response = await fetch(url);
    return response.json();
  }
};

export const getStoreVisit = async (id: string): Promise<StoreVisit | null> => {
  if (isNative && db) {
    try {
      const visit = db.getFirstSync('SELECT * FROM store_visits WHERE id = ?', [id]);
      if (!visit) return null;

      const expenses = db.getAllSync('SELECT * FROM expenses WHERE visit_id = ? ORDER BY created_at ASC', [id]);

      return {
        ...visit,
        is_active: visit.is_active === 1,
        expenses: expenses.map((exp: any) => ({
          ...exp,
          odo_pending: exp.odo_pending === 1,
        })),
      };
    } catch (error) {
      console.error('Error getting store visit from SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/store-visits/${id}`);
    if (!response.ok) return null;
    return response.json();
  }
};

export const updateStoreVisit = async (id: string, updates: Partial<StoreVisit>): Promise<StoreVisit | null> => {
  if (isNative && db) {
    try {
      const existing = await getStoreVisit(id);
      if (!existing) return null;

      const now = new Date().toISOString();

      db.runSync(
        `UPDATE store_visits SET 
          store_destination = ?,
          check_in_time = ?,
          check_out_time = ?,
          check_in_photo = ?,
          check_out_photo = ?,
          meal_allowance = ?,
          parking_fee = ?,
          is_active = ?,
          updated_at = ?
         WHERE id = ?`,
        [
          updates.store_destination ?? existing.store_destination,
          updates.check_in_time ?? existing.check_in_time ?? null,
          updates.check_out_time ?? existing.check_out_time ?? null,
          updates.check_in_photo ?? existing.check_in_photo ?? null,
          updates.check_out_photo ?? existing.check_out_photo ?? null,
          updates.meal_allowance ?? existing.meal_allowance ?? null,
          updates.parking_fee ?? existing.parking_fee ?? null,
          updates.is_active !== undefined ? (updates.is_active ? 1 : 0) : (existing.is_active ? 1 : 0),
          now,
          id,
        ]
      );

      return getStoreVisit(id);
    } catch (error) {
      console.error('Error updating store visit in SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/store-visits/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to update store visit');
    }
    return response.json();
  }
};

export const deleteStoreVisit = async (id: string): Promise<boolean> => {
  if (isNative && db) {
    try {
      db.runSync('DELETE FROM expenses WHERE visit_id = ?', [id]);
      const result = db.runSync('DELETE FROM store_visits WHERE id = ?', [id]);
      return result.changes > 0;
    } catch (error) {
      console.error('Error deleting store visit from SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/store-visits/${id}`, {
      method: 'DELETE',
    });
    return response.ok;
  }
};

// ============== EXPENSES ==============

export const addExpense = async (visitId: string, expense: Omit<Expense, 'id' | 'visit_id' | 'created_at'>): Promise<StoreVisit | null> => {
  if (isNative && db) {
    try {
      const visit = await getStoreVisit(visitId);
      if (!visit) throw new Error('Store visit not found');

      const hasPendingOdo = visit.expenses.some(exp => exp.odo_pending);
      if (hasPendingOdo && expense.vehicle_type === 'Personal Vehicle') {
        throw new Error('Complete pending ODO End before adding new Personal Vehicle expense');
      }

      const id = generateUUID();
      const now = new Date().toISOString();

      db.runSync(
        `INSERT INTO expenses (id, visit_id, photo_base64, from_location, to_location, vehicle_type, vehicle_other_specify, fare, odo_start, odo_end, odo_start_photo, odo_end_photo, odo_pending, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          visitId,
          expense.photo_base64,
          expense.from_location,
          expense.to_location,
          expense.vehicle_type,
          expense.vehicle_other_specify || null,
          expense.fare || null,
          expense.odo_start || null,
          expense.odo_end || null,
          expense.odo_start_photo || null,
          expense.odo_end_photo || null,
          expense.odo_pending ? 1 : 0,
          now,
        ]
      );

      db.runSync('UPDATE store_visits SET updated_at = ? WHERE id = ?', [now, visitId]);

      return getStoreVisit(visitId);
    } catch (error) {
      console.error('Error adding expense in SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expense),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to add expense');
    }
    return response.json();
  }
};

export const updateExpense = async (visitId: string, expenseId: string, updates: Partial<Expense>): Promise<StoreVisit | null> => {
  if (isNative && db) {
    try {
      const expense = db.getFirstSync('SELECT * FROM expenses WHERE id = ? AND visit_id = ?', [expenseId, visitId]);
      if (!expense) throw new Error('Expense not found');

      const now = new Date().toISOString();

      let fare = updates.fare ?? expense.fare;
      let odoPending = updates.odo_pending !== undefined ? updates.odo_pending : expense.odo_pending === 1;

      if (updates.odo_end !== undefined && expense.odo_start) {
        const settings = await getSettings();
        const kmTraveled = updates.odo_end - expense.odo_start;
        fare = Math.round(kmTraveled * settings.per_km_rate * 100) / 100;
        odoPending = false;
      }

      db.runSync(
        `UPDATE expenses SET 
          odo_end = ?,
          odo_end_photo = ?,
          fare = ?,
          odo_pending = ?
         WHERE id = ?`,
        [
          updates.odo_end ?? expense.odo_end ?? null,
          updates.odo_end_photo ?? expense.odo_end_photo ?? null,
          fare,
          odoPending ? 1 : 0,
          expenseId,
        ]
      );

      db.runSync('UPDATE store_visits SET updated_at = ? WHERE id = ?', [now, visitId]);

      return getStoreVisit(visitId);
    } catch (error) {
      console.error('Error updating expense in SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}/expenses/${expenseId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to update expense');
    }
    return response.json();
  }
};

export const deleteExpense = async (visitId: string, expenseId: string): Promise<boolean> => {
  if (isNative && db) {
    try {
      const result = db.runSync('DELETE FROM expenses WHERE id = ? AND visit_id = ?', [expenseId, visitId]);
      if (result.changes > 0) {
        const now = new Date().toISOString();
        db.runSync('UPDATE store_visits SET updated_at = ? WHERE id = ?', [now, visitId]);
      }
      return result.changes > 0;
    } catch (error) {
      console.error('Error deleting expense from SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}/expenses/${expenseId}`, {
      method: 'DELETE',
    });
    return response.ok;
  }
};

// ============== STATISTICS ==============

export const getStatistics = async (options?: {
  startDate?: string;
  endDate?: string;
}): Promise<{ total_expenses: number; total_visits: number }> => {
  if (isNative && db) {
    try {
      const visits = await getStoreVisits(options);
      
      let totalExpenses = 0;
      visits.forEach(visit => {
        if (visit.meal_allowance) totalExpenses += visit.meal_allowance;
        if (visit.parking_fee) totalExpenses += visit.parking_fee;
        visit.expenses.forEach(expense => {
          if (expense.fare) totalExpenses += expense.fare;
        });
      });

      return {
        total_expenses: Math.round(totalExpenses * 100) / 100,
        total_visits: visits.length,
      };
    } catch (error) {
      console.error('Error getting statistics from SQLite:', error);
      throw error;
    }
  } else {
    let url = `${BACKEND_URL}/api/statistics`;
    const params = new URLSearchParams();
    if (options?.startDate) params.append('start_date', options.startDate);
    if (options?.endDate) params.append('end_date', options.endDate);
    if (params.toString()) url += `?${params.toString()}`;
    
    const response = await fetch(url);
    return response.json();
  }
};

// ============== BACKUP & RESTORE ==============

export const createBackup = async (): Promise<BackupData> => {
  if (isNative && db) {
    try {
      const visits = await getStoreVisits();
      const settings = await getSettings();

      return {
        store_visits: visits,
        settings,
        backup_date: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error creating backup from SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/backup`);
    return response.json();
  }
};

export const restoreBackup = async (backup: BackupData): Promise<{ message: string }> => {
  if (isNative && db) {
    try {
      db.runSync('DELETE FROM expenses');
      db.runSync('DELETE FROM store_visits');
      db.runSync('DELETE FROM settings');

      let restoredVisits = 0;

      if (backup.store_visits && backup.store_visits.length > 0) {
        for (const visit of backup.store_visits) {
          db.runSync(
            `INSERT INTO store_visits (id, store_destination, visit_date, check_in_time, check_out_time, check_in_photo, check_out_photo, meal_allowance, parking_fee, is_active, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              visit.id,
              visit.store_destination,
              visit.visit_date,
              visit.check_in_time || null,
              visit.check_out_time || null,
              visit.check_in_photo || null,
              visit.check_out_photo || null,
              visit.meal_allowance || null,
              visit.parking_fee || null,
              visit.is_active ? 1 : 0,
              visit.created_at,
              visit.updated_at,
            ]
          );

          if (visit.expenses && visit.expenses.length > 0) {
            for (const expense of visit.expenses) {
              db.runSync(
                `INSERT INTO expenses (id, visit_id, photo_base64, from_location, to_location, vehicle_type, vehicle_other_specify, fare, odo_start, odo_end, odo_start_photo, odo_end_photo, odo_pending, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                  expense.id,
                  visit.id,
                  expense.photo_base64,
                  expense.from_location,
                  expense.to_location,
                  expense.vehicle_type,
                  expense.vehicle_other_specify || null,
                  expense.fare || null,
                  expense.odo_start || null,
                  expense.odo_end || null,
                  expense.odo_start_photo || null,
                  expense.odo_end_photo || null,
                  expense.odo_pending ? 1 : 0,
                  expense.created_at,
                ]
              );
            }
          }

          restoredVisits++;
        }
      }

      if (backup.settings) {
        db.runSync(
          `INSERT INTO settings (id, full_name, fuel_rate_per_liter, km_per_liter, per_km_rate, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            'settings',
            backup.settings.full_name || '',
            backup.settings.fuel_rate_per_liter || 80.0,
            backup.settings.km_per_liter || 25.0,
            backup.settings.per_km_rate || 3.20,
            backup.settings.updated_at || new Date().toISOString(),
          ]
        );
      }

      console.log(`Backup restored successfully: ${restoredVisits} store visits`);
      return { message: `Backup restored successfully. ${restoredVisits} store visits restored.` };
    } catch (error) {
      console.error('Error restoring backup to SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(backup),
    });
    return response.json();
  }
};

export const clearAllData = async (options?: {
  startDate?: string;
  endDate?: string;
}): Promise<{ message: string }> => {
  if (isNative && db) {
    try {
      let deletedCount = 0;

      if (options?.startDate && options?.endDate) {
        const visits = db.getAllSync(
          'SELECT id FROM store_visits WHERE visit_date >= ? AND visit_date <= ?',
          [options.startDate, options.endDate]
        );

        for (const visit of visits) {
          db.runSync('DELETE FROM expenses WHERE visit_id = ?', [(visit as any).id]);
          db.runSync('DELETE FROM store_visits WHERE id = ?', [(visit as any).id]);
          deletedCount++;
        }
      } else {
        const result = db.runSync('DELETE FROM store_visits');
        db.runSync('DELETE FROM expenses');
        deletedCount = result.changes;
      }

      return { message: `Deleted ${deletedCount} store visits` };
    } catch (error) {
      console.error('Error clearing data from SQLite:', error);
      throw error;
    }
  } else {
    const response = await fetch(`${BACKEND_URL}/api/clear-data`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options ? { start_date: options.startDate, end_date: options.endDate } : {}),
    });
    return response.json();
  }
};
