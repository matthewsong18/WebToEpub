"use strict";

const fs = require("node:fs/promises");
const { createWriteStream } = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const readline = require("node:readline");
const { parseArgs } = require("node:util");
const { finished } = require("node:stream/promises");

const help = `Usage: webtoepub-explore [--browser chromium|firefox] [--fresh] [options] [URL]

Open a browser with Playwright's recording controls and live network logging.
The default URL is about:blank. State stays under DIR/.devenv/state/.

  --browser NAME     chromium (default, supports MCP) or firefox (manual only)
  --fresh            Use a temporary profile without changing the saved profile
  --no-inspector     Capture traffic without opening the codegen Inspector
  --root DIR         Project directory (default: current working directory)
  --har-filter GLOB  Only capture matching URLs in the HAR
  --help             Show this help

WEBTOEPUB_EXPLORATION_PORT sets Chromium's MCP port (default: 9223).
`;

function monitorNetwork(context, file) {
    const output = createWriteStream(file, { flags: "wx", mode: 0o600 });
    let writeFailed = false;
    output.on("error", (error) => {
        writeFailed = true;
        process.exitCode = 1;
        console.error(`Could not write network log: ${error.message}`);
    });
    const describe = (request) => ({
        timestamp: new Date().toISOString(),
        method: request.method(),
        resourceType: request.resourceType(),
        url: request.url(),
    });
    const record = (entry) => {
        if (!writeFailed) {
            output.write(JSON.stringify(entry) + "\n");
        }
        const label = entry.status === undefined ? entry.event : entry.status;
        console.log(
            `[${label}] ${entry.method} [${entry.resourceType}] ${entry.url}` +
                (entry.error ? ` (${entry.error})` : ""),
        );
    };
    const onRequest = (request) =>
        record({ event: "request", ...describe(request) });
    const onResponse = (response) =>
        record({
            event: "response",
            ...describe(response.request()),
            status: response.status(),
        });
    const onFailure = (request) =>
        record({
            event: "failed",
            ...describe(request),
            error: request.failure()?.errorText,
        });
    context.on("request", onRequest);
    context.on("response", onResponse);
    context.on("requestfailed", onFailure);
    return async () => {
        context.off("request", onRequest);
        context.off("response", onResponse);
        context.off("requestfailed", onFailure);
        output.end();
        try {
            await finished(output);
        } catch {
            process.exitCode = 1;
        }
    };
}

async function checkPort(port) {
    const server = net.createServer();
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", resolve);
    }).catch((error) => {
        throw new Error(
            `Cannot use exploration port ${port}: ${error.message}. ` +
                "Close the other session or set WEBTOEPUB_EXPLORATION_PORT.",
        );
    });
    await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
    );
}

