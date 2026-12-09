// Ambient declarations for the Bankr app-script runtime.
// Scripts under scripts/ are executed by the Bankr sandbox, which injects these
// globals instead of using imports. They are declared here so `tsc --noEmit`
// can typecheck the scripts without inventing real module boundaries.

/** Arguments passed to a script invocation, e.g. { action: "discover", count: 5 }. */
declare const args: Record<string, any>;

/** Sandbox logger injected by the runtime (mirrors console.log into the app log). */
declare function log(...values: any[]): void;

/** Per-app key/value store (persists across runs and instances). */
declare const appKV: {
  get<T = any>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<unknown>;
  delete?(key: string): Promise<unknown>;
};

/** Encrypted app secrets, configured in the Bankr app settings. */
declare const secrets: {
  get(name: string): Promise<string | null>;
};

/** HTTP helper available inside the sandbox. */
declare const http: {
  fetch(url: string, init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  }): Promise<any>;
};

interface BankrHttpRequest {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

/** The Bankr host bridge exposed to both the dashboard and the scripts. */
declare const bankr: {
  appKV: {
    get<T = any>(key: string): Promise<T | null>;
    set(key: string, value: unknown): Promise<unknown>;
  };
  fetchHttp(request: BankrHttpRequest): Promise<any>;
  invokeScript(script: string, args?: Record<string, any>): Promise<any>;
  copy(text: string): Promise<any> | void;
  on(event: string, handler: (...params: any[]) => any): void;
  openExternal(url: string): Promise<any> | void;
};
