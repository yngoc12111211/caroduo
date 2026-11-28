---
type: mini-spec
task_name: '{{task_name}}'
created: '{{date}}'
created_by: '{{user_name}}'
mode: rapid
---

# Mini-Spec: {{task_name}}

**Mục đích:** template mini-spec khi task lớn hơn trivial nhưng nhỏ hơn story chính thức.
**Khi dùng:** task 0.5-1 ngày, có test cần, không cần epic context.

## Intent

{{intent}} <!-- 1-2 câu task làm gì -->

## Scope

{{scope}} <!-- file/module ảnh hưởng -->

## Acceptance

{{acceptance}} <!-- 2-3 tiêu chí đo được -->

## Approach

{{approach}} <!-- 2-3 bullet cách tiếp cận -->

## Test Plan

{{test_plan}} <!-- unit / integration cần -->

## Risk

{{risk}} <!-- điều có thể sai -->

## Out of Scope

{{out_of_scope}} <!-- thứ KHÔNG làm trong task này -->

## Khi Nào Dùng vs Story

Mini-spec: ≤ 1 ngày, 1 module, không epic context.
Story (qua `vibekit-tao-story` + `vibekit-phat-trien-story`): ≥ 1 ngày, multi-module, cần Dev Notes đầy đủ.

<!-- vbk-wm: 717a6f0475080977 · 37aa2057 -->
