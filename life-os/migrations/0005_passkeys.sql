CREATE TABLE passkey (
 id TEXT PRIMARY KEY, public_key TEXT NOT NULL, counter INTEGER NOT NULL,
 label TEXT NOT NULL UNIQUE, requested_ms INTEGER NOT NULL, approved_ms INTEGER, revoked_ms INTEGER
) STRICT;
CREATE TABLE challenge (
 nonce TEXT PRIMARY KEY, challenge TEXT NOT NULL, action TEXT NOT NULL, expires_ms INTEGER NOT NULL
) STRICT;
CREATE INDEX challenge_expiry ON challenge(expires_ms);
CREATE INDEX session_expiry ON session(expires_ms);
INSERT INTO owner(id,issuer,subject,zone) VALUES(1,'webauthn','private-owner','Asia/Kolkata');
