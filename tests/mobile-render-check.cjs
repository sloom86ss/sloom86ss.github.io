const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require("playwright");

(async () => {
  const outDir = path.join(process.cwd(), "artifacts");
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    ...devices["Pixel 7"],
    viewport: { width: 393, height: 873 },
    screen: { width: 393, height: 873 },
    deviceScaleFactor: 2.625,
    isMobile: true,
    hasTouch: true,
    locale: "ar-OM",
    timezoneId: "Asia/Muscat",
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  // Test the diagnostic-branch archive script against the published HTML without publishing changes.
  const archiveScript = fs.readFileSync(path.join(process.cwd(), "assets", "scorebat-archive.js"), "utf8");
  const archiveCss = fs.readFileSync(path.join(process.cwd(), "assets", "scorebat-archive.css"), "utf8");
  await page.route("**/assets/scorebat-archive.js*", route => route.fulfill({
    status: 200,
    contentType: "application/javascript; charset=utf-8",
    body: archiveScript
  }));
  await page.route("**/assets/scorebat-archive.css*", route => route.fulfill({
    status: 200,
    contentType: "text/css; charset=utf-8",
    body: archiveCss
  }));
  // Force the test tab to the intended phone CSS viewport after context creation.
  await page.setViewportSize({ width: 393, height: 873 });
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];

  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("requestfailed", request => {
    failedRequests.push({
      url: request.url(),
      error: request.failure()?.errorText || "unknown"
    });
  });

  const report = {
    target: process.env.SLOOM_URL || "https://sloom86ss.github.io/",
    startedAt: new Date().toISOString(),
    navigation: null,
    after15Seconds: null,
    pageErrors,
    consoleErrors,
    failedRequests
  };

  try {
    const response = await page.goto(report.target, {
      waitUntil: "domcontentloaded",
      timeout: 45000
    });
    report.navigation = {
      status: response ? response.status() : null,
      finalUrl: page.url(),
      title: await page.title()
    };

    const checkpoints = [];
    for (const second of [5, 10, 15]) {
      await page.waitForTimeout(second === 5 ? 5000 : 5000);
      checkpoints.push(await page.evaluate(() => ({
        second: Math.round(performance.now() / 1000),
        url: location.href,
        readyState: document.readyState,
        visibilityState: document.visibilityState,
        height: document.documentElement.scrollHeight,
        bodyOpacity: getComputedStyle(document.body).opacity,
        bodyVisibility: getComputedStyle(document.body).visibility
      })));
    }

    report.after15Seconds = await page.evaluate(() => {
      const body = document.body;
      const main = document.querySelector("main, #app, .wrap");
      const style = body ? getComputedStyle(body) : null;
      const rect = main?.getBoundingClientRect();
      const visible = el => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return s.display !== "none" && s.visibility !== "hidden" &&
          Number(s.opacity) > 0 && r.width > 0 && r.height > 0;
      };
      const candidates = [...document.querySelectorAll(
        "header, nav, main, main > *, section, article, [id]"
      )];
      const visibleElements = candidates.filter(visible).slice(0, 60).map(el => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return {
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          className: typeof el.className === "string" ? el.className.slice(0, 120) : null,
          textLength: (el.innerText || "").trim().length,
          textPreview: (el.innerText || "").trim().slice(0, 100),
          top: Math.round(r.top + scrollY),
          height: Math.round(r.height),
          display: s.display,
          visibility: s.visibility,
          opacity: s.opacity,
          color: s.color,
          backgroundColor: s.backgroundColor
        };
      });
      const viewportWidth = visualViewport?.width || document.documentElement.clientWidth || innerWidth;
      const overflowElements = [...document.querySelectorAll("body *")]
        .map(el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return {
            tag: el.tagName.toLowerCase(),
            id: el.id || null,
            className: typeof el.className === "string" ? el.className.slice(0, 140) : null,
            left: Math.round(r.left),
            right: Math.round(r.right),
            width: Math.round(r.width),
            scrollWidth: el.scrollWidth,
            minWidth: s.minWidth,
            position: s.position,
            transform: s.transform,
            overflowX: s.overflowX,
            text: (el.innerText || "").trim().slice(0, 90)
          };
        })
        .filter(x => x.width > viewportWidth + 2 || x.right > viewportWidth + 2 || x.left < -2)
        .sort((a, b) => Math.max(b.right - viewportWidth, -b.left, b.width - viewportWidth) -
                        Math.max(a.right - viewportWidth, -a.left, a.width - viewportWidth))
        .slice(0, 35);
      const viewportText = [...document.querySelectorAll("body *")]
        .filter(el => {
          const r = el.getBoundingClientRect();
          return r.bottom > 0 && r.top < innerHeight && visible(el) &&
            el.children.length === 0 && (el.innerText || el.textContent || "").trim();
        })
        .map(el => (el.innerText || el.textContent || "").trim())
        .join(" ").slice(0, 5000);
      return {
        url: location.href,
        readyState: document.readyState,
        visibilityState: document.visibilityState,
        viewport: { width: innerWidth, height: innerHeight, clientWidth: document.documentElement.clientWidth, clientHeight: document.documentElement.clientHeight, screenWidth: screen.width, screenHeight: screen.height, visualWidth: visualViewport?.width ?? null, visualHeight: visualViewport?.height ?? null, devicePixelRatio, scrollX, scrollY, scrollWidth: document.documentElement.scrollWidth, bodyWidth: body?.getBoundingClientRect().width ?? null, htmlWidth: document.documentElement.getBoundingClientRect().width, htmlZoom: getComputedStyle(document.documentElement).zoom, bodyZoom: body ? getComputedStyle(body).zoom : null, textLength: viewportText.length, textPreview: viewportText.slice(0, 800) },
        rootMetrics: { htmlScrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: body?.scrollWidth ?? null, bodyClientWidth: body?.clientWidth ?? null, bodyRect: body ? {left: Math.round(body.getBoundingClientRect().left), right: Math.round(body.getBoundingClientRect().right), width: Math.round(body.getBoundingClientRect().width)} : null, rootChildren: [...document.documentElement.children].map(el => { const r=el.getBoundingClientRect(); return {tag:el.tagName,id:el.id||null,className:typeof el.className==="string"?el.className.slice(0,120):null,left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),scrollWidth:el.scrollWidth}; }) },
        mainOverflowElements: (() => {
          const root = document.querySelector("#home, main, .wrap");
          if (!root) return [];
          return [...root.querySelectorAll("*")].map(el => {
            const r = el.getBoundingClientRect(), s = getComputedStyle(el);
            return {
              tag: el.tagName.toLowerCase(), id: el.id || null,
              className: typeof el.className === "string" ? el.className.slice(0, 120) : null,
              left: Math.round(r.left), right: Math.round(r.right),
              width: Math.round(r.width), clientWidth: el.clientWidth,
              scrollWidth: el.scrollWidth, height: Math.round(r.height),
              position: s.position, whiteSpace: s.whiteSpace,
              overflowX: s.overflowX, transform: s.transform,
              text: (el.innerText || "").trim().slice(0, 100)
            };
          }).filter(x => x.scrollWidth > x.clientWidth + 4 || x.width > viewportWidth + 4 || x.right > viewportWidth + 4)
            .sort((a,b) => (b.scrollWidth-b.clientWidth) - (a.scrollWidth-a.clientWidth))
            .slice(0, 40);
        })(),
        overflowElements,
        viewportMeta: document.querySelector("meta[name=viewport]")?.content || null,
        bodyTextLength: body?.innerText?.trim().length || 0,
        bodyDisplay: style?.display || null,
        bodyVisibility: style?.visibility || null,
        bodyOpacity: style?.opacity || null,
        documentHeight: document.documentElement.scrollHeight,
        mainFound: Boolean(main),
        mainVisible: Boolean(rect && rect.width > 0 && rect.height > 0),
        mainTextLength: main?.innerText?.trim().length || 0,
        visibleElements
      };
    });
    report.checkpoints = checkpoints;
    report.extendedStability = [];
    for (const waitMs of [5000, 5000, 5000, 15000]) {
      await page.waitForTimeout(waitMs);
      report.extendedStability.push(await page.evaluate(() => ({
        elapsedSeconds: Math.round(performance.now() / 1000),
        readyState: document.readyState,
        visibility: document.visibilityState,
        bodyTextLength: document.body?.innerText?.trim().length || 0,
        bodyOpacity: getComputedStyle(document.body).opacity,
        bodyVisibility: getComputedStyle(document.body).visibility,
        htmlScrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        visualViewportWidth: visualViewport?.width ?? null,
        serviceWorkerControlled: Boolean(navigator.serviceWorker?.controller),
        iframeCount: document.querySelectorAll("iframe").length,
        iframes: [...document.querySelectorAll("iframe")].slice(0, 5).map(frame => {
          const r = frame.getBoundingClientRect();
          return {src: frame.src.slice(0, 180), width: Math.round(r.width), height: Math.round(r.height), visibility: getComputedStyle(frame).visibility};
        }),
        mainVisible: (() => { const e=document.querySelector("main,.wrap,#home"); if(!e)return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=="hidden"; })()
      })));
    }
    await page.screenshot({ path: path.join(outDir, "sloom-mobile-45-second-check.png"), fullPage: false });

    // Isolate the oversized ticker without changing the published site.
    report.tickerIsolation = await page.evaluate(() => {
      const ticker = document.querySelector("#newsTicker");
      const track = document.querySelector("#tickerTrack");
      const before = {
        scrollX,
        htmlScrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        tickerTrackWidth: track?.getBoundingClientRect().width ?? null,
        bodyRectLeft: Math.round(document.body.getBoundingClientRect().left)
      };
      if (ticker) ticker.style.setProperty("display", "none", "important");
      window.scrollTo(0, 0);
      const hidden = {
        scrollX,
        htmlScrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        bodyRectLeft: Math.round(document.body.getBoundingClientRect().left),
        bodyTextLength: document.body.innerText.trim().length
      };
      if (ticker) ticker.style.removeProperty("display");
      if (track) {
        track.style.setProperty("animation", "none", "important");
        track.style.setProperty("transform", "none", "important");
      }
      window.scrollTo(0, 0);
      const animationDisabled = {
        scrollX,
        htmlScrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        tickerTrackWidth: track?.getBoundingClientRect().width ?? null,
        bodyRectLeft: Math.round(document.body.getBoundingClientRect().left)
      };
      return { before, tickerHidden: hidden, tickerAnimationDisabled: animationDisabled,
        serviceWorkerControlled: Boolean(navigator.serviceWorker?.controller),
        serviceWorkerControllerUrl: navigator.serviceWorker?.controller?.scriptURL ?? null };
    });

    // Experimental, test-only containment for the overflowing news ticker.
    await page.addStyleTag({ content: `
      #newsTicker {
        display: flex !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        overflow: hidden !important;
        contain: layout paint !important;
        position: relative !important;
      }
      #newsTicker .ticker-window {
        flex: 1 1 0% !important;
        width: 0 !important;
        min-width: 0 !important;
        max-width: 100% !important;
        overflow: hidden !important;
        contain: paint !important;
        position: relative !important;
      }
    ` });
    report.rootOverflowContainmentTest = await page.evaluate(() => {
      document.documentElement.style.setProperty("overflow-x", "hidden", "important");
      document.body.style.setProperty("overflow-x", "hidden", "important");
      document.documentElement.style.setProperty("max-width", "100vw", "important");
      document.body.style.setProperty("max-width", "100vw", "important");
      window.scrollTo(0, 0);
      const bodyRect = document.body.getBoundingClientRect();
      return {
        innerWidth,
        visualWidth: visualViewport?.width ?? null,
        clientWidth: document.documentElement.clientWidth,
        htmlScrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        scrollX,
        bodyRect: {left: Math.round(bodyRect.left), right: Math.round(bodyRect.right), width: Math.round(bodyRect.width)},
        tickerTrackWidth: document.querySelector("#tickerTrack")?.getBoundingClientRect().width ?? null,
        htmlOverflowX: getComputedStyle(document.documentElement).overflowX,
        bodyOverflowX: getComputedStyle(document.body).overflowX
      };
    });
    await page.screenshot({ path: path.join(outDir, "sloom-mobile-root-overflow-test.png"), fullPage: false });

    report.tickerContainmentTest = await page.evaluate(() => ({
      viewportWidth: visualViewport?.width ?? innerWidth,
      clientWidth: document.documentElement.clientWidth,
      htmlScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      bodyRect: (() => { const r=document.body.getBoundingClientRect(); return {left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width)}; })(),
      tickerRect: (() => { const r=document.querySelector("#newsTicker")?.getBoundingClientRect(); return r ? {left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width)} : null; })(),
      tickerTrackWidth: document.querySelector("#tickerTrack")?.getBoundingClientRect().width ?? null
    }));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(outDir, "sloom-mobile-ticker-containment-test.png"), fullPage: false });

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(outDir, "sloom-mobile-viewport.png"),
      fullPage: false
    });
    await page.screenshot({
      path: path.join(outDir, "sloom-mobile-fullpage.png"),
      fullPage: true
    });

    const state = report.after15Seconds;
    const failures = [];
    if (!report.navigation || report.navigation.status >= 400) {
      failures.push("Navigation returned an HTTP error.");
    }
    if (state.bodyTextLength < 80 || state.documentHeight < 300) {
      failures.push("Page content appears blank or too small after 15 seconds.");
    }
    if (state.bodyDisplay === "none" || state.bodyVisibility === "hidden" || state.bodyOpacity === "0") {
      failures.push("The document body is hidden.");
    }
    if (state.viewport.clientWidth !== 393 || state.viewport.clientHeight !== 873 || state.viewport.visualWidth !== 393 || state.viewport.visualHeight !== 873) {
      failures.push("The emulated mobile visual/layout viewport is not 393x873 CSS pixels.");
    }
    if (state.viewport.textLength < 20) {
      failures.push("The initial mobile viewport contains almost no visible text.");
    }
    if (pageErrors.length) failures.push("Uncaught JavaScript page errors occurred.");

    // Compare a clean mobile context with Service Workers blocked.
    const cleanContext = await browser.newContext({
      ...devices["Pixel 7"],
      viewport: { width: 393, height: 873 },
      screen: { width: 393, height: 873 },
      deviceScaleFactor: 2.625,
      isMobile: true,
      hasTouch: true,
      locale: "ar-OM",
      timezoneId: "Asia/Muscat",
      reducedMotion: "reduce",
      serviceWorkers: "block"
    });
    const cleanPage = await cleanContext.newPage();
    await cleanPage.route("**/assets/scorebat-archive.js*", route => route.fulfill({
      status: 200,
      contentType: "application/javascript; charset=utf-8",
      body: archiveScript
    }));
    await cleanPage.route("**/assets/scorebat-archive.css*", route => route.fulfill({
      status: 200,
      contentType: "text/css; charset=utf-8",
      body: archiveCss
    }));
    const cleanPageErrors = [];
    cleanPage.on("pageerror", error => cleanPageErrors.push(error.message));
    await cleanPage.goto(report.target, { waitUntil: "domcontentloaded", timeout: 45000 });
    const cleanCheckpoints = [];
    for (const second of [3, 8, 12]) {
      await cleanPage.waitForTimeout(second === 3 ? 3000 : second === 8 ? 5000 : 4000);
      cleanCheckpoints.push(await cleanPage.evaluate(() => ({
        second: Math.round(performance.now() / 1000),
        readyState: document.readyState,
        visibility: document.visibilityState,
        bodyTextLength: document.body?.innerText?.trim().length || 0,
        bodyOpacity: getComputedStyle(document.body).opacity,
        bodyVisibility: getComputedStyle(document.body).visibility,
        clientWidth: document.documentElement.clientWidth,
        visualWidth: visualViewport?.width ?? null,
        innerWidth,
        htmlScrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        serviceWorkerControlled: Boolean(navigator.serviceWorker?.controller),
        videos: [...document.querySelectorAll("video")].map(v => ({
          paused: v.paused, readyState: v.readyState, currentTime: v.currentTime,
          width: v.getBoundingClientRect().width, height: v.getBoundingClientRect().height
        }))
      })));
    }
    await cleanPage.addStyleTag({ content: `
      *, *::before, *::after {
        animation-play-state: paused !important;
        transition-duration: 0s !important;
        scroll-behavior: auto !important;
        caret-color: transparent !important;
      }
      video, audio { visibility: hidden !important; }
      iframe { visibility: hidden !important; }
    ` });
    await cleanPage.evaluate(() => {
      document.querySelectorAll("video,audio").forEach(m => { try { m.pause(); } catch (_) {} });
      window.scrollTo(0, 0);
    });
    await cleanPage.waitForTimeout(5000);
    report.cleanContextWithoutServiceWorker = {
      checkpoints: cleanCheckpoints,
      pageErrors: cleanPageErrors,
      final: await cleanPage.evaluate(() => ({
        readyState: document.readyState,
        visibility: document.visibilityState,
        bodyTextLength: document.body?.innerText?.trim().length || 0,
        bodyOpacity: getComputedStyle(document.body).opacity,
        bodyVisibility: getComputedStyle(document.body).visibility,
        clientWidth: document.documentElement.clientWidth,
        visualWidth: visualViewport?.width ?? null,
        innerWidth,
        htmlScrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        serviceWorkerControlled: Boolean(navigator.serviceWorker?.controller),
        visibleMain: (() => { const e=document.querySelector("main,#home,.wrap"); if(!e)return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=="hidden"; })()
      }))
    };
    await cleanPage.screenshot({ path: path.join(outDir, "sloom-mobile-no-sw-motion-paused.png"), fullPage: false });
    const viewportMatrix = [];
    for (const size of [{width:360,height:800},{width:393,height:873},{width:412,height:915}]) {
      await cleanPage.setViewportSize(size);
      await cleanPage.waitForTimeout(1200);
      viewportMatrix.push(await cleanPage.evaluate(() => {
        const selectors = ["#sloom-video-screen",".sloom-summary-screen",".sloom-archive-controls",".sloom-archive-player","#newsTicker"];
        return {
          viewport: {width:innerWidth,height:innerHeight,clientWidth:document.documentElement.clientWidth,visualWidth:visualViewport?.width??null},
          htmlScrollWidth:document.documentElement.scrollWidth,
          bodyScrollWidth:document.body.scrollWidth,
          bodyRect:(()=>{const r=document.body.getBoundingClientRect();return {left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width)}})(),
          elements:selectors.map(selector=>{const e=document.querySelector(selector);if(!e)return {selector,found:false};const r=e.getBoundingClientRect();return {selector,found:true,width:Math.round(r.width),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,left:Math.round(r.left),right:Math.round(r.right)}})
        };
      }));
    }
    report.viewportMatrix = viewportMatrix;

    // Android Chrome compositing isolation: disable common GPU/compositor triggers
    // without changing the production site. Compare page visibility after 10 seconds.
    await cleanPage.setViewportSize({ width: 393, height: 873 });
    await cleanPage.addStyleTag({ content: `
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        transform: none !important;
        filter: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        will-change: auto !important;
        scroll-behavior: auto !important;
      }
      [style*="position: fixed"], .sloom-header-nav {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
    ` });
    await cleanPage.waitForTimeout(10000);
    report.compositingIsolation = await cleanPage.evaluate(() => ({
      readyState: document.readyState,
      visibility: document.visibilityState,
      bodyTextLength: document.body?.innerText?.trim().length || 0,
      bodyOpacity: getComputedStyle(document.body).opacity,
      bodyVisibility: getComputedStyle(document.body).visibility,
      viewport: { width: innerWidth, height: innerHeight, visualWidth: visualViewport?.width ?? null },
      htmlScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      serviceWorkerControlled: Boolean(navigator.serviceWorker?.controller),
      visibleMain: (() => { const e=document.querySelector("main,#home,.wrap"); if(!e)return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=="hidden"; })(),
      navTransform: getComputedStyle(document.querySelector(".sloom-header-nav") || document.body).transform
    }));
    await cleanPage.screenshot({ path: path.join(outDir, "sloom-mobile-compositing-isolation.png"), fullPage: false });
    await cleanContext.close();

    report.failures = failures;
    report.finishedAt = new Date().toISOString();

    fs.writeFileSync(
      path.join(outDir, "sloom-mobile-report.json"),
      JSON.stringify(report, null, 2)
    );

    console.log(JSON.stringify(report, null, 2));
    if (failures.length) process.exitCode = 1;
  } catch (error) {
    report.fatalError = error.stack || error.message;
    report.finishedAt = new Date().toISOString();
    fs.writeFileSync(
      path.join(outDir, "sloom-mobile-report.json"),
      JSON.stringify(report, null, 2)
    );
    console.error(report.fatalError);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
