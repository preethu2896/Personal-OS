CREATE TABLE payments (
 id TEXT PRIMARY KEY, party TEXT NOT NULL, paise INTEGER NOT NULL CHECK(paise>0),
 direction TEXT NOT NULL CHECK(direction IN ('in','out')), due TEXT, project TEXT REFERENCES project
) STRICT;
CREATE TABLE settlement (
 payment TEXT PRIMARY KEY REFERENCES payments, transaction_id TEXT NOT NULL UNIQUE, paid_ms INTEGER NOT NULL
) STRICT;
CREATE TABLE loan (
 id TEXT PRIMARY KEY, name TEXT, outstanding_paise INTEGER CHECK(outstanding_paise>=0),
 next_paise INTEGER CHECK(next_paise>0), next_due TEXT, source TEXT
) STRICT;
INSERT INTO loan VALUES ('canara','Canara Bank education loan',NULL,NULL,NULL,'user'),('second',NULL,NULL,NULL,NULL,NULL);
-- Explicit, exclusive product ownership. No association is active on install.
CREATE TABLE dodo_product (
 mode TEXT NOT NULL CHECK(mode IN ('test','live')), business TEXT NOT NULL, product TEXT NOT NULL,
 project TEXT NOT NULL REFERENCES project, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 PRIMARY KEY(mode,business,product), UNIQUE(mode,business,product,project)
) STRICT;
-- Populated ONLY by a future server-side verified webhook/reconciliation adapter.
CREATE TABLE dodo_event (
 mode TEXT NOT NULL CHECK(mode IN ('test','live')), business TEXT NOT NULL,
 event TEXT NOT NULL, verified_ms INTEGER NOT NULL, PRIMARY KEY(mode,business,event)
) STRICT;
CREATE TABLE dodo_payment (
 mode TEXT NOT NULL, business TEXT NOT NULL, payment TEXT NOT NULL, product TEXT NOT NULL,
 project TEXT NOT NULL, event TEXT NOT NULL, minor INTEGER NOT NULL CHECK(minor>0),
 currency TEXT NOT NULL CHECK(currency GLOB '[A-Z][A-Z][A-Z]'), paid_ms INTEGER NOT NULL,
 PRIMARY KEY(mode,business,payment), UNIQUE(mode,business,event),
 FOREIGN KEY(mode,business,product,project) REFERENCES dodo_product(mode,business,product,project),
 FOREIGN KEY(mode,business,event) REFERENCES dodo_event
) STRICT;
CREATE TABLE dodo_refund (
 mode TEXT NOT NULL, business TEXT NOT NULL, refund TEXT NOT NULL, payment TEXT NOT NULL,
 event TEXT NOT NULL, minor INTEGER NOT NULL CHECK(minor>0), refunded_ms INTEGER NOT NULL,
 PRIMARY KEY(mode,business,refund), UNIQUE(mode,business,event),
 FOREIGN KEY(mode,business,payment) REFERENCES dodo_payment,
 FOREIGN KEY(mode,business,event) REFERENCES dodo_event
) STRICT;
CREATE INDEX refund_parent ON dodo_refund(mode,business,payment);
CREATE TRIGGER refund_cap BEFORE INSERT ON dodo_refund
WHEN NEW.minor > (SELECT minor FROM dodo_payment WHERE mode=NEW.mode AND business=NEW.business AND payment=NEW.payment)
 - COALESCE((SELECT SUM(minor) FROM dodo_refund WHERE mode=NEW.mode AND business=NEW.business AND payment=NEW.payment),0)
BEGIN SELECT RAISE(ABORT,'Refund exceeds payment'); END;
-- Keep original ownership and amounts stable even after disconnect.
CREATE TRIGGER immutable_payment BEFORE UPDATE ON dodo_payment BEGIN SELECT RAISE(ABORT,'Immutable payment'); END;
CREATE TRIGGER immutable_refund BEFORE UPDATE ON dodo_refund BEGIN SELECT RAISE(ABORT,'Immutable refund'); END;
CREATE VIEW project_revenue AS
 SELECT project,currency,SUM(delta) AS net_minor FROM (
 SELECT project,currency,minor AS delta FROM dodo_payment WHERE mode='live'
 UNION ALL
 SELECT p.project,p.currency,-r.minor FROM dodo_refund r JOIN dodo_payment p USING(mode,business,payment)
 WHERE p.mode='live'
 ) GROUP BY project,currency;
CREATE TRIGGER payment_source BEFORE INSERT ON dodo_payment
WHEN NOT EXISTS (SELECT 1 FROM dodo_product WHERE mode=NEW.mode AND business=NEW.business AND product=NEW.product AND project=NEW.project AND active=1)
 OR EXISTS (SELECT 1 FROM dodo_refund WHERE mode=NEW.mode AND business=NEW.business AND event=NEW.event)
BEGIN SELECT RAISE(ABORT,'Invalid payment source'); END;
CREATE TRIGGER refund_source BEFORE INSERT ON dodo_refund
WHEN EXISTS (SELECT 1 FROM dodo_payment WHERE mode=NEW.mode AND business=NEW.business AND event=NEW.event)
BEGIN SELECT RAISE(ABORT,'Event already applied'); END;
