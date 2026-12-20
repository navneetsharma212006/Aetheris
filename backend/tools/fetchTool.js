import { lookup } from "node:dns/promises";
import { tool } from "@langchain/core/tools";
import ipaddr from "ipaddr.js";
import ateve from "../config/ateve.js";
import z from "zod";

const isPublicAddress = (address) => {
    const parsedAddress = ipaddr.parse(address);
    if (parsedAddress.kind() === "ipv6" && parsedAddress.isIPv4MappedAddress()) {
        return parsedAddress.toIPv4Address().range() === "unicast";
    }
    return parsedAddress.range() === "unicast";
};

const validatePublicUrl = async (value) => {
    const url = new URL(value);
    const hostname = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();

    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
        throw new Error("Only public HTTP(S) URLs without credentials can be fetched.");
    }

    if (url.port && !((url.protocol === "http:" && url.port === "80") || (url.protocol === "https:" && url.port === "443"))) {
        throw new Error("Only the standard HTTP and HTTPS ports can be fetched.");
    }

    if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local")) {
        throw new Error("Local and private network URLs cannot be fetched.");
    }

    const addresses = ipaddr.isValid(hostname)
        ? [{ address: hostname, family: ipaddr.parse(hostname).kind() === "ipv4" ? 4 : 6 }]
        : await lookup(hostname, { all: true, verbatim: true });

    if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
        throw new Error("Only URLs resolving to public IP addresses can be fetched.");
    }

    const ipv4Address = addresses.find(({ address, family }) => family === 4 && isPublicAddress(address));
    if (!ipv4Address) {
        throw new Error("JavaScript-rendered pages currently require a public IPv4 address.");
    }

    return { url, hostname, ipv4: ipv4Address.address };
};

const fetchRenderedPage = async ({ url, hostname, ipv4 }) => {
    let chromium;
    try {
        ({ chromium } = await import("playwright"));
    } catch {
        throw new Error("JavaScript-rendered page fetching is unavailable in this deployment environment.");
    }

    const browser = await chromium.launch({
        args: [`--host-resolver-rules=MAP ${hostname} ${ipv4},EXCLUDE localhost`],
    });

    try {
        const context = await browser.newContext({ serviceWorkers: "block", acceptDownloads: false });
        await context.route("**/*", async (route) => {
            const requestUrl = new URL(route.request().url());
            const sameOrigin = requestUrl.origin === url.origin;
            const unnecessaryResource = ["font", "image", "media"].includes(route.request().resourceType());

            if (!sameOrigin || unnecessaryResource) {
                await route.abort();
                return;
            }

            await route.continue();
        });

        const page = await context.newPage();
        page.setDefaultNavigationTimeout(20_000);
        await page.goto(url.href, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(1500);

        const title = await page.title();
        const content = (await page.locator("body").innerText()).slice(0, 12_000);
        if (!content.trim()) {
            throw new Error("The page loaded but contained no readable text.");
        }

        return { title, content };
    } finally {
        await browser.close();
    }
};

const fetchTool = tool(
    async ({ url }) => {
        const safeUrl = await validatePublicUrl(url);

        try {
            return await ateve.fetch(url);
        } catch (error) {
            if (error?.code !== "fetch_content_unavailable") {
                throw error;
            }
            return fetchRenderedPage(safeUrl);
        }
    },
    {
        name: "fetch_url",
        description: "Fetch and extract content from a specific public URL, including JavaScript-rendered pages.",
        schema: z.object({
            url: z.string().url().describe("Public HTTP or HTTPS URL to fetch"),
        }),
    }
);

export default fetchTool