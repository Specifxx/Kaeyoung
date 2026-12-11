import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Owner, 2026-12-11 (traffic-first focus plan): the import runs daily, but only Monday's (UTC) data commit, or a manual run, deploys.
test("only Monday's data commit (or a manual run) carries [deploy]", () => {
  const wf = readFileSync(new URL("../.github/workflows/import.yml", import.meta.url), "utf8");
  assert.match(wf, /if \[ "\$\(date -u \+%u\)" = "1" \] \|\| \[ "\$\{\{ github\.event_name \}\}" = "workflow_dispatch" \]; then\s+git commit -m "data: daily prices \$\(date -u \+%F\) \[deploy\]"/);
  assert.match(wf, /else\s+git commit -m "data: daily prices \$\(date -u \+%F\)" -m/);
  assert.equal((wf.match(/\[deploy\]"/g) ?? []).length, 1);
});
