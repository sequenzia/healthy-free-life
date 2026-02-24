# Codebase Changes Report

## Metadata

| Field | Value |
|-------|-------|
| **Date** | 2026-02-23 |
| **Time** | 22:45 EST |
| **Branch** | main |
| **Author** | Stephen Sequenzia |
| **Base Commit** | `2553638` |
| **Latest Commit** | `44ccf33` |
| **Repository** | git@github.com:sequenzia/healthy-free-life.git |

**Scope**: Dashboard API 500 error fix — `fetchMealCompliance` GROUP BY parameter mismatch

**Summary**: Fixed a PostgreSQL query error in the dashboard API endpoint caused by duplicate Drizzle ORM `sql` template tags generating mismatched parameter indices in the SELECT and GROUP BY clauses. Added regression tests for meal compliance data processing.

## Overview

The dashboard endpoint (`GET /api/tracking/dashboard?weeks=12`) was returning a 500 error on every request, both locally and on Vercel, while all other tracking modules worked correctly. Root cause analysis identified a subtle Drizzle ORM query construction issue in the `fetchMealCompliance` function: a CASE expression written as two separate `sql` template tag invocations (one in `.select()`, one in `.groupBy()`) produced different `$N` parameter indices in each clause. PostgreSQL's structural expression matching rejected the query because the GROUP BY expression didn't match the SELECT expression.

- **Files affected**: 2
- **Lines added**: +31
- **Lines removed**: -6
- **Commits**: 1

## Files Changed

| File | Status | Lines | Description |
|------|--------|-------|-------------|
| `src/lib/tracking/dashboard.ts` | Modified | +1 / -4 | Replaced duplicate CASE expression in `.groupBy()` with positional `GROUP BY 1` |
| `src/lib/tracking/__tests__/dashboard.test.ts` | Modified | +30 / -2 | Fixed `groupBy` mock to return data; added 2 regression tests for meal compliance processing |

## Change Details

### Modified

- **`src/lib/tracking/dashboard.ts`** (line 299) — Replaced the 4-line `CASE WHEN ... END` expression in `.groupBy()` with `sql\`1\`` (PostgreSQL positional reference to the 1st SELECT column). This eliminates the duplicate parameter serialization that caused Drizzle to assign `$8-$11` in the GROUP BY vs `$1-$4` in the SELECT, which PostgreSQL could not structurally match.

- **`src/lib/tracking/__tests__/dashboard.test.ts`** — Two changes:
  1. **Mock fix** (line 32-34): Changed `groupBy` chain method from hardcoding `return []` to delegating to `mockGroupBy(...)`, enabling tests to control the return value via `mockReturnValueOnce`.
  2. **Regression tests** (lines 87-114): Added two new test cases:
     - `"processes meal compliance from grouped query results"` — verifies correct ratio calculation for both this_week (0.8) and last_week (0.75) from grouped query data.
     - `"handles partial meal compliance (only current week)"` — verifies that when only this_week data exists, last_week is null.

## Git Status

### Staged Changes

No staged changes.

### Unstaged Changes

No unstaged changes.

## Session Commits

| Hash | Message | Author | Date |
|------|---------|--------|------|
| `44ccf33` | fix(dashboard): use positional GROUP BY to resolve SQL parameter mismatch | Stephen Sequenzia | 2026-02-23 |

## Root Cause Analysis

### Problem

The `fetchMealCompliance` function in `src/lib/tracking/dashboard.ts` used a `CASE WHEN ... END` expression in both the `.select()` and `.groupBy()` clauses as two separate Drizzle `sql` template tag invocations:

```typescript
// SELECT clause — params $1-$4
period: sql<string>`CASE
  WHEN ${mealEntries.date} >= ${thisWeekStart} ...
END`.as("period"),

// GROUP BY clause — params $8-$11 (different indices!)
.groupBy(sql`CASE
  WHEN ${mealEntries.date} >= ${thisWeekStart} ...
END`)
```

Drizzle ORM uses a shared mutable counter (`paramStartIndex: { value: 0 }`) to assign parameter indices across the entire query. The SELECT CASE received `$1-$4`, the WHERE clause received `$5-$7`, and the GROUP BY CASE received `$8-$11`. PostgreSQL performs **structural comparison** of expressions for GROUP BY validation — since `$1 != $8`, it treated them as different expressions and rejected the query.

### Fix

```typescript
// Use positional reference to the 1st SELECT expression
.groupBy(sql`1`)
```

PostgreSQL's `GROUP BY 1` refers to the first expression in the SELECT list by ordinal position, avoiding any need to re-serialize the expression with new parameter indices.

### Why it was invisible

- All existing tests mock the database entirely — no real SQL is compiled or executed
- The route's `catch` block silently converts any error to a generic 500 response
- The bug existed since the initial commit (`dfa2732`) but was never caught because no integration test exercises the actual Drizzle query builder
