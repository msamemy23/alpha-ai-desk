# Alpha AI Desk local setup

Use Node.js 24 and pnpm 10.34.9. From the repository root, the Windows and macOS/Linux start scripts install the locked dependencies and start the web application.

Copy web/.env.local.example to web/.env.local in the development checkout. Set the Supabase URL and keys for a development project. Use test credentials for optional providers. Keep the service role key on the server.

For an existing database, compare its migration ledger and actual catalog with web/supabase/migrations/README.md before applying pending migrations. The legacy schema.sql alone does not reproduce the current application. For a new staging environment, restore an approved schema-only baseline, apply outstanding migrations once, and populate it with synthetic shop data.

Run the test suite from web with pnpm test, followed by pnpm lint and pnpm build. The verification workflow repeats these checks on Windows and Linux.

## Full Chrome in the Browser screen

The existing `/browser` route embeds an authenticated Kasm Workspaces Chrome session. Staff use Chrome inside Alpha to visit sites, upload application files, manage tabs and use the password manager. Ask Alpha still uses the public-page lookup engine. Selecting a source in Ask Alpha or choosing **Continue in full browser** opens that URL in the embedded workspace.

Configure a Chrome workspace on the shop's trusted Kasm server with **Require Authentication**, individual staff accounts, **Persistent Profile Path** per user, **Allow Resume**, and **Allow Dynamic Kasm URL Parameter**. Configure Chrome's password-manager policy and an encrypted persistent volume. Verify the keyring and the password save prompt survive a session restart using a synthetic website login. Configure the workspace's egress and browsing policies for the shop. Kasm controls manual browsing, downloads, transfers and profile isolation.

Set `ALPHA_BROWSER_WORKSPACE_ORIGIN` to the workspace HTTPS origin, `ALPHA_BROWSER_CAST_KEY` to its authenticated casting URL key and `ALPHA_BROWSER_SHOP_ID` to the intended shop UUID in the web deployment. Keep Kasm's session in the current frame. Set the workspace server's framing policy to allow the actual Alpha origin. Prefer sibling domains for Alpha and Kasm so browser cookie restrictions permit the workspace login. Alpha loads the workspace as the default Browser view for eligible staff after their settings load. The unsupplied host leaves the existing page reader and Ask Alpha available. No shared anonymous cast should be used for a persistent staff profile.

Before enabling production, verify two staff profiles cannot access each other's saved logins. Use a test account to exercise application entry, uploads/downloads, a restart, returning from Ask Alpha to the same tab, and the full-screen controls.

[Kasm authenticated casting](https://www.kasmweb.com/docs/latest/guide/casting.html) · [Embedding and cookie setup](https://www.kasmweb.com/docs/latest/how_to/embed_kasm_in_iframe.html)
