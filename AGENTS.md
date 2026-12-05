<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Merge improvement archives additively rather than overwriting current features; this preserves verified fixes and user-requested formation controls.
- Keep live-match recovery in the browser-only live-lock module, scoped by account, manager, club and fixture; this avoids mixing saves and preserves deterministic simulation state across reloads.
- Restore live snapshots after hydration and keep career result recording in the existing completion flow; this prevents hydration mismatches and duplicate fixture rewards.
- Keep OVR tiers in a shared presentation helper and use the askingFee helper for market quotes and negotiations; this keeps badges and contract discounts consistent.
- Own one auth subscription in AuthProvider, validate identities with getUser after SDK initialization, and never mutate career/account records as a sign-in side effect; this prevents session races and unwanted legacy transfers.
- Use the generated Lovable broker for managed social login and public same-origin callbacks for every auth return; this supports editor previews and published origins without provider secrets in app code.
- Cancel queries, clear in-memory caches, sign out the current session, then replace navigation with /auth; keep all career/Bux storage intact to preserve saved progress.
