/**
 * Kiểu của `scripts/preflight-deploy.mjs` — dùng trong test.
 */

export interface PreflightProblem {
  level: 'fail' | 'warn'
  key: string
  message: string
}

export interface EnvSummary {
  domain: string
  origin: string
}

export declare const MIN_SECRET_BYTES: number
export declare const MIN_SSV_SECRET_BYTES: number
export declare const DEV_COOKIE_SECRET: string
export declare const MIN_DB_PASSWORD_CHARS: number
export declare const MIN_FREE_DISK_BYTES: number

export declare function parseEnv(text: string): {
  values: Map<string, string>
  duplicates: string[]
}

export declare function isPublicHostname(host: string): boolean

export declare function evaluateEnv(
  text: string,
  options?: { expectIp?: string },
): { problems: PreflightProblem[]; env: EnvSummary }

export declare function summarize(problems: PreflightProblem[]): {
  fails: PreflightProblem[]
  warns: PreflightProblem[]
}

export declare function isPrivateIpv4(ip: string): string | null

export declare function checkDns(
  domain: string,
  options?: { resolve4?: (domain: string) => Promise<string[]>; expectIp?: string },
): Promise<PreflightProblem[]>

export declare function checkWww(
  domain: string,
  options?: { resolve4?: (domain: string) => Promise<string[]> },
): Promise<PreflightProblem[]>

export declare function checkPort(port: number, options?: { timeoutMs?: number }): Promise<boolean>
