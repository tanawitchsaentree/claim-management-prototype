# Lessons from work in Loom

One line each, newest last. Written from Loom when a designer shares a lesson; every Claude session reads this (CLAUDE.md points here). Commit it like any other change.

- 2026-11-29 A check that reads code one line at a time misses a value split over lines; read one declaration or statement at a time, and plant the cases it must catch (multi-line, fallback, inline style) before trusting it. (from: Loom self-review of audit:token-traps)
