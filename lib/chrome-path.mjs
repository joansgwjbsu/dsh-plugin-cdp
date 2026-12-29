/**
 * 受控浏览器的可执行文件探测（平台无关）。
 *
 * 为什么单独拆一个模块：
 *   1. 探测逻辑要按平台分流，测试要在不依赖本机装在哪个盘的前提下断言；
 *   2. 探测失败时**不能**再把一个不存在的路径交回调用方 —— 之前
 *      `defaultChromePath()` 在 macOS 上永远返回 Windows 路径，`spawn()` 直接
 *      ENOENT 未捕获，整台 DSH 宿主进程跟着退出（issue #1）。
 */
import { existsSync } from "node:fs";

/** 按平台给出 Chrome 可执行文件的候选路径（按探测优先级排列）。 */
export function chromeCandidates(platform = process.platform, env = process.env) {
  if (platform === "win32") {
    return [
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
      env.LOCALAPPDATA ? `${env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe` : "",
    ].filter(Boolean);
  }
  if (platform === "darwin") {
    return [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      env.HOME ? `${env.HOME}/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` : "",
    ].filter(Boolean);
  }
  return [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
  ];
}

/**
 * 返回探测到的可执行文件；一个都不存在时返回 `""`（不再回退到不存在的路径）。
 * 由调用方在启动前给出可读报错，而不是让 `spawn()` 抛 ENOENT。
 */
export function resolveChromePath({ platform = process.platform, env = process.env, exists = existsSync } = {}) {
  for (const c of chromeCandidates(platform, env)) if (exists(c)) return c;
  return "";
}
