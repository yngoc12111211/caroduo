// FIXTURE (sandbox) — cố tình vi phạm I2 qua ĐỦ 6 đường vòng (AC4).
import 'node:fs'
import type { FC } from 'react'
export { render } from 'react-dom'
export * from 'react-dom/server'

export const dynamicImport = () => import('node:path')
export const viaRequire = () => require('node:os')
export type { FC }
