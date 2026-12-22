CREATE TABLE muse_client (
 id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)), revoked_ms INTEGER
) STRICT;
CREATE TABLE muse_grant (
 client TEXT NOT NULL REFERENCES muse_client,
 resource TEXT NOT NULL CHECK(resource IN ('water','sleep','tasks','notes','payments')),
 action TEXT NOT NULL CHECK(action IN ('read','write')), PRIMARY KEY(client,resource,action)
) STRICT;
CREATE TABLE muse_request (
 client TEXT NOT NULL REFERENCES muse_client, request_id TEXT NOT NULL, digest TEXT NOT NULL,
 result_id TEXT NOT NULL UNIQUE, state TEXT NOT NULL CHECK(state IN ('recorded','awaiting_confirmation')),
 created_ms INTEGER NOT NULL, PRIMARY KEY(client,request_id)
) STRICT;
CREATE INDEX request_time ON muse_request(client,created_ms);
CREATE TABLE payment_proposal (
 id TEXT PRIMARY KEY REFERENCES muse_request(result_id), party TEXT NOT NULL,
 paise INTEGER NOT NULL CHECK(paise>0), direction TEXT NOT NULL CHECK(direction IN ('in','out')),
 due TEXT, project TEXT REFERENCES project, decision_ms INTEGER
) STRICT;
CREATE TABLE muse_audit (
 seq INTEGER PRIMARY KEY, client TEXT NOT NULL, resource TEXT NOT NULL, action TEXT NOT NULL,
 status INTEGER NOT NULL, at_ms INTEGER NOT NULL, result_id TEXT
) STRICT;
CREATE INDEX muse_rate ON muse_audit(client,at_ms);
