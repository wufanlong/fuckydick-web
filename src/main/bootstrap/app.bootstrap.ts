
import { app } from "electron";
import path from "path";
import fs from "fs";
import { ChildProcess } from "child_process";
import { spawn } from "child_process";
import log from "electron-log/main";

let zlmProcess: ChildProcess | null = null;

function runZLMediaKit() {
  if (zlmProcess && !zlmProcess.killed) {
    log.info("[ZLM] Process already exists");
    return;
  }

  let zlmPath: string;

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    zlmPath = path.join(
      __dirname,
      "../../extra/ZLMediaKit/MediaServer.exe"
    );
  } else {
    zlmPath = path.join(
      process.resourcesPath,
      "ZLMediaKit",
      "MediaServer.exe"
    );
  }

  const zlmDir = path.dirname(zlmPath);

  log.info("[ZLM] Starting...");
  log.info("[ZLM] Executable:", zlmPath);
  log.info("[ZLM] Working directory:", zlmDir);
  log.info("[ZLM] Exists:", fs.existsSync(zlmPath));

  if (!fs.existsSync(zlmPath)) {
    log.error("[ZLM] MediaServer.exe not found!");
    return;
  }

  try {
    zlmProcess = spawn(zlmPath, [], {
      cwd: zlmDir,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });

    zlmProcess.stdout?.on("data", (data) => {
      log.info("[ZLM stdout]", data.toString().trim());
    });

    zlmProcess.stderr?.on("data", (data) => {
      log.error("[ZLM stderr]", data.toString().trim());
    });

    // 重点：捕获启动失败
    zlmProcess.on("error", (err) => {
      log.error("[ZLM] Spawn error:", err);
      zlmProcess = null;
    });

    zlmProcess.on("exit", (code, signal) => {
      log.warn("[ZLM] Exited:", { code, signal });
      zlmProcess = null;
    });

    zlmProcess.on("close", (code, signal) => {
      log.info("[ZLM] Closed:", { code, signal });
    });

    log.info("[ZLM] Spawn called, PID:", zlmProcess.pid);

  } catch (err) {
    log.error("[ZLM] Start exception:", err);
    zlmProcess = null;
  }
}

app.whenReady().then(() => {
  runZLMediaKit();
});
