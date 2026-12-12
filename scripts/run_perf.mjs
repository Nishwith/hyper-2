import { preview } from "vite";
import { spawn, execFileSync } from "node:child_process";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

try {
  execFileSync("powershell.exe", [
    "-NoProfile",
    "-Command",
    `Get-NetTCPConnection -LocalPort 4175 -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-CimInstance Win32_Process -Filter "ProcessId = $($_.OwningProcess)"; if ($p.CommandLine -match 'sample-02-the-cinematic-studio') { Stop-Process -Id $p.ProcessId -Force } }`
  ]);
} catch {}

const server = await preview({ root: ROOT, preview: { host: "127.0.0.1", port: 4175, strictPort: true } });

try {
  // Async spawn keeps Node's event loop free to serve preview HTTP requests
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, "tests", "performance", "profile.mjs")], {
      cwd: ROOT,
      stdio: "inherit",
    });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`profile.mjs exited ${code}`))));
    child.on("error", reject);
  });
} finally {
  await server.close();
}
