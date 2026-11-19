/*
  Use this template to teach WebToEpub how to read one site.

  Start with four methods: getChapterUrls, findContent, extractTitleImpl,
  and extractAuthor. They tell WebToEpub where the chapters are, which part
  of each page is the story, and what the book is called and who wrote it.

  WebToEpub lists the chapters, lets the reader choose, then downloads and
  cleans the selected chapters to make an EPUB. It calls these methods for
  you. Add the optional methods below only when your site needs them.

  In the examples, dom is a web page represented as a Document. Use
  querySelector to find an element on that page. Replace the sample selectors
  with ones that match your site. Where a method shows several alternatives,
  choose one rather than copying them all.
*/
"use strict";

// Choose how WebToEpub recognizes your site. A hostname is usually enough.
// Use a rule if the URL or page contents are needed to recognize it.
/*
// Use this function if site's host name is sufficient.  
// i.e. All pages are on same site, and use same format.
parserFactory.register("template.org", () => new TemplateParser());

// Use this function if site's URL is sufficient
parserFactory.registerUrlRule(
    url => TemplateParser.urlMeetsSelectionCriteria(url), 
    () => new TemplateParser()
);

// Use this if pages are on multiple sites, or host name isn't unique
parserFactory.registerRule(
    function(url, dom) {
        return TemplateParser.urlMeetsSelectionCriteria(url) ||
            TemplateParser.domMeetsSelectionCritera(dom); 
    }, 
    () => new TemplateParser()
);
*/

class TemplateParser extends Parser {
    // eslint-disable-line no-unused-vars
    constructor() {
        super();
        // Give the site time between requests to avoid being blocked.
        // This delay is in milliseconds. Keep chapter downloads one at a time.
        // Before extra requests you make yourself, await this.rateLimitDelay().
        this.minimumThrottle = 3000;
    }

    /**
     * A chapter shown in the download list so readers can choose what to fetch.
     *
     * @typedef {object} ChapterEntry
     * @property {string} sourceUrl - URL used to fetch the chapter.
     * @property {string} title - Chapter title shown in the chapter list.
     * @property {boolean} [isIncludeable] - Defaults to true. Set to false for
     *   locked, unreleased, or non-story entries to leave them unchecked by
     *   default. Readers can still select them manually.
     */

    /**
     * Builds the chapter list readers use to choose what to download.
     * Return all chapters in reading order. If the list spans several pages,
     * use one of the pagination helpers below to collect the rest.
     *
     * @param {Document} dom - The initial story or table-of-contents page.
     * @param {ChapterUrlsUI} chapterUrlsUI - Reports progress while collecting
     *   chapters from additional pages.
     *
     * @returns {Promise<ChapterEntry[]>} Chapters available for selection.
     */
    /* async getChapterUrls(dom, chapterUrlsUI) {
        // Usually the page has a container of chapter links. This helper turns
        // those links into chapter entries with a sourceUrl and title.
        let menu = dom.querySelector("div.su-tabs-panes");
        return util.hyperlinksToChapterList(menu);

        // Or select the chapter links directly.
        return [...dom.querySelectorAll("li.wp-manga-chapter.free-chap a")].map(
            (a) => util.hyperLinkToChapter(a),
        );

        // If the chapter list has a "next page" link, follow it until it ends.
        // Write these two helpers for your site:
        // chaptersFromDom(pageDom) returns that page's ChapterEntry array.
        // nextTocPageUrl(pageDom) returns the next page URL, or null to stop.
        return await this.walkTocPages(
            dom,
            TemplateParser.chaptersFromDom,
            TemplateParser.nextTocPageUrl,
            chapterUrlsUI,
        );

        // If you can list all remaining chapter-list pages at once, use this
        // instead. Write helpers to extract each page's entries and find the
        // remaining page URLs. Exclude the initial page to avoid duplicates.
        let tocPage1chapters = TemplateParser.extractPartialChapterList(dom);
        let urlsOfTocPages = TemplateParser.getUrlsOfTocPages(dom);
        return await this.getChaptersFromAllTocPages(
            tocPage1chapters,
            TemplateParser.extractPartialChapterList,
            urlsOfTocPages,
            chapterUrlsUI,
        );

    } */

    /**
     * Selects the story container so the EPUB includes chapter text without
     * the surrounding page. Implement this for the site's chapter layout.
     *
     * @param {Document} dom - The page to search for story content.
     * @returns {Element|null} The story container, or null if it cannot be
     *   found. Missing content causes chapter collection to fail.
     */
    /* findContent(dom) {
         return dom.querySelector("article");
    
         // For a page built with Parser.makeEmptyDocForContent in fetchChapter,
         // use this instead.
         return Parser.findConstructedContent(dom);
     } */

    /**
     * Names the book in the EPUB and popup. Select the story title, not the
     * title of an individual chapter.
     *
     * @param {Document} dom - The initial story page.
     * @returns {string|Element|null} The story title, or null to use the base
     *   parser's title fallback.
     */
    /* extractTitleImpl(dom) {
        return dom.querySelector("h1");
    } */

