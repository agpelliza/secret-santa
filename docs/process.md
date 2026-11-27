# Process

## Lanes

The branch name sets the lane: `fix/`, `spike/`, or `chore/`, `dependabot/` and
`renovate/` for chores. Any other name is full, and is the name of its change: lowercase
letters, digits and hyphens, starting with a letter.

| Lane | Use for | Needs |
|---|---|---|
| full | New or changed behavior, or unsure | Approved change, tests, review, evidence |
| fix | Restoring specified behavior | Failing regression test, review, evidence |
| chore | Docs, dependencies, refactors | No behavior change, checks |
| spike | Experiments | Never merged |

A fix that needs a spec change becomes full. Any lane that touches a sensitive
area (auth, untrusted input, secrets, personal data, dependencies) gets a security review.

## Lifecycle of a full change

1. **Explore** the problem and options. Nothing is committed to.
2. **Specify** the proposal and scenarios.
3. **Prototype** visible UI, or record why it does not apply.
4. **Design** the approach, verification and risks. Reviewers check the specs.
5. **Approve** (maintainer). Any later edit to approved content needs a new approval.
   It covers metadata, artifacts, specs, prototype and tasks, though tasks may be added. It
   lapses if main changes a spec the change modifies.
6. **Build** per scenario: failing test, code, refactor.
7. **Review** with independent agents. Fix or answer blocking findings.
8. **Verify** in the running system. Compare UI with the prototype.
9. **Learn**: record friction, or say there was none, in the same pull request.
10. **Merge** (maintainer), through a pull request. The pull request archives the specs.

## Ready for approval

- Specs validate and every scenario has an observable outcome
- No open questions
- Non-functional needs and cost are stated
- Prototype is complete or not applicable
- Spec review findings are resolved

## Done

- `harness check` and `harness test` pass and tasks are complete
- No open blocking finding
- Learning record present
- Evidence from the running system, or why there is nothing to run
- UI matches the approved prototype

## Formats

Defined in `docs/formats/`, each with an example:
- `harness.yaml`: project contract, limits, test commands and waivers
- `approval.yaml`: written only by the maintainer, with `harness approve`
- findings: what reviewers report
- `records/<branch>.yaml`, such as `records/fix/total.yaml`: evidence, learning and findings of a full or fix change

Scenario ids are `<capability>/<requirement-slug>#<scenario-slug>`: headings in
lowercase, each run of other characters replaced by one `-`, with none at the ends. Two
scenarios in one spec cannot share an id.

## Commands

- `harness approve <change>`: run by the maintainer in a terminal, before building
- `harness check`: lists everything that still blocks merging the current branch
- `harness test`: runs the tests and judges coverage of scenarios, red proof and kept tests. It runs
  the branch's code; `check` never does

In this repository they are `node checks/harness.mjs <command>`. All judge commits,
so commit first. The check stays red until the change is done, and needs the branch to
contain the latest main. The default branch is always `main`.

Pull requests to main are judged by main's copy of the gate. Without branch protection the
result warns and does not block: merge only with a passing gate and passing tests for the
current head and main.

A revert or an emergency may not satisfy the full lane. The maintainer may merge over a
red check; agents may not.

## Exceptions

A waiver names the rule, scope, reason and expiry date, and needs the maintainer.
Waivers of test rules have a branch as scope and count only once on main. In a full change,
the approved design can declare manual checks, existing behavior and test removals.
Use `not_enforced` when no tool can measure a rule for the stack.
