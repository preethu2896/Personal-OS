CREATE TABLE project_entry (
 id TEXT PRIMARY KEY, day TEXT NOT NULL, created INTEGER NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>0), project TEXT NOT NULL REFERENCES project,
 type TEXT NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload))
) STRICT;
CREATE INDEX project_entries ON project_entry(project,type);
CREATE TABLE project_activity (
 record_id TEXT NOT NULL, revision INTEGER NOT NULL, project TEXT NOT NULL REFERENCES project,
 at_ms INTEGER NOT NULL, label TEXT NOT NULL, PRIMARY KEY(record_id,revision)
) STRICT;
CREATE UNIQUE INDEX unique_project_task ON project_entry(json_extract(payload,'$.task')) WHERE type='meta';
