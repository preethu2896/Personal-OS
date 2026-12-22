-- Only metadata lives here. Read the current contents from the original tables.
ALTER TABLE tasks ADD COLUMN urgent INTEGER NOT NULL DEFAULT 0 CHECK(urgent IN(0,1));
ALTER TABLE notes ADD COLUMN category TEXT NOT NULL DEFAULT 'Thoughts & ideas';
CREATE TABLE today_receipt (
  id TEXT PRIMARY KEY, digest TEXT NOT NULL, committed_ms INTEGER NOT NULL
) STRICT;
CREATE TABLE today_version (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN('task','note','block','priorities','water')),
  day TEXT NOT NULL, created INTEGER NOT NULL, revision INTEGER NOT NULL CHECK(revision>0),
  deleted INTEGER NOT NULL CHECK(deleted IN(0,1))
) STRICT;
CREATE TRIGGER today_first BEFORE INSERT ON today_version
WHEN NEW.revision<>1 AND NOT EXISTS(SELECT 1 FROM today_version WHERE id=NEW.id)
BEGIN SELECT RAISE(ABORT,'revision conflict'); END;
CREATE TRIGGER today_next BEFORE UPDATE ON today_version
WHEN NEW.revision<>OLD.revision+1 OR NEW.kind<>OLD.kind OR NEW.day<>OLD.day OR NEW.created<>OLD.created OR OLD.deleted=1
BEGIN SELECT RAISE(ABORT,'revision conflict'); END;
CREATE VIEW today_payload AS
 SELECT id,json_object('title',title,'urgent',urgent,'completed',completed,'project',coalesce((SELECT name FROM project WHERE id=t.project),'')) data FROM tasks t
 UNION ALL SELECT id,json_object('body',body,'type',category,'project',coalesce((SELECT name FROM project WHERE id=n.project),'')) FROM notes n
 UNION ALL SELECT id,json_object('name',title,'start',((start_ms+19800000)/60000)%1440,'finish',((end_ms+19800000)/60000)%1440) FROM schedule
 UNION ALL SELECT id,json_object('ml',ml) FROM water;
