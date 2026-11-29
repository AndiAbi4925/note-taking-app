# QA Templates Reference

> Note: Created as an equivalent reference for `QAtestingskill.md` because `references/qa-templates.md` was not present alongside the attached skill file.

Use these standardized templates for QA Round 1 (design and specification) and QA Round 2 (built application), defect logging, fix verification, and release readiness recommendations.

## 1. QA Run Metadata Header

```markdown
# QA Report: <Round Name>

- **Scope mode:** Plan | Run | Verify | Assess release readiness
- **Candidate target:** <Commit hash / Figma file URL and version / Build identifier>
- **Environment:** <OS version, architecture, runtime versions, network profile>
- **Source of expected behavior:** <PRD version, Brand Guidelines, Figma Index>
- **Date:** <YYYY-MM-DD>
```

## 2. Risk-Based Test Plan Matrix

```markdown
| Risk ID | Journey / Area | Impact | Likelihood | Priority | Planned Layer | Target Requirements |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| R-01 | <Critical journey> | Critical | High | P0 | Unit + Integration + E2E | U13, U14 |
```

## 3. Test Execution Ledger

Allowed `Status` values (strict): `Passed`, `Failed`, `Blocked`, `Not run`, `Not applicable`.

- **Passed:** Requires an executed assertion with an observed result. Source review alone is not a pass for runtime behavior.
- **Failed:** Executed assertion did not match expected behavior; must reference a `DEF-NNN` ID.
- **Blocked:** Missing hardware, credentials, external dependency, or upstream defect prevented execution.
- **Not run:** Planned check left pending.
- **Not applicable:** Justified exclusion from the current target.

Allowed `Evidence Type` values: `Executed assertion (unit)`, `Executed assertion (integration)`, `Executed assertion (E2E/app)`, `Figma inspection`, `Document review`, `Mocked provider`, `Physical hardware (blocked)`.

```markdown
| ID | Requirement | Scenario | Build / Env | Evidence Type | Status | Evidence / Defect Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T-001 | U01 | <Exact scenario executed> | <commit / OS arch> | Executed assertion (E2E/app) | Passed | <Log ref, test output, or screenshot ref> |
```

## 4. Defect Report Template

Preserve the first failure of any flaky check and record attempt counts (e.g., `2 of 3`).

```markdown
### DEF-001: <Short imperative summary>

- **Severity:** Critical | High | Medium | Low
- **Priority:** P0 | P1 | P2 | P3
- **Scope:** <Component, platform, or artifact>
- **Requirement(s):** <IDs>
- **Evidence level:** Executed failure | Design inspection | Code review | Unconfirmed
- **Preconditions:** <Exact setup state>
- **Expected:** <Observable expected result with source>
- **Actual:** <Observed actual result>
- **Steps to reproduce:**
  1. <Step 1>
  2. <Step 2>
- **Frequency:** <e.g., 3 of 3 or 1 of 3 intermittent>
- **Evidence:** <Test log, file path, screenshot, or Figma node ID>
- **Workaround:** <Verified workaround or None>
- **Status:** Open | Fixed in <commit/revision>, Verified on <build/revision> | Deferred (<reason>)
```

## 5. Fix Verification Entry (Verify Mode)

```markdown
| Defect ID | Fix Commit / Revision | Verified On Build / Revision | Original Scenario Result | Adjacent Regression Checks | Final Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| DEF-001 | <hash> | <hash> | Passed (reproduced prior, now passing) | <List adjacent tests run and results> | Verified Closed |
```

## 6. Release Readiness Summary and Gate Table

```markdown
## Status Counts

| Status | Count | Notes |
| :--- | :--- | :--- |
| Passed | 0 | |
| Failed | 0 | |
| Blocked | 0 | |
| Not run | 0 | |
| Not applicable | 0 | |

## Open Defects by Severity

| Severity | Open Count | Deferred Count | Defect IDs |
| :--- | :--- | :--- | :--- |
| Critical | 0 | 0 | None |
| High | 0 | 0 | None |
| Medium | 0 | 0 | None |
| Low | 0 | 0 | None |

## Release Gates

| Gate | Criterion | Result | Evidence / Notes |
| :--- | :--- | :--- | :--- |
| G1 Critical journeys | All critical P0 journeys pass on candidate build | Pass / Fail / Insufficient | |
| G2 Blocking defects | Zero open Critical or High defects | Pass / Fail | |
| G3 Privacy and safety | Zero wrong-field paste, zero critical-fact drops, zero transcript leaks | Pass / Fail / Insufficient | |
| G4 Platform coverage | Required platforms and hardware checks evidenced | Pass / Fail / Insufficient | |

## Recommendation

**Recommendation:** Ready | Hold | Insufficient evidence

**Rationale:** <Concise explanation tying recommendation directly to gate outcomes, blocked checks, and next actions.>
```
