// Temporary owner-only helper. Never a data API or persistent credential store.
export const generatorPath = "/settings/muse-credential-generator";
export const generatorScript = String.raw`(() => {
'use strict';
const el = id => document.getElementById(id);
const generate=el('generate'),verifier=el('verifier'),credential=el('credential');
let token=null,descriptor=null,bytes=null,issued=0,monotonic=0,epoch=0;
const message=text=>{el('status').textContent=text;};
function forget(text){
 epoch++;if(bytes)bytes.fill(0);bytes=null;token=null;descriptor=null;issued=0;
 verifier.disabled=credential.disabled=true;generate.disabled=false;
 el('expiry').textContent='No credential in this page.';message(text);
}
function valid(){
 if(!token)return false;
 if(Date.now()>=issued+3600000||Date.now()<issued-30000||performance.now()-monotonic>=3600000){
  forget('Expired or clock changed. Memory cleared. Tap Clear clipboard; remove any saved verifier before restarting.');return false;
 }return true;
}
function update(){
 if(!valid())return;
 const ms=Math.min(issued+3600000-Date.now(),3600000-(performance.now()-monotonic));
 el('expiry').textContent='Expires '+new Date(issued+3600000).toISOString()+' · '+Math.ceil(ms/60000)+' minutes remaining';
}
generate.addEventListener('click',async()=>{
 if(token||generate.disabled)return;
 if(!window.isSecureContext||!crypto.subtle||!navigator.clipboard?.writeText){message('Secure browser clipboard and Web Crypto are required. No console or display-token fallback.');return;}
 if(!el('ready').checked){message('Confirm both setup pages and clipboard privacy precautions first.');return;}
 const attempt=++epoch;generate.disabled=true;
 try{
  issued=Date.now();monotonic=performance.now();bytes=crypto.getRandomValues(new Uint8Array(48));
  const candidate='los_probe_'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_');
  const input=new TextEncoder().encode(candidate);let digest;
  try{digest=new Uint8Array(await crypto.subtle.digest('SHA-256',input));}finally{input.fill(0);}
  if(attempt!==epoch){digest.fill(0);return;}
  token=candidate;
  descriptor=JSON.stringify({version:1,credentialId:crypto.randomUUID(),tokenSha256:Array.from(digest,x=>x.toString(16).padStart(2,'0')).join(''),enabled:true,issuedAt:issued,expiresAt:issued+3600000});
  digest.fill(0);bytes.fill(0);bytes=null;
  if(!valid())return;verifier.disabled=credential.disabled=false;
  message('Generated locally. Copy verifier to Cloudflare first. Token remains hidden.');update();
 }catch{forget('Generation failed. Nothing displayed. Tap Clear clipboard before retrying.');}
});
function copy(which){
 if(!valid()||document.visibilityState!=='visible')return;
 const attempt=epoch;
 try{
  // Fresh gesture, no await or clipboard read before writing.
  navigator.clipboard.writeText(which==='verifier'?descriptor:token).then(()=>{
   if(attempt!==epoch)return;
   message(which==='verifier'?'Verifier copied. Paste only into Cloudflare Secret MUSE_CONNECTIVITY_CONFIG.':'Credential copied. Paste only into Muse secure entry, then return and tap Clear.');
  },()=>{if(attempt===epoch)message('Copy blocked. Tap this button again. No value will be displayed.');});
 }catch{message('Copy unavailable. Do not use a display or download fallback.');}
}
verifier.addEventListener('click',()=>copy('verifier'));
credential.addEventListener('click',()=>copy('credential'));
el('clear').addEventListener('click',()=>{
 let cleared;try{cleared=navigator.clipboard.writeText('Life OS temporary clipboard cleared');}catch{cleared=Promise.reject();}
 forget('Memory cleared. Checking clipboard overwrite…');el('ready').checked=false;const attempt=epoch;
 cleared.then(()=>{if(attempt===epoch)message('Memory cleared and clipboard overwritten. Remove the Cloudflare verifier to revoke access.');},()=>{if(attempt===epoch)message('Memory cleared; clipboard overwrite blocked. Copy harmless text manually. Remove the Cloudflare verifier.');});
});
window.addEventListener('pagehide',()=>forget('Navigation cleared memory. Clipboard may remain; tap Clear. Remove any saved verifier before restarting.'));
window.addEventListener('pageshow',e=>{if(e.persisted)forget('Restored page has no credential. Tap Clear and remove any saved verifier before restarting.');});
// Hidden alone is app switching, not navigation; preserve the handoff in memory.
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')update();});
setInterval(()=>{if(document.visibilityState==='visible')update();},1000);
})();`;
const css = `:root{color-scheme:light;font-family:system-ui,sans-serif;color:#283243;background:#faf8f2}*{box-sizing:border-box}body{margin:0;padding:calc(20px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom))}main{max-width:560px;margin:0 auto}h1{font:32px Georgia,serif;line-height:1.15}p,li,label{font-size:16px;line-height:1.5}li{margin-bottom:10px}ol{padding-left:24px}button{font:inherit;min-height:48px;width:100%;padding:12px 16px;margin:6px 0;border:1px solid #b8c4d6;border-radius:10px;background:#e8eefb;color:#253a6b;touch-action:manipulation}button:disabled{opacity:.55}button:focus-visible,input:focus-visible{outline:3px solid #315fc3;outline-offset:3px}label{display:flex;align-items:flex-start;gap:12px;padding:12px 0}input{width:24px;height:24px;flex-shrink:0}#status,#expiry{overflow-wrap:anywhere}section{border-top:1px solid #d1d4dc;margin-top:20px;padding-top:12px}.warning{color:#70410c}code{overflow-wrap:anywhere}`;
async function sha(value: string) {
  return btoa(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
      ),
    ),
  );
}
export async function generatorResponse() {
  const [scriptHash, styleHash] = await Promise.all([
    sha(generatorScript),
    sha(css),
  ]);
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="referrer" content="no-referrer"><title>Temporary Muse setup · Life OS</title><style>${css}</style></head><body><main><h1>Temporary Muse setup</h1><p>Owner-only · connectivity check · 60 minutes</p><p class="warning">No credential is shown or saved by this page. Never screenshot the Vault field, paste into chat, or save a token in a file.</p><ol><li>Prepare Cloudflare’s existing Worker Secret form and Muse’s genuine secure-entry page first.</li><li>Turn off Handoff/Universal Clipboard, recording and clipboard managers.</li><li>Generate only when ready. Copy the verifier to Cloudflare, then the credential directly to Muse.</li></ol><label><input id="ready" type="checkbox">Both setup pages are ready and clipboard privacy precautions are complete.</label><button id="generate" type="button">Generate 60-minute credential</button><button id="verifier" type="button" disabled>Copy verifier for Cloudflare</button><button id="credential" type="button" disabled>Copy credential for Muse Vault</button><p id="expiry">No credential generated.</p><p id="status" role="status" aria-live="polite">Nothing has been generated. Generation happens only after your tap.</p><button id="clear" type="button">Clear memory and overwrite clipboard</button><section><h2>Finish safely</h2><p>Copying replaces the system clipboard. Clear does not revoke access: remove only <code>MUSE_CONNECTIVITY_CONFIG</code> from Cloudflare after the test, verify rejection, then remove the Muse test credential.</p><p>Switching apps preserves temporary memory. Refresh, navigation, expiry or Safari tab eviction loses it. Remove any saved verifier before restarting. Browser memory and clipboard erasure cannot be guaranteed.</p></section><noscript>JavaScript is required. No credential can be generated here without it.</noscript></main><script>${generatorScript}</script></body></html>`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
      "CDN-Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Permissions-Policy":
        "clipboard-read=(), clipboard-write=(self), camera=(), microphone=(), geolocation=()",
      "Content-Security-Policy": `default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'sha256-${styleHash}'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; worker-src 'none'`,
    },
  });
}
