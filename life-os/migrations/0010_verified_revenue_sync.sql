-- Expose only existing verified live gateway records through the shared stream.
-- No connections, payment events or revenue records are created here.
CREATE TRIGGER sync_dodo_payment AFTER INSERT ON dodo_payment WHEN NEW.mode='live'
BEGIN INSERT INTO changes(resource,record_id,revision,deleted) VALUES('dodo','dodo-payment:'||json_array(NEW.business,NEW.payment),1,0); END;
CREATE TRIGGER sync_dodo_refund AFTER INSERT ON dodo_refund WHEN NEW.mode='live'
BEGIN INSERT INTO changes(resource,record_id,revision,deleted) VALUES('dodo','dodo-refund:'||json_array(NEW.business,NEW.refund),1,0); END;
INSERT OR IGNORE INTO changes(resource,record_id,revision,deleted) SELECT 'dodo','dodo-payment:'||json_array(p.business,p.payment),1,0 FROM dodo_payment p JOIN dodo_event e USING(mode,business,event) WHERE p.mode='live' AND e.verified_ms>0;
INSERT OR IGNORE INTO changes(resource,record_id,revision,deleted) SELECT 'dodo','dodo-refund:'||json_array(r.business,r.refund),1,0 FROM dodo_refund r JOIN dodo_event e USING(mode,business,event) WHERE r.mode='live' AND e.verified_ms>0;
