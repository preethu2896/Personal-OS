# Approved credential procedure — device readiness checkpoint

28 December 2026. Owner approved the documented **60-minute, connectivity-only** generation/verifier/vault/test/revocation procedure. Approval is recorded; it is not being requested again for that unchanged procedure.

## Updated iPhone investigation

The owner has now confirmed Muse-side setup works entirely on iPhone. The Windows requirement below is historical, not an enduring platform restriction. See [MUSE-CONNECTIVITY-IPHONE-PROCEDURE.md](MUSE-CONNECTIVITY-IPHONE-PROCEDURE.md): Web Crypto/Safari primitives and Cloudflare dashboard secret controls are documented; a reviewed isolated helper is not implemented or deployed. No credential has been generated, and mobile physical verification remains pending. The previous blanket prohibition on browser generation is superseded only for the proposed reviewed first-party, memory-only helper, not public generators, console pastes or unreviewed code.

## Current result (previous checkpoint)

**Provisioning has not started.** The owner is on iPhone; the reviewed memory/clipboard-only generator uses Windows PowerShell/.NET on a trusted physical laptop. No production credential was generated, persisted, sent, provisioned or revoked. The 60-minute lifetime has not begun.

The official [Muse security page](https://muse.ai/security-and-privacy) was rechecked publicly. It documents secure credential storage, but does not document an iPhone-native generator plus SHA-256 verifier-only handoff for this flow. That is not proof that no such feature can exist; it is **not verified/supported by the evidence available here**. The owner-confirmed Custom Connector fields establish Bearer entry, not a secure iPhone credential generator/fingerprint export.

Do not improvise a public web generator, browser-console/frontend generator, model-generated password, cloud-VM token download, Notes/message/QR/screenshot transfer, or an undocumented Muse Vault API. No alternative application, paid service or account connection is proposed. In particular, do not generate a short-lived key in the cloud now with no approved way to hand it to the owner's vault.

## Actual verification this checkpoint

- GitHub main remains `0cf471453b64512e4a6d50ae24aa1c0ab007de48`.
- Existing `life-os-today` active version remains `ed08eea7-6895-4fac-b649-464884fb5372`, serving 100% traffic; deployment `ca55ae7d-264e-46fe-9ae1-093263a0adec`.
- Read-only Worker settings match the last verified release, including existing D1/ASSETS bindings and absence of `MUSE_CONNECTIVITY_CONFIG`.
- A real unauthenticated POST to `/api/muse/connectivity` returned **401 `unauthorized`**. No valid credential, personal API, database-record query, provider connection or configuration write was used.
- Existing operator OAuth access was normally refreshed for metadata reads; no new login/scopes or Muse credential was created. No application deployment or migration occurred.
- Browser authentication implementation/configuration is unchanged. The earlier positive trusted-browser checks are recorded in VERIFIED-MUSE-CONNECTIVITY-RELEASE.md; **no fresh owner-session/personal-data check was performed in this checkpoint**.
- Real Muse success, valid-key personal-route denial, credential revocation and a subsequent old-key request are **pending**, not passed. A pre-provisioning 401 is not proof of revocation. The previous isolated security results remain historical evidence, not a new live Muse test.

No application code changed, so application/browser suites were not rerun for this documentation-only checkpoint. No existing auth/device or data record was modified. Source/migrations/infrastructure and the approved production revision are preserved.

## Exact manual continuation when laptop is available

1. Tell the assistant **“My trusted Windows laptop is available.”** Do not send any token or verifier. Reconfirm the approved deployment/verifier state before generation if time has elapsed or other development occurred.
2. On that laptop, disable clipboard history and cross-device clipboard sync; close recording/sharing. Open the existing Worker's secret settings and Muse's genuine secure-entry page on the same device.
3. Follow [MUSE-CONNECTIVITY-PROVISIONING.md](MUSE-CONNECTIVITY-PROVISIONING.md) in a fresh local `powershell.exe -NoProfile -STA` process. The reviewed program generates the random token and verifier only in memory; **the program has not been executed here**.
4. First copy only the verifier descriptor into the existing Worker's runtime Secret `MUSE_CONNECTIVITY_CONFIG`. Preserve every other binding/secret/permission. Verify the configuration update did not replace the approved code.
5. Continue the local program, paste its raw-token clipboard contents **only into Muse Secure Vault**, save, and clear the clipboard. Do not type/paste the raw token into chat, Cloudflare, command arguments, files or logs.
6. Have Muse send the single permitted operation, correlate its actual response nonce/time with server metadata, and check denied personal routes without retrieving records.
7. Remove the verifier and disable/remove only the Life OS test connector. Prove the old credential is rejected and verify existing owner authentication without publishing records. No other Muse connections are changed.

The already granted approval covers this unchanged, one-hour procedure; physical readiness is the blocker. If a materially different iPhone method is proposed, verify its supported capabilities and review it before generating anything. Do not broaden scopes, create permanent credentials or proceed to other integrations.

Exact next step: wait for the owner's trusted Windows laptop (or verifiably supported, reviewed equivalent). Production remains closed to Muse in the meantime. This documentation is checkpointed without a main push/deployment.
