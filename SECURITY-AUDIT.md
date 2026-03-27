# Security Audit Summary (automated)

Date: 2026-03-19

Summary:

- Total vulnerabilities found: 8
  - 2 high
  - 5 moderate
  - 1 low

Top affected packages (examples):

- minimatch (high) — transitive through typescript-estree and others
- flatted (high)
- next (moderate) — direct dependency (upgrade recommended to >=16.1.7)
- react-syntax-highlighter / refractor / prismjs (moderate)
- ajv, qs (low/moderate)

Actions taken:

- Added .github/dependabot.yml to enable daily automated dependency updates for npm and Maven.
- Ran `npm audit` locally and saved this summary.

Recommended next steps:

1. Run `npm audit fix` and evaluate whether fixes are semver-major.
2. For direct deps with fixes requiring major bumps (e.g., react-syntax-highlighter), open PRs to upgrade and run tests.
3. Enable GitHub Dependabot PRs and review them in CI.
4. Consider pinning critical dependencies and adding lockfile maintenance.
5. For server-side packages, ensure runtime hardening (e.g., update Next.js to latest stable and follow security advisories).
