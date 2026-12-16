# Instructions for AI agents

Read [CONTRIBUTING.md](CONTRIBUTING.md) before making changes. It covers the dev setup, testing and deployment, and its **Conventions** section applies to every contribution.

Key rules, in short:
- Tests first (TDD): the test of a behavior or a bug is written, and seen failing, before the code; every use case has a test (docs/use-cases.md).
- Write code in English: identifiers, comments, specs and tests.
- Use the vocabulary of docs/glossary.md (schedule, preset, slot, override), never "mode" or "level".
- Write commit messages in English.
- English docs (`README.md`, `CONTRIBUTING.md`, the user pages of `docs/`) are canonical. Update the `*.fr.md` version in the same commit.
- Read [docs/writing-style.md](docs/writing-style.md) before editing a doc, a changelog entry or a pull request.
- Review every pull request before the merge: with the `review-pr` skill (`.claude/skills/review-pr/`), or with `review-external-pr` when it comes from an outside contributor. To check where all the incoming pull requests stand, use `triage-external-prs`.
