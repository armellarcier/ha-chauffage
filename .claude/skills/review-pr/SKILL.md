---
name: review-pr
description: >-
  Review a pull request of ha-chauffage before it is merged, with a fresh agent, and handle the
  findings without adding complexity. Use it before every merge, when the owner asks "can we
  merge?" or "on peut merger ?", and when a pull request is ready for review. It replaces the
  generic `/code-review` for this repository: it reports only proved regressions, breaches of a
  design decision and needless complexity.
---

# Review a pull request

Every pull request gets a review before the merge, even when the CI is green. The owner decides
the behavior and the design, and rarely reads the code. So the review protects simple rules and
simple code. On #91 and #97, review findings asked for new cases, and each fix added a
deduction, for example `before_off`. Two of these fixes broke at the next review.

## 1. Start a fresh agent

Start a fresh agent, not a fork, so that the review is not anchored on the coder's reasoning.
Give the agent the diff (`gh pr diff <number>`), the base branch, and the paths of
`docs/decisions.md`, `docs/glossary.md` and `CONTRIBUTING.md`. Don't give it your conclusions.

## 2. Give the agent this brief

Give the agent this brief, word for word, then add the checks of step 3:

> Review this pull request. Report only three kinds of findings:
>
> 1. **A regression**: the behavior differs from the base branch, and the pull request does not
>    say it changes on purpose. Prove it with a test that passes on the base branch and fails
>    on this one. Without such a test, don't report it.
> 2. **A breach of a design decision**: the code contradicts `docs/decisions.md`, the glossary
>    or `CONTRIBUTING.md`. Quote the decision.
> 3. **Needless complexity**: a branch, a flag, a type, a state or an export that the code can
>    do without. Say what to remove.
>
> Don't suggest new cases to handle, new checks, new error handling or new options. Return at
> most 8 findings, the most severe first, or none.

## 3. Add the checks of this repository

Ask the agent to check these points, as breaches of `CONTRIBUTING.md`:

- **Dead code.** A move leaves no facade, re-export or delegate without a caller.
- **Tests.** A new behavior or a fix has its test, on every kind of thermostat. The tests read
  through the bench and drive the card through `tests/js/driver.mjs`. See
  [Tests first](../../../CONTRIBUTING.md#tests-first) and
  [The integration tests](../../../CONTRIBUTING.md#the-integration-tests).
- **Traces.** Every command goes through `gateway.send()`, and every override through
  `overrides.keep()` or `overrides.drop()`, with its reason. See
  [Conventions](../../../CONTRIBUTING.md#conventions).
- **Stored data.** A change of the stored format bumps `STORAGE_VERSION`, and adds the migration
  and its fixture. See [Data versions and migrations](../../../CONTRIBUTING.md#data-versions-and-migrations).
- **Home Assistant versions.** An API newer than the minimum Home Assistant version is checked,
  with a test for each case. See
  [Supported Home Assistant versions](../../../CONTRIBUTING.md#supported-home-assistant-versions).
- **Words and docs.** The code uses the words of the glossary. An English doc changes with its
  French version, in the same commit.

A change of the stored format is not a finding by itself. Going back to the previous version
then needs a backup. Write it in the report of step 6, for the owner to decide. Never block the
change for it.

## 4. Review the card, if the pull request touches it

Run two more reviews, in addition to the agent of step 1:

- **A UI review.** Zoomed screenshots in light and dark theme, at 1280 and 360 px. Check the
  alignment, the heights, the spacing, the selected states and the Home Assistant colors.
- **A UX review.** Check that controls follow the order of the decisions, and that options
  without sense in the current state are hidden.

Take the screenshots with [`dev/review/`](../../../dev/review/README.md), on every kind of
thermostat, by touch. Take the same screenshots on the base branch, and compare them. Open the
screenshots: a row can measure right and still look wrong.

## 5. Handle the findings

1. **Reproduce each finding in the development HA**, with the review library or the Home
   Assistant API. Say how a real user would meet it. A finding that cannot happen in real use is
   not fixed. Report it as *no change needed*.
2. **A proved regression**: restore the behavior of the base branch, and keep the test.
3. **A breach of a design decision**: follow the decision.
4. **Needless complexity**: remove it.
5. **A fix that would add a rule, a flag or a stored state**: don't apply it. Follow the
   `simplify-behavior-rules` skill, and ask the owner.
6. **Anything else**: write it under *Left for later*, or drop it.

Don't ask for a second review, unless your fixes changed more than the findings asked.

## 6. Report in the pull request

Add a *Review* section to the pull request description, in the structured style of
[docs/writing-style.md](../../../docs/writing-style.md):

- **Fixed**: each finding and its fix, with the commit.
- **Not fixed**: each finding left out, and why.
- **For the owner**: the decisions that belong to the owner, for example a backup needed to go
  back to the previous version.

Wait for a green CI. Then tell the owner that the pull request is ready, and wait for the
owner's go. Never merge the pull request yourself, and never run `gh pr merge --auto`: on this
repository it merges at once, before the CI.
