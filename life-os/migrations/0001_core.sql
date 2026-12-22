-- Single owner. No bootstrap identity, grants or integrations.
CREATE TABLE owner (
  id INTEGER PRIMARY KEY CHECK(id=1), issuer TEXT NOT NULL, subject TEXT NOT NULL,
  zone TEXT NOT NULL, water_target_ml INTEGER NOT NULL DEFAULT 2500 CHECK(water_target_ml>0),
  conceal_amounts INTEGER NOT NULL DEFAULT 1 CHECK(conceal_amounts IN (0,1))
) STRICT;
CREATE TABLE session (
  token_hash TEXT PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES owner,
  device TEXT NOT NULL, expires_ms INTEGER NOT NULL, revoked_ms INTEGER
) STRICT;
CREATE TABLE project (id TEXT PRIMARY KEY, name TEXT NOT NULL, status TEXT, objective TEXT, next_step TEXT) STRICT;
INSERT INTO project(id,name,status) VALUES
 ('korvio','Korvio',NULL),('zipora','Zipora',NULL),('submitfarm','SubmitFarm',NULL),
 ('careerradar','CareerRadar',NULL),('inklayer','InkLayer','undecided'),('jobs','Jobs',NULL);
CREATE TABLE tasks (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, project TEXT REFERENCES project, due TEXT,
 parent TEXT REFERENCES tasks, completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0,1)),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0)
) STRICT;
CREATE INDEX outstanding ON tasks(completed,due);
CREATE TABLE priority (
 day TEXT NOT NULL, slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 3),
 task TEXT NOT NULL REFERENCES tasks, PRIMARY KEY(day,slot), UNIQUE(day,task)
) STRICT;
CREATE TABLE notes (id TEXT PRIMARY KEY, body TEXT NOT NULL, project TEXT REFERENCES project, day TEXT NOT NULL) STRICT;
CREATE TABLE schedule (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL CHECK(end_ms>start_ms),
 calendar TEXT, event TEXT, task TEXT REFERENCES tasks, UNIQUE(calendar,event),
 CHECK((calendar IS NULL)=(event IS NULL))
) STRICT;
CREATE TABLE feature_evidence (
 task TEXT NOT NULL REFERENCES tasks, stage TEXT NOT NULL CHECK(stage IN ('implemented','local','production')),
 reference TEXT NOT NULL, checked_ms INTEGER, PRIMARY KEY(task,stage)
) STRICT;
CREATE TABLE water (id TEXT PRIMARY KEY, ml INTEGER NOT NULL CHECK(ml BETWEEN 1 AND 10000), at_ms INTEGER NOT NULL) STRICT;
CREATE TABLE sleep (id TEXT PRIMARY KEY, start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL CHECK(end_ms>start_ms)) STRICT;
CREATE INDEX water_time ON water(at_ms);
CREATE INDEX wake_time ON sleep(end_ms);
CREATE TABLE steps (
 day TEXT NOT NULL, zone TEXT NOT NULL, source TEXT NOT NULL CHECK(source IN ('apple','manual')),
 total INTEGER NOT NULL CHECK(total>=0), measured_ms INTEGER NOT NULL, synced_ms INTEGER,
 PRIMARY KEY(day,zone,source), CHECK((source='apple')=(synced_ms IS NOT NULL))
) STRICT;
CREATE TABLE mailbox_item (
 account TEXT NOT NULL CHECK(account IN ('korvio','personal')), message_id TEXT NOT NULL,
 category TEXT NOT NULL, priority TEXT NOT NULL CHECK(priority IN ('high','low')),
 updated_ms INTEGER NOT NULL, PRIMARY KEY(account,message_id)
) STRICT;
CREATE TABLE sync_cursor (provider TEXT NOT NULL, account TEXT NOT NULL, cursor TEXT, last_success_ms INTEGER, PRIMARY KEY(provider,account)) STRICT;
CREATE TABLE changes (
 seq INTEGER PRIMARY KEY AUTOINCREMENT, resource TEXT NOT NULL, record_id TEXT NOT NULL,
 revision INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0 CHECK(deleted IN (0,1)),
 UNIQUE(resource,record_id,revision)
) STRICT;
CREATE TABLE widget_preferences (
 device TEXT NOT NULL, widget TEXT NOT NULL, size TEXT NOT NULL CHECK(size IN ('small','medium','large')),
 pinned INTEGER NOT NULL CHECK(pinned IN (0,1)), PRIMARY KEY(device,widget)
) STRICT;
