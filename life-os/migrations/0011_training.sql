CREATE TABLE training_record (
 id TEXT PRIMARY KEY, day TEXT NOT NULL, created INTEGER NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>0), type TEXT NOT NULL,
 payload TEXT NOT NULL CHECK(json_valid(payload)),
 session_id TEXT GENERATED ALWAYS AS (json_extract(payload,'$.sessionId')) VIRTUAL,
 status TEXT GENERATED ALWAYS AS (json_extract(payload,'$.status')) VIRTUAL,
 started_ms INTEGER GENERATED ALWAYS AS (json_extract(payload,'$.started')) VIRTUAL,
 FOREIGN KEY(session_id) REFERENCES training_record(id)
) STRICT;
CREATE INDEX training_session_children ON training_record(session_id,type);
CREATE INDEX training_history ON training_record(type,status,started_ms);
CREATE INDEX training_types ON training_record(type,day);
CREATE UNIQUE INDEX single_current_training_session ON training_record(type) WHERE type='session' AND status IN('active','paused');
CREATE TABLE training_audit (
 request_id TEXT NOT NULL, record_id TEXT NOT NULL, revision INTEGER NOT NULL,
 resource TEXT NOT NULL, actor TEXT NOT NULL, at_ms INTEGER NOT NULL,
 PRIMARY KEY(request_id,record_id,revision)
) STRICT;
CREATE TABLE training_api_key (
 id TEXT PRIMARY KEY, client TEXT NOT NULL REFERENCES muse_client(id),
 token_hash TEXT NOT NULL UNIQUE, enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)),
 expires_ms INTEGER, revoked_ms INTEGER
) STRICT;
CREATE TABLE training_grant (
 client TEXT NOT NULL REFERENCES muse_client(id),
 resource TEXT NOT NULL CHECK(resource IN('exercise','routine','schedule','session','rest','control','analytics')),
 action TEXT NOT NULL CHECK(action IN('read','write')), PRIMARY KEY(client,resource,action)
) STRICT;
CREATE TABLE training_assistant_receipt (
 client TEXT NOT NULL REFERENCES muse_client(id),request_id TEXT NOT NULL,digest TEXT NOT NULL,
 result TEXT NOT NULL CHECK(json_valid(result)), PRIMARY KEY(client,request_id)
) STRICT;
CREATE TABLE training_assistant_audit (
 seq INTEGER PRIMARY KEY,client TEXT NOT NULL,resource TEXT NOT NULL,
 action TEXT NOT NULL,status INTEGER NOT NULL,at_ms INTEGER NOT NULL,request_id TEXT
) STRICT;
CREATE INDEX training_assistant_rate ON training_assistant_audit(client,at_ms);
CREATE TABLE training_confirmation (
 id TEXT PRIMARY KEY,client TEXT NOT NULL REFERENCES muse_client(id),request_id TEXT NOT NULL,
 digest TEXT NOT NULL,action TEXT NOT NULL,proposal TEXT NOT NULL CHECK(json_valid(proposal)),expires_ms INTEGER NOT NULL,
 approved_ms INTEGER,denied_ms INTEGER, UNIQUE(client,request_id)
) STRICT;
CREATE TABLE training_precondition (request_id TEXT PRIMARY KEY,expected TEXT NOT NULL CHECK(json_valid(expected))) STRICT;
CREATE TRIGGER training_precondition_check BEFORE INSERT ON training_precondition BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM json_each(NEW.expected) e WHERE COALESCE((SELECT revision FROM training_record WHERE id=json_extract(e.value,'$.id')),0)<>json_extract(e.value,'$.revision')) THEN RAISE(ABORT,'revision conflict') END; END;
