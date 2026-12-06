# Security

## Reporting a vulnerability

Please report it privately with GitHub's private vulnerability reporting: on the repository page, open the **Security** tab and choose **Report a vulnerability**. Do not open a public issue or pull request for a security problem.

Include what you found, the steps to reproduce it, and the version or commit you used.

## What is in scope

This repository holds test code, scripts and instructions for coding agents. Reports about it are welcome, for example:

- a way for a secret (password, key, token) to reach a report, trace, log or committed file;
- a guardrail or check that can be bypassed in a way that lets a secret through;
- a dependency with a known vulnerability that affects the repository.

The demo apps in `examples/` are public third-party sites. Problems in those sites belong to their owners.

## Secrets

Never put a real password, key or token in an issue, pull request or test. See `docs/USING.md`, "Secrets: what is stored and what never is".
