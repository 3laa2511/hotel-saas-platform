// Exercise the scheduler transaction with no external HTTP traffic.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const postgres = createRequire(
  new URL("../../apps/web/package.json", import.meta.url),
)("postgres");
const uri = new URL(process.env.ISOLATED_POSTGRES);
assert.equal(uri.hostname, "127.0.0.1");
const sql = postgres(uri.href, { max: 1 });
try {
  await sql.begin(async (tx) => {
    assert.equal(
      (await tx`select current_setting('hotel.disposable',true) as isolated`)[0]
        .isolated,
      "yes",
    );
    await tx
      .unsafe(
        `create schema net;
  create function net.http_post(url text,headers jsonb,body jsonb,timeout_milliseconds integer) returns bigint language plpgsql as $$
  begin
    if length(headers->>'x-campaign-ticket') is distinct from 64 or not exists(select from hotel_private.campaign_ticks where digest=sha256(convert_to(headers->>'x-campaign-ticket','UTF8'))) then raise exception 'invalid dispatch'; end if;
    return 1;
  end$$;`,
      )
      .simple();
    const code = readFileSync(
      new URL("../supabase/149_campaign_scheduler.sql", import.meta.url),
      "utf8",
    );
    await tx
      .unsafe(
        code.slice(
          code.indexOf("create or replace function"),
          code.indexOf("select cron.schedule"),
        ),
      )
      .simple();
    await tx`select hotel_private.dispatch_campaign_tick()`;
    assert.equal(
      (await tx`select count(*)::int n from hotel_private.campaign_ticks`)[0].n,
      0,
    );
    await tx`update hotel_private.offer_campaigns set cancelled=false`;
    await tx`select hotel_private.dispatch_campaign_tick()`;
    assert.equal(
      (
        await tx`select count(*)::int n from hotel_private.campaign_ticks where expires>now()`
      )[0].n,
      1,
    );
    throw new Error("rollback-scheduler");
  });
} catch (e) {
  if (e.message !== "rollback-scheduler") throw e;
  console.log(
    "PASS scheduler cancellation and expiring ticket without external requests",
  );
} finally {
  await sql.end();
}