    /**
     * Credits the author in the EPUB and popup. If the author cannot be found,
     * use super.extractAuthor(dom) to return "<unknown>".
     *
     * @param {Document} dom - The initial story page.
     * @returns {string} The author name.
     */
    /* extractAuthor(dom) {
        let authorLabel = dom.querySelector(".meta span a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    } */

    /**
     * Tells ebook readers which language the story uses. Only override when
     * the page's language settings are missing or wrong. The default checks
     * page metadata and falls back to English ("en").
     *
     * @param {Document} dom - The initial story page.
     * @returns {string} The language code, for example "en".
     */
    /* extractLanguage(dom) {
        return dom.querySelector("html").getAttribute("lang") ?? super.extractLanguage(dom);
    } */

    /**
     * Use this when book details need a separate request, such as an API call.
     * Store the results on this parser so methods such as extractSubject can
     * read them. WebToEpub waits for this method before asking for book details.
     *
     * @param {Document} dom - The initial story page.
     * @returns {Promise<void>} Resolves when metadata is ready. No return value
     *   is needed.
     */
    /* async loadEpubMetaInfo(dom) {
        let data = (await HttpClient.fetchJson(api)).json;
        this.subject = data.subject;
        // extractSubject can now return this.subject.
    } */

    /**
     * Supplies genres or tags for the EPUB subject metadata. Override when
     * the site provides these details. The default is an empty string.
     *
     * @param {Document} dom - The initial story page.
     * @returns {string} Genres or tags, for example "Fantasy, Adventure".
     */
    /* extractSubject(dom) {
        let tags = [...dom.querySelectorAll("[property='genre']")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    } */

    /**
     * Supplies the story synopsis for EPUB metadata. Override to select a
     * specific synopsis. By default, the base parser uses text from the
     * information-page elements, or an empty string if none are supplied.
     *
     * @param {Document} dom - The initial story page.
     * @returns {string} The story description.
     */
    /* extractDescription(dom) {
        return dom
            .querySelector("div [property='description']")
            .textContent.trim();
    } */

    /**
     * Names the publisher in the EPUB. Only override if the site's name or
     * hostname, used by default, is not the publisher you want to credit.
     *
     * @param {Document} dom - The initial story page.
     * @returns {string} The publisher name.
     */
    /* extractPublisher(dom) {
        return "site_name";
    } */

    /**
     * A downloaded chapter, including its page and chapter-list details.
     *
     * @typedef {object} FetchedChapter
     * @property {string} sourceUrl - URL used to fetch the chapter.
     * @property {string} title - Chapter title from the chapter list.
     * @property {boolean} isIncludeable - Whether the chapter is selected for
     *   download.
     * @property {Parser} parser - Parser assigned to this chapter.
     * @property {Document} rawDom - Full parsed chapter page after
     *   preprocessing.
     */

    /**
     * Use this for changes that need both the story text and chapter details,
     * such as adding a note based on the chapter's URL. Runs before EPUB cleanup.
     * For removing ads, use removeUnwantedElementsFromContentElement instead.
     *
     * @param {FetchedChapter} chapter - Chapter record and full page DOM.
     * @param {Element|null} content - Story element selected by findContent.
     * @returns {void}
     */
    /* customRawDomToContentStep(chapter, content) {
        // for example of this, refer to LnmtlParser
    } */

    /**
     * Removes ads, navigation, or other site-specific elements from the story
     * container in place. Override when standard cleanup leaves unwanted
     * content. Call super to preserve the base parser's cleanup.
     *
     * @param {Element} element - The story container.
     * @returns {void}
     */
    /*
    removeUnwantedElementsFromContentElement(element) {
        util.removeChildElementsMatchingSelector(element, "button");
        super.removeUnwantedElementsFromContentElement(element);
    }
    */

    /**
     * Supplies a chapter heading to include in the EPUB when it sits outside
     * the story container. The base parser adds it unless it is already present.
     *
     * @param {Document} dom - The parsed chapter page.
     * @returns {string|Element|null} The chapter heading, or null if absent.
     */
    /*
    findChapterTitle(dom) {
        return dom.querySelector("h3.dashhead-title");
    }
    */

    /**
     * Chooses the wrapper to remove with a next or previous chapter link.
     * Override when removing only the link leaves navigation text or an empty
     * wrapper behind. Without this hook, only the link itself is removed.
     *
     * @param {HTMLAnchorElement} link - The chapter navigation link.
     * @returns {Element} The link or its outermost removable wrapper.
     */
    /*
    findParentNodeOfChapterLinkToRemoveAt(link) {
        // For a link inside <p><strong>...</strong></p>, remove the whole <p>.
        let toRemove = util.moveIfParent(link, "strong");
        return util.moveIfParent(toRemove, "p");    
    }
    */

    /**
     * Supplies a cover image from the initial page. Override when the cover
     * is elsewhere on the page. Keep the default implementation when the cover
     * is the first image in the story container.
     *
     * @param {Document} dom - The initial story page.
     * @returns {string|null} An absolute cover URL, or null if absent.
     */
    /*
    findCoverImageUrl(dom) {
        return util.getFirstImgSrc(dom, "div.td-ss-main-sidebar");
    }
    */

