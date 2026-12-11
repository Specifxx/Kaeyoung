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

// Review, 2026-12-11: the 22:00 UTC fallback looked back 20 hours, so it would have landed a [deploy] commit every evening
// from Tuesday to Sunday and the site would still have built daily. It now waits a week.
test("the scheduled fallback release waits 7 days, so it never turns the weekly release back into a daily one", () => {
  const wf = readFileSync(new URL("../.github/workflows/production-deploy.yml", import.meta.url), "utf8");
  assert.match(wf, /cron: "0 22 \* \* \*"/);
  assert.match(wf, /git log --since='7 days ago' --format=%s \| grep -ciF -- '\[deploy\]'/);
  assert.doesNotMatch(wf, /20 hours/);
});
