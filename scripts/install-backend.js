const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const backend = path.join(root, "backend");
const virtualEnvironment = path.join(backend, ".venv");
const basePython = process.env.W3LABS_PYTHON || (process.platform === "win32" ? "python" : "python3");
const python = process.platform === "win32"
  ? path.join(virtualEnvironment, "Scripts", "python.exe")
  : path.join(virtualEnvironment, "bin", "python");

function run(executable, args) {
  const result = spawnSync(executable, args, { cwd: backend, stdio: "inherit", env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}

if (!fs.existsSync(python)) run(basePython, ["-m", "venv", virtualEnvironment]);
run(python, ["-m", "pip", "install", "--upgrade", "pip"]);
run(python, ["-m", "pip", "install", "-r", "requirements-dev.txt"]);
console.log("Backend instalado. Execute npm run dev para iniciar.");
