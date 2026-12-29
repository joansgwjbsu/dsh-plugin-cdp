/**
 * 可执行文件探测的两条底线（issue #1 的回归测试）：
 *   1. 候选路径按平台给 —— macOS / Linux 上不能只剩 Windows 路径；
 *   2. 一个都探测不到时返回空串，不能把不存在的路径交回去 spawn。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromeCandidates, resolveChromePath } from "./chrome-path.mjs";
import { BROWSER_CHOICES, browserCandidates } from "./prefs.mjs";

test("chromeCandidates 按平台分流", () => {
  const mac = chromeCandidates("darwin", { HOME: "/Users/me" });
  assert.ok(mac.some((p) => p.includes("Google Chrome.app")), "macOS 应给出 .app 内可执行文件");
  assert.ok(mac.every((p) => !p.includes("C:\\")), "macOS 候选不应含 Windows 路径");

  const win = chromeCandidates("win32", { LOCALAPPDATA: "C:\\Users\\me\\AppData\\Local" });
  assert.ok(win.some((p) => p.endsWith("chrome.exe")));

  const linux = chromeCandidates("linux", {});
  assert.ok(linux.some((p) => p.includes("google-chrome")));
});

test("resolveChromePath 探测不到时返回空串（而不是第一个候选）", () => {
  const got = resolveChromePath({ platform: "darwin", env: { HOME: "/Users/me" }, exists: () => false });
  assert.equal(got, "");
});

test("resolveChromePath 命中第一个存在的候选", () => {
  const mac = chromeCandidates("darwin", { HOME: "/Users/me" });
  const got = resolveChromePath({
    platform: "darwin",
    env: { HOME: "/Users/me" },
    exists: (p) => p === mac[1],
  });
  assert.equal(got, mac[1]);
});

test("BROWSER_CHOICES 的 exe 候选非空且平台无关分支不混入别的平台路径", () => {
  for (const c of BROWSER_CHOICES) {
    assert.ok(Array.isArray(c.exe) && c.exe.length > 0, `${c.key} 应有候选路径`);
  }
  const got = browserCandidates("chrome");
  assert.ok(got.length > 0, "browserCandidates('chrome') 不应为空");
  if (process.platform !== "win32") {
    assert.ok(got.every((p) => !p.includes("C:\\")), "非 Windows 不应只剩 Windows 路径");
  }
});
