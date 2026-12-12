// Optional browser smoke test: Node 22+ and Chromium, no npm dependencies.
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";

const base = process.env.SITE_URL || "http://127.0.0.1:8000";
const profile = await mkdtemp("/tmp/opencode/arokrit-browser-");
const browser = spawn(process.env.CHROMIUM || "chromium", [
  "--headless", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=0",
  `--user-data-dir=${profile}`, "about:blank",
]);
let socket;
try {
  const endpoint = await new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error("Chromium startup timeout")), 15000);
    browser.on("error", (error) => { clearTimeout(timeout); reject(error); });
    browser.stderr.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timeout); resolve(new URL(match[1])); }
    });
  });
  const targets = await (await fetch(`http://${endpoint.host}/json/list`)).json();
  socket = new WebSocket(targets.find((target) => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  let id = 0;
  const pending = new Map();
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (pending.has(message.id)) {
      const { resolve, reject, timeout } = pending.get(message.id);
      clearTimeout(timeout);
      pending.delete(message.id);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolve(message.result);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const request = ++id;
    const timeout = setTimeout(() => {
      pending.delete(request);
      reject(new Error(`Timeout: ${method}`));
    }, 15000);
    pending.set(request, { resolve, reject, timeout });
    socket.send(JSON.stringify({ id: request, method, params }));
  });
  await send("Page.enable");
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: "light" }],
  });
  for (const width of [320, 390, 768, 1440]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width, height: 1000, deviceScaleFactor: 1, mobile: width < 760,
    });
    for (const route of ["/", "/projects/", "/about/", "/contact/", "/projects/001-ananta/", "/missing-page/"]) {
      const loaded = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error(`Load timeout: ${route}`)), 15000);
        const listener = ({ data }) => {
          if (JSON.parse(data).method === "Page.loadEventFired") {
            clearTimeout(timeout);
            socket.removeEventListener("message", listener);
            resolve();
          }
        };
        socket.addEventListener("message", listener);
      });
      await send("Page.navigate", { url: base + route });
      await loaded;
      const result = await send("Runtime.evaluate", {
        expression: `Promise.all([
          document.fonts.ready,
          ...[...document.images].map(image => {
            image.loading = 'eager';
            return image.decode().catch(() => {});
          })
        ]).then(() => ({
          overflow: document.documentElement.scrollWidth > innerWidth,
          fontLoaded: document.fonts.check('16px Geologica'),
          heading: document.querySelector('h1')?.textContent,
          brokenImages: [...document.images].filter(i => !i.complete || !i.naturalWidth).length
        }))`,
        awaitPromise: true, returnByValue: true,
      });
      const value = result.result.value;
      if (!value || value.overflow || !value.fontLoaded || !value.heading || value.brokenImages) {
        throw new Error(`${width}px ${route}: ${JSON.stringify(result)}`);
      }
      console.log(`PASS ${width}px ${route}: Geologica loaded, no overflow or broken images`);
      const themeResult = await send("Runtime.evaluate", {
        expression: `(() => {
          const root = document.documentElement;
          const button = document.querySelector('.theme-toggle');
          const check = (condition, message) => { if (!condition) throw new Error(message); };
          check(root.dataset.theme === 'light', 'Default or saved light theme not applied');
          check(button && !button.hidden, 'Theme button unavailable');
          check(getComputedStyle(button).borderWidth === '0px', 'Theme button has a border');
          const bounds = button.getBoundingClientRect();
          check(bounds.right <= innerWidth && bounds.left >= 0, 'Theme button outside viewport');
          check(bounds.top < document.querySelector('.site-header').getBoundingClientRect().bottom, 'Theme button outside header');
          for (const theme of ['dark', 'light']) {
            button.click();
            check(root.dataset.theme === theme, 'Theme did not toggle');
            check(localStorage.getItem('arokrit-theme') === theme, 'Theme not saved');
            check(button.getAttribute('aria-label') === 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode', 'Incorrect accessible label');
            check(getComputedStyle(root).colorScheme === theme, 'Incorrect color scheme');
            check(getComputedStyle(document.querySelector('.theme-' + (theme === 'dark' ? 'sun' : 'moon'))).display !== 'none', 'Incorrect glyph');
            check(document.querySelector('meta[name="theme-color"]').content === (theme === 'dark' ? '#151515' : '#FDFBFB'), 'Incorrect browser theme color');
            const styles = getComputedStyle(root);
            check(styles.backgroundColor === (theme === 'dark' ? 'rgb(21, 21, 21)' : 'rgb(253, 251, 251)'), 'Background does not match brand kit');
            check(styles.color === (theme === 'dark' ? 'rgb(253, 251, 251)' : 'rgb(21, 21, 21)'), 'Text does not match brand kit');
            check(styles.getPropertyValue('--accent').trim() === '#FF7130', 'Accent does not match brand kit');
            check(root.scrollWidth <= innerWidth, 'Theme caused overflow');
          }
          return true;
        })()`,
        returnByValue: true,
      });
      if (themeResult.result.value !== true) {
        throw new Error(`${width}px ${route}: ${JSON.stringify(themeResult)}`);
      }
      console.log(`PASS ${width}px ${route}: light/dark toggle, glyphs, labels, and persistence`);
    }
  }
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: "dark" }],
  });
  const savedResult = await send("Runtime.evaluate", {
    expression: `document.documentElement.dataset.theme === 'light'`,
    returnByValue: true,
  });
  if (savedResult.result.value !== true) throw new Error("Device preference overrode saved theme");
} finally {
  socket?.close();
  if (browser.exitCode === null) {
    const exited = new Promise((resolve) => browser.once("exit", resolve));
    browser.kill();
    await exited;
  }
  await rm(profile, { recursive: true, force: true });
}
