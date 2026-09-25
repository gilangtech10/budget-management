ALTER TABLE "users" ADD COLUMN "username" text;--> statement-breakpoint
-- Isi username dari bagian email sebelum "@" (huruf kecil, hanya a-z 0-9 _ .).
-- Bila bentrok, ditambah angka urut; bila terlalu pendek, ditambah "_user".
UPDATE "users" AS u
SET "username" = s.base || CASE WHEN s.rn > 1 THEN s.rn::text ELSE '' END
FROM (
  SELECT
    id,
    base,
    row_number() OVER (PARTITION BY base ORDER BY created_at) AS rn
  FROM (
    SELECT
      id,
      created_at,
      CASE WHEN length(b) < 3 THEN b || '_user' ELSE left(b, 26) END AS base
    FROM (
      SELECT
        id,
        created_at,
        lower(regexp_replace(split_part(email, '@', 1), '[^a-zA-Z0-9_.]', '', 'g')) AS b
      FROM "users"
    ) AS raw
  ) AS cleaned
) AS s
WHERE s.id = u.id;
