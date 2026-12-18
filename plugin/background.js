const backgroundInstance = crypto.randomUUID();
let heartbeatCount = 0;
const seriesParsers = new Map();

browser.runtime.onMessageExternal.addListener((message, sender) => {
    switch (message?.operation) {
        case "testHeartbeat":
            if (message?.operation !== "testHeartbeat") return;

            return Promise.resolve({
                backgroundInstance,
                heartbeatCount: ++heartbeatCount,
                senderId: sender.id,
            });
        case "getChapters": {
            return getChapters(message.url).then((results) => ({
                metaData: results.metaData,
                chapters: results.chapters,
                rateLimitMs: results.rateLimitMs,
            }));
        }
        case "getChapter": {
            return getChapter(message.chapterUrl, message.tocUrl).then(
                (chapterContent) => ({
                    content: chapterContent,
                }),
            );
        }
        default:
            return Promise.reject("Unrecognized operation");
    }
});

async function getSeriesParser(tocUrl, { refresh = false } = {}) {
    const cached = seriesParsers.get(tocUrl);
    if (cached && !refresh) return cached;

    const pending = initializeSeriesParser(tocUrl);
    seriesParsers.set(tocUrl, pending);

    try {
        return await pending;
    } catch (error) {
        if (seriesParsers.get(tocUrl) === pending) {
            seriesParsers.delete(tocUrl);
        }
        throw error;
    }
}

async function initializeSeriesParser(tocUrl) {
    const parser = parserFactory.fetchByUrl(tocUrl);
    if (!parser) {
        throw new Error(`No parser available for ${tocUrl}`);
    }

    const disabledReason = parser.disabled();
    if (disabledReason != null) {
        throw new Error(disabledReason);
    }

    const { responseXML: dom } = await HttpClient.wrapFetch(tocUrl);
    if (!dom) {
        throw new Error(`Could not parse the TOC page: ${tocUrl}`);
    }

    util.setBaseTag(tocUrl, dom);
    parser.state.firstPageDom = dom;
    parser.state.chapterListUrl = tocUrl;

    return { parser, dom };
}

async function getChapters(tocUrl) {
    const { parser, dom } = await getSeriesParser(tocUrl, { refresh: true });
    await parser.loadEpubMetaInfo(dom);
    const metaData = parser.getEpubMetaInfo(dom, true);

    const discovered = await parser.getChapterUrls(dom, {
        showTocProgress() {},
    });
    const chapters = parser.cleanWebPageUrls(discovered).map((chapter) => ({
        url: chapter.sourceUrl,
        title: chapter.title?.trim(),
    }));

    const rateLimitMs = parser.minimumThrottle;

    return { metaData, chapters, rateLimitMs };
}

async function getChapter(chapterUrl, tocUrl) {
    const { parser } = await getSeriesParser(tocUrl);
    const chapterDom = await parser.fetchChapter(chapterUrl);

    parser.preprocessRawDom(chapterDom);
    const content = parser.findContent(chapterDom);
    if (!content) {
        throw new Error(`Could not find chapter content at ${chapterUrl}`);
    }

    return content.outerHTML;
}
