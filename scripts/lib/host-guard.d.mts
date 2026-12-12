/**
 * Kiểu của `scripts/lib/host-guard.mjs` — dùng trong test (luật "host nội bộ").
 */

export declare function isLoopbackHost(host: string): boolean

export interface HostGuard {
  isJunk: (url: string) => boolean
  targetIsLoopback: boolean
}

export declare function createHostGuard(targetHost: string): HostGuard
