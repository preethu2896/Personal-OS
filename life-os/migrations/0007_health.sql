-- Sleep intervals and daily manual steps remain in their existing tables.
CREATE TABLE health_entry (
 id TEXT PRIMARY KEY, day TEXT NOT NULL, created INTEGER NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>0), type TEXT NOT NULL,
 payload TEXT NOT NULL CHECK(json_valid(payload))
) STRICT;
CREATE INDEX health_by_day ON health_entry(type,day);
