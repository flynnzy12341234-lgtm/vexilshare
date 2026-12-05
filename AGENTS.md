<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep snippet execution in an opaque-origin sandboxed iframe; detect unmistakable unsupported source-language signatures before trusting saved labels so non-browser code is never executed as JavaScript.
- Non-browser snippets execute through Judge0's isolated public API via server functions, with discovered runtime choices and bounded input/resources; never execute untrusted snippets on the app server or assume all languages support graphical or interactive sessions.
- AI code generation lives in `src/lib/ai-code.server.ts` (server-only, Gemini via its OpenAI-compatible endpoint and the `GEMINI_API_KEY` secret, so it never spends Lovable credits) behind the signed-in `generateCode` server function; it must only emit one self-contained HTML file with inline CSS/JS and no external resources so output always runs in the sandboxed player.
- The dedicated generator page hands validated generated drafts to Share Code through tab-local session storage and an explicit search marker; keep code out of URLs and consume storage only after hydration and sign-in.
- Keep generation-speed guidance in the shared system prompt, using a soft output target rather than a hard token cap so complete browser apps are never truncated for speed.
- Admin access is decided server-side via the `user_roles` table and `has_role`; admin server functions verify the caller's role before loading the service-role client, and admins cannot be banned.