async function main() {
    const { values, positionals } = parseArgs({
        options: {
            browser: { type: "string", default: "chromium" },
            fresh: { type: "boolean", default: false },
            "no-inspector": { type: "boolean", default: false },
            root: { type: "string", default: process.cwd() },
            "har-filter": { type: "string" },
            help: { type: "boolean", default: false },
        },
        allowPositionals: true,
    });
    if (values.help) {
        console.log(help);
        return;
    }
    if (positionals.length > 1) {
        throw new Error(
            "Pass at most one starting URL. Use --help for options.",
        );
    }
    if (!["chromium", "firefox"].includes(values.browser)) {
        throw new Error("--browser must be chromium or firefox.");
    }
    const isChromium = values.browser === "chromium";
    const url = new URL(positionals[0] || "about:blank");
    if (
        !["http:", "https:"].includes(url.protocol) &&
        url.href !== "about:blank"
    ) {
        throw new Error("Use an http:// or https:// URL, or about:blank.");
    }
    let port;
    if (isChromium) {
        port = Number(process.env.WEBTOEPUB_EXPLORATION_PORT || 9223);
        if (!Number.isInteger(port) || port < 1024 || port > 65535) {
            throw new Error(
                "WEBTOEPUB_EXPLORATION_PORT must be an integer from 1024 to 65535.",
            );
        }
        await checkPort(port);
    }

    process.umask(0o077);
    const state = path.resolve(
        values.root,
        ".devenv/state/playwright-exploration",
    );
    const captures = path.join(state, "captures");
    await fs.mkdir(captures, { recursive: true, mode: 0o700 });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const sessionDirectory = await fs.mkdtemp(path.join(captures, `${stamp}-`));
    const profile = values.fresh
        ? await fs.mkdtemp(path.join(state, `fresh-${values.browser}-`))
        : path.join(state, isChromium ? "profile" : "profile-firefox");
    const session = {
        url: url.href,
        browser: values.browser,
        inspector: !values["no-inspector"],
        startedAt: new Date().toISOString(),
        browserUrl: isChromium ? `http://127.0.0.1:${port}` : null,
        profile,
        fresh: values.fresh,
        har: path.join(sessionDirectory, "network.har"),
        networkLog: path.join(sessionDirectory, "network.jsonl"),
        harFilter: values["har-filter"] || null,
        status: "starting",
    };
    const saveSession = () =>
        fs.writeFile(
            path.join(sessionDirectory, "session.json"),
            JSON.stringify(session, null, 2) + "\n",
        );
    await saveSession();

    let context;
    let closing;
    let terminal;
    let stopNetwork;
    const stop = () => {
        if (!closing) {
            closing = context.close();
        }
        return closing;
    };
    const onSignal = () => {
        stop().catch((error) => {
            console.error(`Could not finalize capture: ${error.message}`);
            process.exitCode = 1;
        });
    };

    try {
        const playwright = require(
            process.env.WEBTOEPUB_PLAYWRIGHT_MODULE || "playwright-core",
        );
        context = await playwright[values.browser].launchPersistentContext(
            profile,
            {
                headless: false,
                handleSIGINT: false,
                handleSIGTERM: false,
                viewport: null,
                ...(isChromium
                    ? {
                          channel: "chromium",
                          chromiumSandbox: true,
                          args: [
                              "--remote-debugging-address=127.0.0.1",
                              `--remote-debugging-port=${port}`,
                              "--disable-extensions-except=/home/lux/Projects/WebToEpub/plugin",
                              "--load-extension=/home/lux/Projects/WebToEpub/plugin",
                          ],
                      }
                    : {}),
                recordHar: {
                    path: session.har,
                    mode: "full",
                    content: "embed",
                    urlFilter: values["har-filter"],
                },
            },
        );
        stopNetwork = monitorNetwork(context, session.networkLog);
        let isClosed = false;
        const closed = new Promise((resolve) =>
            context.once("close", () => {
                isClosed = true;
                resolve();
            }),
        );
        process.on("SIGINT", onSignal);
        process.on("SIGTERM", onSignal);
        if (process.stdin.isTTY) {
            // Readline consumes terminal Ctrl+C before Inspector's process-level
            // handler can terminate Chromium without flushing this context's HAR.
            terminal = readline.createInterface({
                input: process.stdin,
                output: process.stdout,
            });
            terminal.on("line", onSignal);
            terminal.on("SIGINT", onSignal);
            terminal.on("close", onSignal);
        }
        session.status = "recording";
        await saveSession();
        console.log(`Captures: ${sessionDirectory}`);
        console.log(
            isChromium
                ? `Shared browser: ${session.browserUrl}`
                : "Firefox manual session (no MCP connection).",
        );
        console.log(`Live requests: ${session.networkLog}`);
        if (!values["no-inspector"]) {
            console.log(
                "Use Record / Pick Locator in the Playwright Inspector. Copy generated code before exiting.",
            );
        }
        console.log(
            "Press Enter or Ctrl+C in this terminal to close the browser and save the HAR.",
        );

        const page = context.pages()[0] || (await context.newPage());
        if (url.href !== "about:blank") {
            try {
                await page.goto(url.href, { waitUntil: "domcontentloaded" });
            } catch (error) {
                if (isClosed || closing) {
                    return;
                }
                console.error(
                    `Navigation did not finish: ${error.message}. You can continue manually.`,
                );
            }
        }
        try {
            // Public custom-codegen API: the user starts recording in Inspector.
            if (!values["no-inspector"]) {
                await page.pause();
            }
        } catch (error) {
            if (!isClosed && !closing) {
                throw error;
            }
        }
        // Resuming Inspector hands control back without ending the browser session.
        await closed;
    } finally {
        process.removeListener("SIGINT", onSignal);
        process.removeListener("SIGTERM", onSignal);
        if (terminal) {
            terminal.removeAllListeners();
            terminal.close();
        }
        try {
            if (context) {
                await stop();
            }
        } finally {
            if (stopNetwork) {
                await stopNetwork();
            }
            session.endedAt = new Date().toISOString();
            session.status = "incomplete";
            try {
                await fs.access(session.har);
                session.status = "saved";
            } catch {
                // Browser termination can prevent Playwright from exporting HAR.
            }
            await saveSession();
            if (values.fresh) {
                await fs.rm(profile, { recursive: true, force: true });
            }
            console.log(`Capture ${session.status}: ${sessionDirectory}`);
        }
    }
}

main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
