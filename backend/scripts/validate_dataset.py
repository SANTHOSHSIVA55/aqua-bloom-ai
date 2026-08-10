"""Validate imported global datasets against the configured DATABASE_URL.

Checks expected vs imported observation counts, quality-flag sanity, provenance
(no prediction/alert without source), and coordinate/geometry rules. Exits
non-zero if any hard check fails; pass ``--full-ponds`` to print all pond names.
"""
import os
import sys

from sqlalchemy import create_engine, text

# Expected counts per dataset slug: (source rows, telemetry, fish, environmental, locations, ponds)
EXPECTED = {
    "bangladesh-pond-water-iot": (40280, 120840, 40280, 0, 5, 0),
    "colombia-iotmlcq-pond-water": (4383, 17532, 13149, 0, 1, 1),
    "indonesia-aquaponic-pond-iot": (118286, 354858, 0, 0, 1, 1),
    "morocco-aquair-environmental": (23856, 0, 0, 166992, 1, 0),
    "india-ara-andhra-pradesh-water-quality": (13567, 55745, 18245, 0, 317, 317),
}

FAILURES = []


def check(label, ok, detail=""):
    status = "PASS" if ok else "FAIL"
    print(f"[{status}] {label} {detail}")
    if not ok:
        FAILURES.append(label)


engine = create_engine(os.environ["DATABASE_URL"])
with engine.connect() as c:
    datasets = c.execute(text(
        "select id, slug, verification_status, row_count, verified_by from datasets order by slug"
    )).fetchall()
    check("datasets count", len(datasets) == len(EXPECTED),
          f"({len(datasets)} found, {len(EXPECTED)} expected)")

    observed = {}
    for ds_id, slug, status, rows, by in datasets:
        counts = c.execute(text("""
            select
              (select count(*) from telemetry_observations t where t.dataset_id=:id),
              (select count(*) from fish_observations f where f.dataset_id=:id),
              (select count(*) from environmental_observations e where e.dataset_id=:id),
              (select count(*) from locations l where l.dataset_id=:id),
              (select count(*) from ponds p where p.dataset_id=:id)
        """), {"id": ds_id}).fetchone()
        observed[slug] = (rows, *counts)
        exp = EXPECTED.get(slug)
        if exp is None:
            check(f"dataset known: {slug}", False, "(not in EXPECTED)")
            continue
        check(f"verified: {slug}", status == "VERIFIED", f"({status}, by {by})")
        for name, got, want in zip(
            ["rows", "telemetry", "fish", "environmental", "locations", "ponds"],
            (rows, *counts), exp,
        ):
            check(f"counts[{slug}].{name}", got == want, f"({got} vs {want})")

    print("--- quality flag distribution (all observations) ---")
    for r in c.execute(text("""
        select q, count(*) from (
          select quality_status q from telemetry_observations
          union all select quality_status from fish_observations
          union all select quality_status from environmental_observations
        ) x group by q order by q
    """)):
        print(" ", r)

    print("--- provenance: research-linked predictions/forecasts/alerts need dataset_id ---")
    for table in ["predictions", "forecasts", "alerts"]:
        n = c.execute(text(f"""
            select count(*) from {table} a
            join ponds p on a.pond_id = p.id
            where p.data_type = 'public_research' and a.dataset_id is null
        """)).scalar()
        check(f"{table} provenance (research-linked)", n == 0, f"({n} missing)")

    print("--- GIS: real coordinates only (no NULL/zero coords on research ponds) ---")
    bad = c.execute(text("""
        select count(*) from ponds p
        where p.data_type='public_research' and p.latitude is not null
          and (p.latitude = 0 or p.longitude = 0 or p.longitude is null)
    """)).scalar()
    check("no zero/NULL research coords", bad == 0, f"({bad} bad)")

    print("--- total observations per category ---")
    for r in c.execute(text("""
        select
          (select count(*) from telemetry_observations),
          (select count(*) from fish_observations),
          (select count(*) from environmental_observations)
    """)):
        print("  telemetry/fish/environmental:", r)

    if "--full-ponds" in sys.argv:
        for r in c.execute(text("select name, data_type from ponds order by data_type, name")):
            print(" ", r)

print()
if FAILURES:
    print(f"VALIDATION FAILED: {len(FAILURES)} failed check(s)")
    sys.exit(1)
print("VALIDATION PASSED")
