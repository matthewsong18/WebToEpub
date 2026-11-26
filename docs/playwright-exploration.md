# Explore sites with Playwright

This is an interactive Linux desktop workflow for parser investigation. You drive
the browser, handle logins and challenges, record navigation and locators, and
capture network responses. With Chromium, the LLM can then use the same browser
session. Firefox is available for manual exploration without MCP.
Parser authors decide what to turn into tests; this does not add monitoring or CI.

Read [site investigation](parsers/site-investigation.md) before inspecting a site.
Playwright and MCP both use browser debugging protocols. Closing the visible
DevTools panel does not make either tool invisible to a site, and this workflow
does not guarantee that a site's challenge can be completed.

## Start exploring

From the repository root:

```bash
just build
nix run .#explore -- https://example.com
```

`just build` builds the extension and, on Linux, both browser tool launchers. It
checks the exploration script's syntax and the launchers' shell syntax. It does
not launch a browser, exercise MCP attachment, or run site tests. The browser
tools use the Playwright library and matching Chromium/Firefox from the same locked
nixpkgs input. No host npm install or browser download command is needed for them.

Playwright opens the site and an Inspector window. Click **Record** in Inspector
to generate actions as you browse. Stop recording and select **Pick Locator** to
inspect elements. Copy the generated code into an author-selected file before
exiting; the custom recorder does not automatically save that code. If initial
navigation times out, you can continue browsing manually.

### Firefox

To explore with Firefox instead:

```bash
nix run .#explore -- --browser firefox https://example.com
```

Firefox uses its own persistent profile (`profile-firefox`), independent of
Chromium's existing profile. `--fresh` also works with Firefox. It does not expose
a Chromium debugging port or attach to Chrome DevTools MCP. The Inspector still
provides Record/Pick Locator controls; the Inspector's UI uses a separate Chromium
window even when the site is running in Firefox.

For manual browsing and traffic capture without opening the recorder:

```bash
nix run .#explore -- --browser firefox --no-inspector https://example.com
```

This skips `page.pause()` and the Inspector, while retaining live network logs
and HAR capture. Firefox is still controlled through Playwright's protocol;
neither mode promises to avoid a site's detector. Do not repeatedly retry a site
that blocks this route; follow the site-investigation guide.

### Network requests and response bodies

Both browsers print requests, response statuses, resource types, and failures in
the terminal as you browse. For example:

```text
[request] GET [fetch] https://example.com/api/chapters
[200] GET [fetch] https://example.com/api/chapters
```

The same metadata is saved continuously to `network.jsonl` in the printed session
directory. It is available while the browser is open. This log does not contain
response bodies; the finalized HAR contains captured bodies and headers. The
`--har-filter` option restricts the HAR only, not the live metadata log.

Network capture starts when the browser opens, including before you start
recording actions. Return to the terminal and press **Enter** (or **Ctrl+C**) to
finalize it.
Closing browser windows or forcibly killing the process can leave an incomplete
capture; the launcher reports whether the HAR was saved.

The launcher prints its session directory under:

```text
.devenv/state/playwright-exploration/captures/<session>/
    session.json
    network.jsonl
    network.har
```

