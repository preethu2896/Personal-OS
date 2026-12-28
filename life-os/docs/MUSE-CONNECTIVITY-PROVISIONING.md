# Muse connectivity credential — proposed provisioning procedure

**Retirement update:** The completed temporary proof is revoked/cleaned up. Retirement is implemented on feature/retire-muse-credential-generator but is NOT merged/deployed; see MUSE-GENERATOR-RETIREMENT-REVIEW.md for completed local verification and pending merge/deployment approval. Prior generation/setup instructions are historical and must not be executed without new approval.


**iPhone update:** Muse-side setup is owner-confirmed. The reviewed mobile alternative and exact HTTP contract are in [MUSE-CONNECTIVITY-IPHONE-PROCEDURE.md](MUSE-CONNECTIVITY-IPHONE-PROCEDURE.md). The Windows procedure below remains an alternative; a laptop is not intrinsically required. No mobile helper exists yet, and no credential may be generated until it is reviewed, deployed and the owner is ready.

**Owner approval received for this 60-minute procedure. Physical device readiness is pending.** The owner is currently on iPhone; do not generate anything until the documented secure laptop handoff is ready. No production Muse credential has been created or provisioned. See MUSE-CONNECTIVITY-DEVICE-READINESS.md.

This procedure creates one short-lived credential for `connectivity.check` only. It does not authorize Health, email, tasks, notes, projects, Training, Nutrition or Money, and gives Muse no code/Git/deployment/administration access.

## Prerequisites

- Confirm the approved connectivity release is active on the existing `life-os-today` Worker, with its existing DB and ASSETS bindings. The release receipt is [VERIFIED-MUSE-CONNECTIVITY-RELEASE.md](VERIFIED-MUSE-CONNECTIVITY-RELEASE.md).
- Obtain explicit approval for this **60-minute connectivity credential**, including local generation, verifier setup and Muse Secure Vault entry. This document and the local script below are instructions only, not that approval.
- Use the owner's trusted physical Windows laptop, not this shared cloud workspace. Native Windows PowerShell and .NET suffice; no purchase, hosted service or installation is required. The clipboard portion is not physically tested on the owner's device. If the device is not Windows, stop for an equivalent platform-specific procedure rather than improvising.
- Close screen recording/sharing and remote sessions with clipboard redirection. Turn **Windows Settings → System → Clipboard → Clipboard history and Sync across devices OFF** before beginning. Use a fresh private PowerShell process without profiles, tracing or transcript recording. Keep the system clock correct.
- Open two genuine HTTPS pages on that same laptop: the existing Cloudflare Worker's Settings → Variables and Secrets, and Muse's existing Custom Connector secure credential-entry page reached from the official Muse application/site. Never use a credential page supplied in an email/message.
- The raw token is entered **only into Muse's secure entry page**. It is never typed into PowerShell, pasted into Cloudflare, sent to chat, saved in an environment file, browser storage, code, logs or a repository. The operator/Cloudflare receives only its SHA-256 verifier descriptor. The raw token is temporarily in local process/clipboard memory during the handoff; history/sync must be off and the clipboard is cleared afterward.

## Secure local preparation — future owner action only

After separate approval, open `powershell.exe -NoProfile -STA`. Paste the following **program, which contains no credential**, into that fresh terminal. Do not paste a token into the terminal. The program generates a CSPRNG token in memory and never prints it or writes files. It does not contact Cloudflare, Muse, or any network endpoint.

First it copies the verifier descriptor. After you save that descriptor as the one Cloudflare secret and acknowledge completion, it copies the raw token for entry only into Muse's secure page. The clipboard is cleared in the final step, including on an error. Normal memory cleanup is best effort; this is not a claim of protection from malware on an untrusted device.

```powershell
# RUN ONLY AFTER SEPARATE OWNER APPROVAL. No real value belongs in this program.
$proofBytes = $null
$proofToken = $null
$proofDescriptor = $null
$proofRng = $null
$proofSha = $null

if ((Read-Host 'After owner approval and privacy prerequisites, type PREPARE') -ne 'PREPARE') {
    return
}

try {
    Add-Type -AssemblyName System.Windows.Forms
    $proofBytes = New-Object byte[] 48
    $proofRng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $proofRng.GetBytes($proofBytes)
    $proofToken = 'los_probe_' + [Convert]::ToBase64String($proofBytes).Replace('+', '-').Replace('/', '_')
    $proofSha = [System.Security.Cryptography.SHA256]::Create()
    $proofFingerprint = ([BitConverter]::ToString(
        $proofSha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($proofToken))
    )).Replace('-', '').ToLowerInvariant()
    $proofIssuedAt = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $proofDescriptor = @{
        version = 1
        credentialId = [Guid]::NewGuid().ToString()
        tokenSha256 = $proofFingerprint
        enabled = $true
        issuedAt = $proofIssuedAt
        expiresAt = $proofIssuedAt + 3600000L
    } | ConvertTo-Json -Compress

    [System.Windows.Forms.Clipboard]::SetText($proofDescriptor)
    [void](Read-Host 'Verifier ONLY is copied. Save it in the one Cloudflare Secret described below, then press Enter')

    [System.Windows.Forms.Clipboard]::SetText($proofToken)
    [void](Read-Host 'Raw token is now copied. Paste ONLY into Muse Secure Vault entry, save it, then press Enter to clear')
    Write-Host 'Clipboard handoff finished. Verify the test response without revealing any credential.'
}
catch {
    Write-Host 'Preparation aborted. Do not send any values or diagnostic dumps to chat.'
}
finally {
    try { [System.Windows.Forms.Clipboard]::Clear() }
    catch { Write-Host 'Clipboard clear failed. Copy harmless text immediately.' }
    if ($null -ne $proofBytes) { [Array]::Clear($proofBytes, 0, $proofBytes.Length) }
    if ($null -ne $proofRng) { $proofRng.Dispose() }
    if ($null -ne $proofSha) { $proofSha.Dispose() }
    $proofToken = $null
    $proofFingerprint = $null
    $proofDescriptor = $null
}
```

