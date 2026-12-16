import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

const manager = "00000000-0000-4000-8000-000000000001";
const employee = "00000000-0000-4000-8000-000000000002";
const coworker = "00000000-0000-4000-8000-000000000003";

test("migration enforces identity boundaries, valid scores, unique months and coach reservations", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; grant usage on schema auth to authenticated;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      insert into auth.users values ('${manager}'), ('${employee}'), ('${coworker}');
    `);
    await db.exec(await readFile("supabase/migrations/202612160001_crystal_people.sql", "utf8"));
    await db.exec(`
      insert into public.profiles values
        ('${manager}', 'Manager', 'Operations', 'Lead', 'manager'),
        ('${employee}', 'Employee', 'Operations', 'Analyst', 'employee'),
        ('${coworker}', 'Coworker', 'Operations', 'Analyst', 'employee');
      set role authenticated; select set_config('request.jwt.claim.sub', '${manager}', false);
    `);
    const insert = (subject: string, month: string, score: number) => db.query(
      "insert into public.reviews(employee_id,manager_id,review_month,output_quality,attendance,teamwork,comments) values ($1,$2,$3,$4,4,5,'Useful monthly feedback')",
      [subject, manager, month, score],
    );
    await insert(employee, "2025-02-01", 4);
    await insert(coworker, "2025-02-01", 3);
    await assert.rejects(insert(employee, "2025-02-01", 5), { code: "23505" });
    await assert.rejects(insert(employee, "2025-03-01", 6), { code: "23514" });
    await assert.rejects(insert(employee, "2025-03-02", 4), { code: "23514" });
    await assert.rejects(insert(manager, "2025-03-01", 4), { code: "42501" });
    await assert.rejects(insert(employee, "2999-03-01", 4), { code: "42501" });
    assert.equal((await db.query("select id from public.reviews")).rows.length, 2);

    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [employee]);
    assert.deepEqual((await db.query("select employee_id from public.reviews")).rows, [{ employee_id: employee }]);
    assert.equal((await db.query("select id from public.profiles")).rows.length, 1);
    await assert.rejects(insert(employee, "2025-03-01", 4), { code: "42501" });
    await assert.rejects(db.query("select * from public.reserve_coach_request($1, 'history', 1)", [employee]), { code: "42501" });

    await db.exec("reset role; set role service_role");
    const reserve = async (id: string) => (await db.query<{ state: string }>(
      "select state from public.reserve_coach_request($1, 'history', 1)", [id],
    )).rows[0].state;
    assert.equal(await reserve(employee), "reserved");
    assert.equal(await reserve(employee), "busy");
    assert.equal(await reserve(coworker), "quota");
    await db.query("update public.coach_cache set result = '{}' where employee_id = $1", [employee]);
    assert.equal(await reserve(employee), "cached");
  } finally {
    await db.close();
  }
});
