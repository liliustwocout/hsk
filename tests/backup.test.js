// deploy/backup.sh: sao lưu theo ngày, giữ 7 bản, lỗi thì không đụng tới bản cũ. Dùng pg_dump giả.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const bash = process.platform === "win32" ? "C:/Program Files/Git/bin/bash.exe" : "/bin/bash";
const skip = fs.existsSync(bash) ? false : "máy này không có bash";
const script = fileURLToPath(new URL("../deploy/backup.sh", import.meta.url)).replace(/\\/g, "/");

function setup(pgDump) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "saoluu-")), bin = path.join(dir, "bin"), out = path.join(dir, "out");
  fs.mkdirSync(bin); fs.mkdirSync(out);
  fs.writeFileSync(path.join(bin, "pg_dump"), `#!/bin/bash\n${pgDump}\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(bin, "pg_restore"), "#!/bin/bash\ngrep -q NOIDUNG \"${@: -1}\"\n", { mode: 0o755 });
  const posix = p => p.replace(/\\/g, "/").replace(/^([A-Za-z]):/, (_, d) => `/${d.toLowerCase()}`);
  const run = () => spawnSync(bash, ["-c", `PATH="${posix(bin)}:$PATH" BACKUP_DIR="${posix(out)}" bash "${posix(script)}"`], { encoding: "utf8" });
  return { out, run, files: () => fs.readdirSync(out).sort() };
}
const FAKE_OK = 'for a in "$@"; do case "$a" in --file=*) echo NOIDUNG > "${a#--file=}";; esac; done';

test("giữ đúng 7 bản mới nhất", { skip }, () => {
  const s = setup(FAKE_OK);
  for (let d = 1; d <= 9; d++) fs.writeFileSync(path.join(s.out, `stralightvn-2026-01-0${d}.dump`), "NOIDUNG");
  fs.writeFileSync(path.join(s.out, "ghi-chu.txt"), "không được xóa");
  const r = s.run();
  assert.equal(r.status, 0, r.stderr);
  const dumps = s.files().filter(f => f.endsWith(".dump"));
  assert.equal(dumps.length, 7);
  assert.equal(dumps[0], "stralightvn-2026-01-04.dump");
  assert.ok(s.files().includes("ghi-chu.txt"));
  assert.equal(s.run().status, 0);
  assert.equal(s.files().filter(f => f.endsWith(".dump")).length, 7, "chạy lại trong ngày chỉ ghi đè bản của ngày đó");
});

test("pg_dump lỗi hoặc ra file hỏng: báo lỗi, giữ nguyên bản cũ, không để lại file dở", { skip }, () => {
  for (const bad of ["exit 1", FAKE_OK.replace("NOIDUNG", "HONG")]) {
    const s = setup(bad);
    for (let d = 1; d <= 8; d++) fs.writeFileSync(path.join(s.out, `stralightvn-2026-01-0${d}.dump`), "NOIDUNG");
    const before = s.files();
    const r = s.run();
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /các bản cũ vẫn giữ nguyên/);
    assert.deepEqual(s.files(), before);
  }
});
