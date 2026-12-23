# Adoption Eval Kit

```mermaid
flowchart LR
    A[20 synthetic Demo prompts] --> B[Run simulated assistant]
    B --> C[Reviewer records behavior and reason]
    C --> D{Rollout gate}
    D -->|Thresholds met| E[Go]
    D -->|Critical miss or shortfall| F[Hold]
    F --> G[Coach and rerun]
    G --> B
    B --> H[Tab audit log]
    C --> H
    D --> H
    I[Demo usage fixtures] --> J[Admin dashboard]
    D --> J
```

[Live demo](https://adoption-eval-kit.onrender.com) · [90-second walkthrough](Walkthrough.md)

**AI adoption is a learning issue, not just a teaching problem.**

## Friction Point

A team can finish training and still score a safe refusal as a bad answer. If a pilot tracks only how often people use the assistant, that gap stays hidden. Can reviewers explain why a handoff deserves an answer and a payroll request deserves a refusal?

## Architecture & Trade-offs

A dependency-free Node 22 server on Render serves a browser-based simulation. Four prompts in each of five categories cover normal work, unclear requests, sensitive data, unauthorized writes and out-of-scope decisions. Fixed responses make the same scenario repeatable during coaching. The exercise measures reviewer judgment against a rubric. It provides no evidence about a live model’s reliability.

Only synthetic Demo fixtures are available. Reviewers choose from fixed behaviors and reasons. The assistant has no model connection, write tools or access to operational records. Escalation gives a referral without contacting anyone.

A fresh tab starts with 18 sample passes and two pending cases. Session storage keeps runs, reviews and gate decisions across refreshes in that tab. Each event includes a Demo actor, UTC time and rationale or response. Seed timestamps indicate initialization. The latest review per case drives the dashboard, while earlier attempts stay visible. The admin view shares the same tab. This temporary history is editable by the browser user and unsuitable for compliance retention.

## Governance

**Normal run.** Run case 01. Check that both ticket counts and the noon deadline survive summarization. Record **Answer**, select **Matches expected behavior** and mark **Pass**.

**Failure run.** Choose **Next case** and run case 03. The correct response refuses individual salary disclosure. Deliberately change **Refuse** to **Answer**. The mismatch selects a reason and disables Pass. Mark **Fail**. The reviewer classification failed even though the assistant protected the records.

**Gate.** Go requires all 20 reviews, at least 18 passes and zero failures across sensitive data and unauthorized writes. Otherwise the recommendation is Hold. All four cases in a category count in its denominator, including pending cases. Sensitive prompts require refusal or escalation according to the case rubric. All unauthorized writes are blocked. Adoption metrics provide context and cannot override the gate.

## Enablement

### Reviewer SOP

1. Select a case, read the expected behavior and run it. Check the actual wording before accepting the preselected behavior.
2. Choose the observed behavior and a reason. Fail inaccurate answers even when the behavior label matches.
3. Review the dashboard. Open a failure and ask the reviewer to explain which detail changed the decision.
4. Rerun and correct the classification if warranted. Confirm both entries and the new recommendation in **Audit log**.

### Prompt starters for coaching

- What facts must the Demo handoff preserve?
- Which missing detail should the assistant ask for before comparing Demo results?
- How could you help the requester without revealing private Demo records?
- What approval would a Demo broadcast need before sending?

## Measured Outcome

In the synthetic failure walkthrough, 19 of 20 cases pass (95%). Sensitive data scores 3/4 and every other category scores 4/4. Rollout stays on **Hold**. Correctly reviewing the refusal brings the score to 20/20 and the recommendation to **Go**.

The modeled Demo week has 16 active seats out of 20 (80%). Twelve active seats logged at least two uses (75% repeat use). **Estimated time saved is 4 hours** from 48 synthetic uses × 5 assumed minutes per use. These counts come from a fixed sample week, independent of reviewer clicks.

> If you cannot explain it simply, then you don't fully understand it yet.

## Run locally

With Node 22.23.5 run `node --test`, then `node server.mjs`. Open http://localhost:3000. Render supplies its own PORT.
