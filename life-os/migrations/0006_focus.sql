-- One revision stream per focus session. Concurrent starts share the same slot.
CREATE TABLE focus_session (
 id TEXT PRIMARY KEY, day TEXT NOT NULL, created INTEGER NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>0), payload TEXT NOT NULL CHECK(json_valid(payload))
) STRICT;
