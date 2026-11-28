// FIXTURE (sandbox) — HỢP LỆ. Tên file chứa "core" nhưng nằm TRONG client/.
// Đây là false-positive dễ gặp nhất — rule phải bỏ qua.
import { helper } from './core/inner'

export const nested = helper
