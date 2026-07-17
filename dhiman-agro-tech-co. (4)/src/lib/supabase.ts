import { createClient } from '@supabase/supabase-js';
import { TRANSLATION_FILES } from '../data/translations/index';

const getEnvValue = (key: string) => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    const val = process.env[key];
    if (val && (val.includes('xazxvuuynqqovcyvvhln') || val.includes('placeholder') || val.includes('sb_publishable_Ypo3SyQtv4AOmDdV8NGhhA_n50Lkjid'))) {
      return null;
    }
    return val;
  }
  const metaEnv = (import.meta as any).env || {};
  const val = metaEnv[key];
  if (val && (val.includes('xazxvuuynqqovcyvvhln') || val.includes('placeholder') || val.includes('sb_publishable_Ypo3SyQtv4AOmDdV8NGhhA_n50Lkjid'))) {
    return null;
  }
  return val;
};

const supabaseUrl = getEnvValue('VITE_SUPABASE_URL') || getEnvValue('SUPABASE_URL') || 'https://wqjotbuzybnpfebboehy.supabase.co';
const supabaseAnonKey = getEnvValue('VITE_SUPABASE_ANON_KEY') || getEnvValue('SUPABASE_ANON_KEY') || 'sb_publishable_I8cspVwYqNLPJEAKfLPvlQ_hUOvARPR';

export const realSupabase = createClient(supabaseUrl, supabaseAnonKey);

const getServerCache = () => {
  if (typeof globalThis !== 'undefined' && (globalThis as any).getSupabaseLocalCache) {
    return (globalThis as any).getSupabaseLocalCache();
  }
  return null;
};

const saveServerCacheValue = (key: string, value: any) => {
  if (typeof globalThis !== 'undefined' && (globalThis as any).saveSupabaseLocalCacheValue) {
    (globalThis as any).saveSupabaseLocalCacheValue(key, value);
  }
};

class CustomQueryBuilder {
  private tableName: string;
  private selects: string = '*';
  private inFilters: { column: string; values: any[] }[] = [];
  private eqFilters: { column: string; value: any }[] = [];

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(columns: string = '*') {
    this.selects = columns;
    return this;
  }

  in(column: string, values: any[]) {
    this.inFilters.push({ column, values });
    return this;
  }

  eq(column: string, value: any) {
    this.eqFilters.push({ column, value });
    return this;
  }

  then(onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) {
    return this.executeQuery()
      .then(onfulfilled)
      .catch(onrejected);
  }

  async executeQuery() {
    try {
      // If we are server-side, read directly from server cache to avoid loopback network requests!
      if (typeof window === 'undefined') {
        const cache = getServerCache();
        if (this.tableName === 'cms_data') {
          let rows = cache ? Object.entries(cache).map(([key, value]) => ({
            key,
            value,
            updated_at: new Date().toISOString()
          })) : [];

          if (this.inFilters.length > 0) {
            const { column, values } = this.inFilters[0];
            rows = rows.filter((row: any) => values.includes(row[column]));
          } else if (this.eqFilters.length > 0) {
            const { column, value } = this.eqFilters[0];
            rows = rows.filter((row: any) => String(row[column]) === String(value));
          }
          return { data: rows, error: null };
        }

        if (this.tableName === 'translations' || this.tableName === 'translation') {
          const customTranslations = cache?.settings?.customTranslations || {};
          const rows: any[] = [];
          for (const [langCode, dictionary] of Object.entries(TRANSLATION_FILES)) {
            if (dictionary && typeof dictionary === 'object') {
              for (const [key, value] of Object.entries(dictionary)) {
                rows.push({
                  language_code: langCode,
                  key,
                  value,
                  updated_at: new Date().toISOString()
                });
              }
            }
          }
          for (const [langCode, dictionary] of Object.entries(customTranslations)) {
            if (dictionary && typeof dictionary === 'object') {
              for (const [key, value] of Object.entries(dictionary)) {
                const existing = rows.find(r => r.language_code === langCode && r.key === key);
                if (existing) {
                  existing.value = String(value);
                } else {
                  rows.push({
                    language_code: langCode,
                    key,
                    value: String(value),
                    updated_at: new Date().toISOString()
                  });
                }
              }
            }
          }
          return { data: rows, error: null };
        }
      }

      // Client-side: query our Express local API proxy!
      let url = `/api/supabase-proxy/${this.tableName}`;
      if (this.inFilters.length > 0) {
        const first = this.inFilters[0];
        url += `?in_col=${encodeURIComponent(first.column)}&in_vals=${encodeURIComponent(JSON.stringify(first.values))}`;
      } else if (this.eqFilters.length > 0) {
        const first = this.eqFilters[0];
        url += `?eq_col=${encodeURIComponent(first.column)}&eq_val=${encodeURIComponent(String(first.value))}`;
      }

      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Proxy request failed: ${res.statusText}`);
      }
      const data = await res.json();
      return { data, error: null };
    } catch (err: any) {
      console.warn(`[Supabase Proxy] Query failed for ${this.tableName}:`, err.message);
      return { data: [], error: err };
    }
  }

  async upsert(payload: any) {
    try {
      if (typeof window === 'undefined') {
        if (this.tableName === 'cms_data' && payload && typeof payload === 'object') {
          const { key, value } = payload as any;
          if (key) {
            saveServerCacheValue(key, value);
          }
        }
        // Write to the actual Supabase PostgreSQL backend database
        const { data, error } = await realSupabase.from(this.tableName).upsert(payload);
        return { data, error };
      }

      // Client-side: upsert to local Express proxy!
      const res = await fetch(`/api/supabase-proxy/${this.tableName}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upsert', payload })
      });
      if (!res.ok) {
        throw new Error(`Proxy upsert failed: ${res.statusText}`);
      }
      const data = await res.json();

