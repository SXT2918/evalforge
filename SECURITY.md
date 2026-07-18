# Security policy

EvalForge stores demonstration prompts and responses. Do not add passwords, API keys, private personal information, or confidential production conversations to the saved sample test suite.

## User-supplied API keys

The live comparison uses a bring-your-own-key design:

- The key is held only in the open page's memory.
- The key is sent over HTTPS to the EvalForge server for the active run.
- The server forwards it to OpenAI and does not write it to the database, application logs, environment files, analytics, or source control.
- Live responses are returned to the page but are not saved by EvalForge.
- The route permits only three named models, three fixed checks per model, bounded output, and no model tools.
- Provider response storage is disabled for these calls.

The hosted EvalForge server must briefly receive the key to forward the request. Users should create a dedicated standard project key with a low spending limit, avoid organization admin keys, and revoke a key if they believe it was exposed.

If you find a security problem, report it privately to the repository owner instead of opening a public issue. Include a short explanation, the affected page or file, and a safe way to reproduce the issue.
