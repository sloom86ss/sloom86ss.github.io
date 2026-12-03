const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require("playwright");

(async () => {
  const outDir = path.join(process.cwd(), "artifacts");
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    ...devices["Pixel 7"],
    locale: "ar-OM",
    timezoneId: "Asia/Muscat",
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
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

    await page.waitForTimeout(15000);

    report.after15Seconds = await page.evaluate(() => {
      const body = document.body;
      const main = document.querySelector("main, #app, .wrap");
      const style = body ? getComputedStyle(body) : null;
      const rect = main?.getBoundingClientRect();
      return {
        url: location.href,
        readyState: document.readyState,
        visibilityState: document.visibilityState,
        bodyTextLength: body?.innerText?.trim().length || 0,
        bodyDisplay: style?.display || null,
        bodyVisibility: style?.visibility || null,
        bodyOpacity: style?.opacity || null,
        documentHeight: document.documentElement.scrollHeight,
        mainFound: Boolean(main),
        mainVisible: Boolean(rect && rect.width > 0 && rect.height > 0),
        mainTextLength: main?.innerText?.trim().length || 0
      };
    });

    await page.screenshot({
      path: path.join(outDir, "sloom-mobile.png"),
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
    if (pageErrors.length) failures.push("Uncaught JavaScript page errors occurred.");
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