    /**
     * Gets a chapter page. Usually WebToEpub already does this for you.
     * Override if the story loads through JavaScript, comes from an API, or
     * spans several pages. Return a Document that findContent can read.
     *
     * @param {string} url The chapter url
     * @returns {Promise<Document>}
     */
    /* async fetchChapter(url) {
         // For an HTML page, use HttpClient. Passing this parser enables the
         // challenge-page checks described in isCustomError below.
         let options = { parser: this };
         return (await HttpClient.wrapFetch(url, options)).responseXML;
    
         // If the story only appears after JavaScript runs and no API is
         // available, open it in a tab and capture the loaded page instead.
         // Add this.tabLoader = new ChapterTabLoader() to the constructor.
         // See LunarxParser for waiting until the story is ready to capture.
         const document = await this.tabLoader.openChapterInTab(new URL(url));
    
         const chapterHtml = document.querySelector(CONTENT_SELECTOR).innerHTML;
    
         // Put the story in a fresh page so the usual EPUB cleanup can use it.
         // This also works for HTML received from an API. Use
         // Parser.findConstructedContent in findContent to read this page.
         const chapter = Parser.makeEmptyDocForContent(url);
         util.moveChildElements(
             util.sanitize(chapterHtml).body,
             chapter.content,
         );
         return chapter.dom;
     } */

    /**
     * Spots pages that ask the reader to solve a challenge instead of showing
     * the story. Use this so the challenge is reported rather than saved as a
     * chapter. Pass { parser: this } to HttpClient.wrapFetch to enable it, and
     * implement setCustomErrorResponse below to describe the problem.
     *
     * @param {{responseXML: Document}} response - The parsed HTTP response.
     * @returns {boolean} Whether the document is a challenge page.
     */
    /*
    // return true if response is a challenge response
    isCustom200Error(response) {
        return (response.responseXML.title == "Just a moment...");
    }

    // what to do if encounter challenge
    setCustom200ErrorResponse(url, wrapOptions) {
        let newresp = {};
        newresp.url = url;
        newresp.wrapOptions = wrapOptions;
        newresp.response = {};
        newresp.response.url = this.RestToUrl(checkedresponse.response.url);
        newresp.response.status = 403;
        return newresp;
    }
    */

    // Optional, supply these if site can send challenge pages for some chapters with a wrong HTTP status
    /*
    // return true if response is a 503 HTTP response instead of 403
    isCustomHTTPError(response) {  // eslint-disable-line no-unused-vars
        return (response.status == 503);
    }

    setCustomHTTPErrorResponse(url, wrapOptions, checkedresponse) {
    */

    /**
     * Tells WebToEpub how to handle a page flagged by isCustomError.
     * Return status 403 for a challenge so the reader can open the page and
     * retry. This reports the challenge, it does not solve it automatically.
     *
     * @param {string} url - The requested chapter URL.
     * @param {object} wrapOptions - Options supplied to HttpClient.wrapFetch.
     * @param {{response: Response}} checkedresponse - The response that triggered the hook.
     * @returns {{url: string, wrapOptions: object, response: {url: string, status: number, retryDelay?: number[]}, errorMessage?: string}} Error details for the handler.
     */
    /*
    setCustomErrorResponse(url, wrapOptions, checkedresponse) {
        let newresp = {};
        newresp.url = url;
        newresp.wrapOptions = wrapOptions;
        newresp.response = {};
        newresp.response.url = checkedresponse.response.url;
        newresp.response.status = 403;
        return newresp;
    }
    */

    /**
     * Fixes the page before WebToEpub looks for the story and its images.
     * Use this if the site's layout needs rearranging for findContent to work.
     * Change the supplied document directly.
     *
     * @param {Document} webPageDom - The fetched chapter document.
     * @returns {void}
     */
    /*
    preprocessRawDom(webPageDom) {
    }
    */

    /**
     * Use this for setup that depends on the reader's final settings in
     * this.userPreferences. Runs after Pack EPUB is clicked, before downloads.
     * Keep it synchronous, since WebToEpub does not wait for promises here.
     *
     * @returns {void}
     */
    /*
    onStartCollecting() {
    }
    */

    /**
     * Preserves story details such as a synopsis or tags on the EPUB's
     * information page. Implement to select elements from the initial page.
     * The base parser sanitizes copies, leaving the original elements intact.
     * These elements also supply the default description metadata.
     *
     * @param {Document} dom - The initial story page.
     * @returns {Element[]} The elements to copy.
     */
    /*
    getInformationEpubItemChildNodes(dom) {
        return [...dom.querySelectorAll("div.novel-details")];
    }
    */

    /**
     * Removes unwanted site elements from information-page copies before they
     * are added to the EPUB. Override when sanitizing alone leaves unwanted
     * content. Edit the copy in place. The return value is ignored.
     *
     * @param {Element} node - A sanitized copy of a selected element.
     * @returns {void}
     */
    /*
    cleanInformationNode(node) {
        util.removeChildElementsMatchingSelector(node, "button");
    }
    */
}