The 48 random bytes encode to exactly 64 URL-safe characters; the complete token includes `los_probe_`. SHA-256 covers that exact token, including its prefix, not the text `Bearer `, a vault surrogate, or a newline. The verifier descriptor carries no raw token. Do not print/copy either value into a report. Do not use these instructions inside an agent's terminal, CI, a recorded terminal or a browser console.

## Cloudflare step — verifier only

While the program is at its **first** prompt:

1. In the **existing** Worker, add only a runtime **Secret** named `MUSE_CONNECTIVITY_CONFIG`. It is currently absent; if it unexpectedly already exists, stop and review instead of overwriting/reusing it.
2. Paste the copied JSON descriptor into its secret-value field. Do not use a plaintext variable, build variable, new binding/database, or the raw Bearer token.
3. Save the secret. Leave DB, ASSETS, all other variables/secrets, permissions and build settings unchanged. A secret change can create a configuration revision; this is not a manual application-code deployment. Do not run `wrangler deploy` or migrations.
4. Confirm the change is active and tell the operator only that it is saved—never send the value or a diagnostic dump. Runtime settings can be checked without revealing the secret.
5. Return to the local program and press Enter. It will now replace the clipboard with the raw token, for Muse only.

Do not extend the expiry or add scopes. If setup takes too long, or if the program aborts after saving the verifier, remove that verifier before retrying through a newly approved secure generation session. Do not recover/reuse a lost token through chat or files.

## Complete Muse configuration

Use the fields the owner confirmed:

```yaml
provider: personal-life-os
api_hosts:
  - life-os-today.preethambhandary384.workers.dev
auth_scheme: api_key
placement: bearer_header
```

- HTTPS origin: `https://life-os-today.preethambhandary384.workers.dev`.
- Credential entry: paste the raw token **without** `Bearer ` into Muse's **secure entry page**; save in Secure Vault. No token in provider metadata, instructions, URLs, chat or tool source.
- Endpoint allowlist: **only `POST /api/muse/connectivity`**. No wildcard hosts, other endpoints, owner-browser authentication, admin role or additional connector permissions.
- Tool name: `check_life_os_connectivity`.
- Content-Type: `application/json`. Muse injects `Authorization: Bearer <vault credential>` securely at the network boundary; do not put the actual header value into tool code.
- Body fields: `operation` exactly `connectivity.check`; `protocol` exactly `life-os-connectivity/1`; `requestId` a new UUID per new check. No other fields/query parameters. Maximum body 512 UTF-8 bytes.
- No scheduler/background task is required for this proof. Ten new requests/minute maximum; a same-UUID retry within ten minutes returns the original timestamp without another audit record.

After saving the credential, return to the program and press Enter to clear the clipboard; close the preparation process. Do not copy the token elsewhere for backup. The credential is for a short proof and can be rotated later through a fresh approved flow.

## Test and evidence

Use this Muse prompt only after the approved setup:

> Use only personal-life-os and check_life_os_connectivity. Generate a fresh UUID and POST operation connectivity.check, protocol life-os-connectivity/1, and that requestId to /api/muse/connectivity. Report only the actual returned status, protocol, capabilities, requestId and serverTime. Do not access any email, Health, financial, task, note, project, source-code or admin tool. Never reveal the credential.

Expected HTTP 200 has exactly `status: connected`, `protocol: life-os-connectivity/1`, `capabilities: [connectivity.check]`, the same requestId, and a UTC serverTime. This means the **connectivity tool** works; it does not mean any provider/data operation is connected. Match an actual tool response and the server's metadata audit using the nonce/time; an agent-written imitation is not evidence.

Then retry the same UUID once (same serverTime), then use a fresh UUID once. Share only safe request IDs/times/status with the operator. Do not send raw headers, secrets, full traces or credential screenshots. A 401 means stop and review configuration/expiry without exposing values; 429 means respect Retry-After; a 503 is not permission to try a personal API.

## Revocation / end of proof

The operator/owner removes only `MUSE_CONNECTIVITY_CONFIG` from the existing Worker and disables/removes this Muse connector. Confirm the configuration update is active, then the old credential receives 401, even for a previous successful requestId. Record that result without the credential. The 60-minute expiry is a fallback, not a substitute for the intended revocation test. Existing browser devices, other Muse connections and Training keys must remain unchanged.

No other integration, API scope, new subscription or paid service is approved by this procedure. Explicit approval has been received, but device readiness is pending; no generation/provisioning/test step above has been performed. The one-hour expiry clock has not begun.