The full HAR includes recorded request/response headers, request data, and
response bodies. `session.json` records the starting URL, profile, connection
address, timestamps, and capture status. The HAR is finalized on context close,
so use the live terminal log (or Chromium MCP) during the session and the HAR for
offline inspection afterward. To inspect the HAR visually, open a blank tab in
your ordinary Firefox, open its Network Monitor, and select **Import HAR** in the
actions menu. This views captured traffic without loading the investigated site
into that tab. See [Firefox's HAR tools](https://firefox-source-docs.mozilla.org/devtools-user/network_monitor/toolbar/index.html).
HAR is captured traffic, not a parsed API schema or a complete DOM
snapshot. Service-worker/cache behavior can affect what is captured.

Capture files and profiles are private local files under the ignored `.devenv/`
directory. They can contain login credentials, cookies, and private content.
Sanitize any evidence before sharing it or adding it to the repository.

The browser retains a dedicated profile between sessions. To start clean without
changing that saved profile:

```bash
nix run .#explore -- --fresh https://example.com
```

The temporary profile is removed on graceful shutdown; captures remain. Only one
session per browser can use its persistent profile at a time. Chromium also
requires its connection port to be free; Firefox does not use that port. To restrict HAR
recording, pass a Playwright URL glob, for example:

```bash
nix run .#explore -- --har-filter 'https://example.com/**' https://example.com
```

This filter also excludes API requests on other origins. Omit it when discovering
which API host the site uses. Use `--root /absolute/checkout` when launching outside
the repository; otherwise local state is stored relative to the current directory.

## Hand the same browser to the LLM

This section applies to Chromium. Firefox sessions are manual only.

Enter `devenv shell` to generate the updated project-local MCP configuration,
then restart your MCP client to load it. This adds `webtoepub_exploration`
alongside the existing `webtoepub_browser` server.

The MCP connection reuses the existing pinned `npx chrome-devtools-mcp@1.12.0`
launcher. Its npm download/cache behavior is unchanged; the Playwright tools
themselves are built entirely by Nix. See the existing DevTools setup guide for
that MCP packaging limitation.

1. Start `nix run .#explore -- <URL>` and complete any manual steps.
2. Stop recording/picking locators and click **Resume** in Inspector before agent
   control. Resuming does not close the exploration browser or stop HAR capture.
3. Ask the agent to use **webtoepub_exploration**, call `list_pages`, and select
   your current tab. It must use that server to retain the current page and login.
4. Alternate manual and agent control; avoid both issuing actions simultaneously.
5. Copy any recorded code, then use **Enter** in the launcher's terminal to save
   the HAR and end the session.

The exploration server attaches to `http://127.0.0.1:9223`. It never launches a
replacement browser. Calling its tools before the explorer is running reports a
connection error; start the explorer and retry. The Inspector is a separate UI
window, while MCP attaches to the actual site browser.

The existing `webtoepub_browser` still launches its own agent browser and profile;
it does not share the exploration session. Its setup and extension-loading
workflow remain in [the DevTools setup guide](chrome-devtools-setup.md). The
explorer does not automatically install WebToEpub; use the exploration server's
extension tools if you also want to investigate the built extension.

For a different port, set `WEBTOEPUB_EXPLORATION_PORT` in both the explorer's
environment and the MCP client's environment before starting them. The port is
loopback-only, but local processes can control that dedicated browser through it.

## Standalone Playwright commands

The flake also exposes the Playwright browser CLI:

```bash
nix run .#playwright -- codegen --channel chromium https://example.com
nix run .#playwright -- codegen --browser firefox https://example.com
```

This starts an independent codegen browser, without the shared-session launcher
or its automatic HAR capture. Inside devenv, `webtoepub-explore` and `playwright`
are available directly. This browser CLI supplies codegen/open and related browser
commands; it does not supply the Playwright Test runner. The repo's
`@playwright/test` dependency remains available for authors designing tests.
The browser bundle includes full Chromium and Playwright's Firefox. Use
`--channel chromium` or `--browser firefox` for standalone codegen; WebKit and
Chromium's separate headless shell are not included.

## Verification status and references

The repository's validation policy is `just build`. A passing build establishes
packaging/linting and launcher syntax checks. The combined Inspector, HAR, and
MCP handoff, and Firefox exploration, still need manual desktop confirmation;
they have not been verified by the build. A successful challenge or chapter extraction must be reported from
actual observations separately.

- [Playwright custom codegen setup](https://playwright.dev/docs/codegen#record-using-custom-setup)
- [HAR recording](https://playwright.dev/docs/api/class-browser#browser-new-context-option-record-har)
- [Connecting Chrome DevTools MCP to a running browser](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/advanced-usage.md#connecting-to-a-running-chrome-instance)
