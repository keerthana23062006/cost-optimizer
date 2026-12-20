# Retrospective

## Hardest bug

The hardest bug was the build/type mismatch introduced while expanding cost breakdown fields. The visible UI showed the project as a React app, but TypeScript failed because `ModelPricing` did not contain fields referenced by calculation and comparison code. I suspected an incomplete merge between pricing data and the later cost-engine implementation. I compared the compiler errors against `models.ts`, `calculations.ts`, and `modelComparison.ts`, then added a shared pricing type model and explicit total input/output fields to workload summaries. I also added validation for negative token counts and a regression test for caching/batch non-double-counting. The fix was confirmed by a full build and test run. The main lesson was that every data contract used across modules should be declared in one place and validated at the model boundary.

## Decision reversed

I initially treated caching and batch features as separate UI-only estimates. While reviewing the cost math, I reversed that decision and made the optimization engine apply one ordered sequence: downgrade, caching, batch, routing, then committed discount. This mattered because reducing the model first can invalidate the old model's cache price and create misleading savings. Reordering the logic also made the monthly and annual totals easier to reason about. The code now preserves the earlier base breakdown for compatibility while exposing a separate lever breakdown.

## Prompt evolution

An early plain-English test used natural phrases such as repeated requests and “classify tickets.” The prompt needed a strict JSON shape plus field names that matched the Zod schema. A broken example contained a valid request count but omitted batch eligibility and quality requirement, which caused the extraction to fail. I fixed this by requiring every field, using explicit task and quality enums, and validating the response both in the server and client. I also added 4,000-character input limits and a manual fallback, so an AI timeout or malformed provider response never blocks cost estimates.

## AI coding tools

I used AI coding tools to inspect the repository, identify disconnected types, add implementation patches, and run validation commands. I did not trust generated changes without comparing them to the source and running TypeScript, tests, and lint. AI suggested some fixes that were structurally plausible but incomplete, including pricing fields that lacked corresponding model data and a summary API that did not include input/output totals. I caught those issues through compiler errors and test failures, then added direct types and focused regression coverage. AI remains useful for implementation acceleration but not for independent correctness claims.

## Self-rating

I rate discipline 6/10 because implementation and commits are concentrated on too few calendar days. Code quality is 8/10 after the build and 15-test suite became green. Design sense is 7/10 because the core UI works but visual documentation and mobile polish need final review. Problem-solving is 8/10 because I traced and fixed the type and calculation gaps systematically. Product thinking is 6/10 because the backend exists but real pricing, deployments, and customer evidence remain unfinished.
