"""Print a SELECT for reconciling hotel staging metadata. Never connects or writes."""
from hashlib import sha256
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
BUNDLE = "111_procurement_staging_catchup_088_096_110_111"


def digest(path, number):
    source = path.read_text(encoding="utf-8")
    # Historical uploads omitted the outer transaction, sometimes retaining blank lines.
    if number in (85, 86, 97, 110, 111) or 88 <= number <= 108:
        wrappers = list(re.finditer(r"^(?:begin|commit);$", source, re.M | re.I))
        if len(wrappers) != 2 or not wrappers[0].group().lower().startswith("begin"):
            raise ValueError(f"Review transaction boundaries in {path.name}")
        for wrapper in reversed(wrappers):
            end = wrapper.end()
            if number in (85, 86, 97, 110, 111) and source[end:end+1] == "\n":
                end += 1
            source = source[:wrapper.start()] + source[end:]
    return sha256(source.strip(" \t\n").encode()).hexdigest()


def manifest():
    files = sorted((ROOT / "database/foundation").glob("*.sql"))
    for number, path in enumerate(files, 1):
        if not re.fullmatch(rf"{number:03d}_[a-z0-9_]+", path.stem):
            raise ValueError(f"Unexpected migration name or sequence at {path.name}")
        name = path.stem[4:] if number in (85, 86, 87) else path.stem
        # Café policy was deployed while 113 was concurrently allocated on GitHub;
        # 114 preserves that exact SQL with its original staging history entry.
        if path.stem == "114_cafe_stock_retention":
            name = "113_cafe_stock_retention"
        yield f"('{name}','{digest(path, number)}')"


def inventory():
    expected = ",\n".join(manifest())
    names = sorted({name for path in (ROOT / "apps/web/src/server").rglob("*.ts")
                    for name in re.findall(r"\bhotel_[a-z0-9_]+\b", path.read_text(encoding="utf-8"))})
    rpcs = ",".join(f"('{name}')" for name in names)
    return rf"""with expected(name,digest) as (values {expected}),
    refs(name) as (values {rpcs}),
    history as (
      select name,replace(array_to_string(statements,E'\n'),chr(13),'') as body
      from supabase_migrations.schema_migrations
    ), files as (
      select name,body from history where name <> '{BUNDLE}'
      union all
      select split_part(part,'.sql',1),
             split_part(split_part(part,E'\n-- END ',1),E'.sql\n',2)
      from history cross join lateral regexp_split_to_table(body,'-- BEGIN ') part
      where name='{BUNDLE}' and part ~ '^[0-9]{{3}}_'
    ), actual as (
      select name,count(*) copies,
             min(encode(sha256(convert_to(btrim(body,E' \t\n'),'UTF8')),'hex')) digest
      from files group by name
    )
    select (select count(*) from expected) as github_files,
           (select count(*) from history) as history_rows,
           (select count(*) from files) as recorded_files,
           array(select name from expected e full join actual a using(name)
                 where a.copies is distinct from 1 or e.digest is distinct from a.digest
                 order by name) as review_files,
           (select count(*) from refs) as server_names,
           array(select name from refs where not exists(
                 select from pg_proc p where p.pronamespace='public'::regnamespace
                 and p.proname=refs.name and p.prokind='f') order by name) as unresolved_names;"""


if __name__ == "__main__":
    print(inventory())
