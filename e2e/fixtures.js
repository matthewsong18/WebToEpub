import { resolve } from "node:path";
import { test as base, chromium, expect } from "@playwright/test";

const test = base.extend({
    context: async ({ headless }, use) => {
        const extensionPath = resolve(__dirname, "../plugin");
        const context = await chromium.launchPersistentContext("", {
            channel: "chromium",
            headless,
            args: [
                `--disable-extensions-except=${extensionPath}`,
                `--load-extension=${extensionPath}`,
            ],
        });

        try {
            await use(context);
        } finally {
            await context.close();
        }
    },
});

export default { test, expect };
