---
trigger: model_decision
---

# Mobile UI Design Guidelines & Rules

All future agents and developers modifying the ZoraFund mobile app (`mobile/`) MUST strictly adhere to:
[docs/MOBILE_DESIGN_PATTERNS.md](file:///home/saroven/projects/personal-wealth/docs/MOBILE_DESIGN_PATTERNS.md)

## Summary of Critical Invariants:
1. **Core Identity**: "A serious financial instrument with a modern interface — NOT an AI-generated fintech dashboard."
2. **Never Double Icons**: Never include a literal `+` in button text when a `<Plus />` icon is already rendered (`+ + RECORD ENTRY` anti-pattern).
3. **No 'Everything is a Card'**: Do not box every balance and metric in heavy rounded cards. Allow hero balances to sit directly on the background. Use single surface shelves with hairline dividers.
4. **No Sci-Fi / Terminal Slop**: Never use `//` comment syntax on tags, never use all-caps shouting micro-labels (`PORTFOLIO OVERVIEW`, `TOTAL NET POSITION`), and never use vague buzzwords (`INTELLIGENCE`, `TRAJECTORY`). Use `Insights`, `Net Worth`, `Cash Flow`, `Spending`.
5. **No Gaming Badges**: Replace video-game score pills (`SCORE 79`) with quiet, discoverable links (`Health Score: 79`).
6. **No Neon / Glowing Charts**: Keep chart gradients at <= 0.08 opacity fading to 0.0. Clean 2px strokes, hairline gridlines, honest empty milestone states (never synthesize fake back-cast curves).
7. **Monochrome Primary Actions**: Brand CTA buttons are monochrome Slate-50 (`#F8FAFC`). Emerald green (`#10B981`) is strictly reserved for positive financial cashflow.
8. **Always Tabular Numerals**: All numbers, currency, and metrics must use `fontVariant: ['tabular-nums']`.
