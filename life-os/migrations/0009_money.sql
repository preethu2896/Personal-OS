CREATE TABLE finance_record (
 id TEXT PRIMARY KEY, day TEXT NOT NULL, created INTEGER NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>0), type TEXT NOT NULL,
 payload TEXT NOT NULL CHECK(json_valid(payload))
) STRICT;
CREATE INDEX finance_type ON finance_record(type,day);
-- Register existing loan rows, retaining their current editable values.
INSERT INTO finance_record SELECT 'finance-loan-'||id,date('now','+330 minutes'),unixepoch()*1000,1,'loan',json_object('type','loan','loanId',id,'loanKind',CASE WHEN id='canara' THEN 'Education loan' ELSE '' END) FROM loan;
INSERT INTO changes(resource,record_id,revision,deleted) SELECT 'finance',id,revision,0 FROM finance_record;
CREATE TRIGGER settled_money_immutable BEFORE UPDATE ON finance_record
WHEN OLD.type='settlement' OR (OLD.type='transaction' AND EXISTS(SELECT 1 FROM settlement WHERE transaction_id=OLD.id))
BEGIN SELECT RAISE(ABORT,'constraint failed: settled record immutable'); END;
CREATE TRIGGER settled_payment_immutable BEFORE UPDATE ON payments
WHEN EXISTS(SELECT 1 FROM settlement WHERE payment=OLD.id)
BEGIN SELECT RAISE(ABORT,'constraint failed: settled payment immutable'); END;
