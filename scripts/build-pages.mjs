import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const rootDir = process.cwd();
const apiDir = path.join(rootDir, "src", "app", "api");
const backupApiDir = path.join(rootDir, ".api-pages-backup");
const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");

function cleanStaleNextTypes() {
  for (const rel of [
    path.join(".next", "types"),
    path.join(".next", "dev", "types"),
  ]) {
    const target = path.join(rootDir, rel);
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true });
    }
  }
}

function runNextBuild() {
  const env = {
    ...process.env,
    STATIC_EXPORT: "true",
    NEXT_PUBLIC_STATIC_EXPORT: "true",
    NEXT_TELEMETRY_DISABLED: "1",
  };

  let result = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: rootDir,
    env,
    encoding: "utf8",
    stdio: "pipe",
  });

  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);

  const combined = `${result.stdout || ""}\n${result.stderr || ""}`;
  if (result.status !== 0 && combined.includes("SecurityFatalError")) {
    console.log("\nRetrying `next build` after Next.js security notice...\n");
    result = spawnSync(process.execPath, [nextBin, "build"], {
      cwd: rootDir,
      env,
      stdio: "inherit",
    });
  }

  return result.status ?? 1;
}

let movedApi = false;
try {
  if (fs.existsSync(apiDir)) {
    if (fs.existsSync(backupApiDir)) {
      fs.rmSync(backupApiDir, { recursive: true, force: true });
    }
    fs.renameSync(apiDir, backupApiDir);
    movedApi = true;
  }

  cleanStaleNextTypes();

  const exitCode = runNextBuild();
  if (exitCode !== 0) {
    process.exitCode = exitCode;
  }
} finally {
  if (movedApi && fs.existsSync(backupApiDir)) {
    fs.renameSync(backupApiDir, apiDir);
  }
}
