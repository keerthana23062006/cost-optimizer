# Automated Tests

```bash
npm test -- --run
npm run build
npm run lint
```

| File | Coverage |
|---|---|
| `src/tests/calculations.test.ts` | Base input/output/total cost |
| `src/tests/calculations.test.ts` | Token totals and invalid values |
| `src/tests/calculations.test.ts` | Caching/batch no-double-count behavior |
| `src/tests/calculations.test.ts` | Routing and 20% committed discount |
| `src/tests/calculations.test.ts` | Frontier routing exclusion |
| `src/tests/calculations.test.ts` | Annual savings equals 12 times monthly savings |
| `src/tests/workloadCostSummary.test.ts` | Multiple-workload totals |
| `src/tests/workloadCostSummary.test.ts` | Missing pricing and invalid stored values |
| `src/tests/aiService.test.ts` | Schema-valid local extraction |
| `src/tests/aiService.test.ts` | Invalid extracted values fail validation |