      // Trigger custom local event so client updates in real-time
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('supabase_proxy_change', {
          detail: { tableName: this.tableName, payload: { new: payload } }
        });
        window.dispatchEvent(event);
      }

      return { data, error: null };
    } catch (err: any) {
      console.warn(`[Supabase Proxy] Upsert failed for ${this.tableName}:`, err.message);
      return { data: null, error: err };
    }
  }

  async insert(payload: any) {
    return this.upsert(payload);
  }
}

class CustomAuth {
  private targetAuth: any;
  private listeners: Set<(event: string, session: any) => void> = new Set();
  private currentSession: any = null;

  constructor(targetAuth: any) {
    this.targetAuth = targetAuth;
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('supabase_custom_session');
      if (saved) {
        try {
          this.currentSession = JSON.parse(saved);
        } catch (e) {}
      }
    }
  }

  private async fetchUsersList() {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/site-data');
        if (res.ok) {
          const siteData = await res.json();
          if (siteData.usersList) {
            return siteData.usersList;
          }
        }
      } catch (e) {
        console.warn("Failed to fetch site data for auth fallback", e);
      }
    } else {
      const cache = getServerCache();
      if (cache && cache.usersList) {
        return cache.usersList;
      }
    }
    return [];
  }

  async getSession() {
    if (this.currentSession && this.currentSession.user) {
      const users = await this.fetchUsersList();
      const matchedUser = users.find((u: any) => u.email?.toLowerCase() === this.currentSession.user?.email?.toLowerCase());
      if (matchedUser) {
        if (matchedUser.status === 'Disabled' || matchedUser.status === 'revoked') {
          this.currentSession = null;
          if (typeof window !== 'undefined') {
            localStorage.removeItem('supabase_custom_session');
          }
          this.notifyListeners('SIGNED_OUT', null);
          return { data: { session: null }, error: null };
        }
        this.currentSession.user.user_metadata = {
          ...(this.currentSession.user.user_metadata || {}),
          name: matchedUser.name,
          role: matchedUser.role,
        };
      }
      return { data: { session: this.currentSession }, error: null };
    }
    if (this.targetAuth && typeof this.targetAuth.getSession === 'function') {
      try {
        return await this.targetAuth.getSession();
      } catch (err) {
        console.warn('[CustomAuth] Error calling targetAuth.getSession:', err);
      }
    }
    return { data: { session: null }, error: null };
  }

  async getUser() {
    const res = await this.getSession();
    const session = res?.data?.session;
    if (session && session.user) {
      return { data: { user: session.user }, error: null };
    }
    if (this.targetAuth && typeof this.targetAuth.getUser === 'function') {
      try {
        return await this.targetAuth.getUser();
      } catch (err) {
        console.warn('[CustomAuth] Error calling targetAuth.getUser:', err);
      }
    }
    return { data: { user: null }, error: null };
  }

  onAuthStateChange(callback: (event: string, session: any) => void) {
    this.listeners.add(callback);
    const result = this.targetAuth.onAuthStateChange((event: string, session: any) => {
      if (!this.currentSession) {
        callback(event, session);
      }
    });
    const subscription = result?.data?.subscription;

    if (this.currentSession) {
      setTimeout(() => callback('SIGNED_IN', this.currentSession), 0);
    }

    return {
      data: {
        subscription: {
          unsubscribe: () => {
            this.listeners.delete(callback);
            if (subscription && typeof subscription.unsubscribe === 'function') {
              subscription.unsubscribe();
            }
          }
        }
      }
    };
  }

  private notifyListeners(event: string, session: any) {
    for (const listener of this.listeners) {
      try {
        listener(event, session);
      } catch (e) {}
    }
  }

  async signInWithPassword(credentials: any) {
    const { email, password } = credentials;
    const emailLower = email.trim().toLowerCase();
    const passInput = password.trim();

    let realResult: any = { error: { message: "Auth not initialized" } };
    try {
      realResult = await this.targetAuth.signInWithPassword({ email: emailLower, password: passInput });
      if (!realResult.error && realResult.data?.session) {
        this.currentSession = realResult.data.session;
        if (typeof window !== 'undefined') {
          localStorage.setItem('supabase_custom_session', JSON.stringify(this.currentSession));
        }
        this.notifyListeners('SIGNED_IN', this.currentSession);
        return realResult;
      }
    } catch (err: any) {
      realResult = { error: err };
    }

    const users = await this.fetchUsersList();
    const matchedUser = users.find((u: any) => u.email?.toLowerCase() === emailLower);
    if (matchedUser && matchedUser.passcode === passInput) {
      if (matchedUser.status === 'Disabled' || matchedUser.status === 'revoked') {
        return { data: { user: null, session: null }, error: { message: "Access Blocked: Your personnel account has been disabled." } };
      }

      const mockSession = {
        access_token: 'mock-token-' + Date.now(),
        token_type: 'bearer',
        expires_in: 3600,
        refresh_token: 'mock-refresh-token',
        user: {
          id: 'mock-user-' + matchedUser.email,
          aud: 'authenticated',
          role: 'authenticated',
          email: matchedUser.email,
          email_confirmed_at: new Date().toISOString(),
          user_metadata: {
            name: matchedUser.name,
            role: matchedUser.role,
          },
          app_metadata: {
            provider: 'email'
          }
        }
      };

      this.currentSession = mockSession;
      if (typeof window !== 'undefined') {
        localStorage.setItem('supabase_custom_session', JSON.stringify(this.currentSession));
      }
      this.notifyListeners('SIGNED_IN', this.currentSession);

      try {
        await this.targetAuth.signUp({
          email: emailLower,
          password: passInput,
          options: {
            data: {
              name: matchedUser.name,
              role: matchedUser.role,
            }
          }
        });
      } catch (signUpErr) {
        // ignore background signUp errors
      }

      return { data: { user: mockSession.user, session: mockSession }, error: null };
    }

    return realResult;
  }

  async signUp(params: any) {
    const { email, password, options } = params;
    const emailLower = email.trim().toLowerCase();
    const passInput = password.trim();

    let realResult: any = { error: { message: "Auth not initialized" } };
    try {
      realResult = await this.targetAuth.signUp(params);
      if (!realResult.error && realResult.data?.user) {
        return realResult;
      }
    } catch (err: any) {
      realResult = { error: err };
    }

    const users = await this.fetchUsersList();
    const matchedUser = users.find((u: any) => u.email?.toLowerCase() === emailLower);
    if (matchedUser && matchedUser.passcode === passInput) {
      const mockUser = {
        id: 'mock-user-' + matchedUser.email,
        aud: 'authenticated',
        role: 'authenticated',
        email: matchedUser.email,
        email_confirmed_at: new Date().toISOString(),
        user_metadata: {
          name: matchedUser.name,
          role: matchedUser.role,
        },
        app_metadata: {
          provider: 'email'
        }
      };

      const mockSession = {
        access_token: 'mock-token-' + Date.now(),
        token_type: 'bearer',
        expires_in: 3600,
        refresh_token: 'mock-refresh-token',
        user: mockUser
      };

      return { data: { user: mockUser, session: mockSession }, error: null };
    }

    return realResult;
  }

  async signOut() {
    this.currentSession = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('supabase_custom_session');
    }
    this.notifyListeners('SIGNED_OUT', null);
    return this.targetAuth.signOut();
  }

  async updateUser(params: any) {
    return this.targetAuth.updateUser(params);
  }

  async resetPasswordForEmail(email: string, options?: any) {
    return this.targetAuth.resetPasswordForEmail(email, options);
  }
}

