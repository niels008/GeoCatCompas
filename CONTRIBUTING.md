# Contributing to GeoCat Compass

Thanks for contributing! Quick start:

1. Fork the repo and create a branch per feature or fix: `git checkout -b feat/my-feature`
2. Run `npm ci` and `mvn -f backend/ install` for backend build (if changing backend).
3. Run format and lint locally: `npm run format && npm run lint`
4. Run tests: `npm test` and `mvn -f backend/ test`
5. Open a PR with a clear description and link to any related issues.

Coding conventions:
- TypeScript + React (Next.js app router)
- Follow ESLint and Prettier rules

Security & dependency updates:
- Dependabot is enabled; review and test dependency bump PRs.

