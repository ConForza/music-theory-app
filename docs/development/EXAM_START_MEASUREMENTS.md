# Concurrent practice-examination starts

Run `node --import tsx packages/api/scripts/measure-exam-starts.ts <grade> <parallel learners>` on a disposable checkout. The probe creates synthetic guests in memory, uses loopback HTTP, sends independent profile saves during paper creation, checks that a retry resumes the original paper for every learner and records failures. The optional `--cold` flag bypasses review-pool warmup for comparison.

## Local observations

Cloud shared Linux runner, Node 24, cold application, 1 January 2027. Times are client-observed milliseconds. With three save samples in each condition, the maximum is also its empirical p95.

| Grade and starts | Isolated save maximum | Slowest start | Unrelated save maximum | Resumed paper maximum |
|---|---:|---:|---:|---:|
| Grade 3, 2 | 188 ms | 5,055 ms | 5,065 ms | 81 ms |
| Grade 5, 4 | 93 ms | 45,675 ms | 45,700 ms | 665 ms |

Every successful start produced one isolated attempt and every resume returned the same attempt. Both measured batches completed without request failures. These small cold runs show that new-paper creation can delay unrelated saves. They give no classroom capacity estimate. Before assigning mocks, run a warmed repeat on isolated staging with the intended class size and agree the wait budget with the operator and teacher. The application still performs planning synchronously.