export const supabase: any = new Proxy(realSupabase, {
  get(target, prop, receiver) {
    if (prop === 'auth') {
      if (!(target as any)._customAuth) {
        (target as any)._customAuth = new CustomAuth(target.auth);
      }
      return (target as any)._customAuth;
    }

    if (prop === 'from') {
      return (tableName: string) => {
        if (tableName === 'cms_data' || tableName === 'translations' || tableName === 'translation') {
          return new CustomQueryBuilder(tableName);
        }
        return target.from(tableName);
      };
    }

    if (prop === 'channel') {
      return (channelName: string) => {
        return {
          on(event: string, filter: any, callback: (payload: any) => void) {
            if (typeof window !== 'undefined') {
              const listener = (e: Event) => {
                const detail = (e as CustomEvent).detail;
                if (detail && detail.tableName === filter.table) {
                  callback(detail.payload);
                }
              };
              window.addEventListener('supabase_proxy_change', listener);
              (this as any)._cleanup = () => {
                window.removeEventListener('supabase_proxy_change', listener);
              };
            }
            return this;
          },
          subscribe() {
            return this;
          },
          _cleanup: null as any
        };
      };
    }

    if (prop === 'removeChannel') {
      return (channel: any) => {
        if (channel && typeof channel._cleanup === 'function') {
          channel._cleanup();
          return;
        }
        return target.removeChannel(channel);
      };
    }

    const value = Reflect.get(target, prop, receiver);
    if (typeof value === 'function') {
      return value.bind(target);
    }
    return value;
  }
});

