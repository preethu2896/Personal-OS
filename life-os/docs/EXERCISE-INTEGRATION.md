# Exercise reference integration

## Source and permission findings

Pinned source: [talktofit-3d-exercises](https://github.com/cihataykas/talktofit-3d-exercises/tree/af19398b6309c9985e064c4cedbbab2cdc6414cc). Its README explicitly grants MIT use of the players, exercises and body models, including commercial use. Copyright (c) 2026 Mustafa Cihat Aykaş. Gym equipment has a separate MIT grant, copyright (c) 2026 devteamdrew, gym3d commit 6d4d3183bb5e8739a1fef5063fe048bd7049dfdf. Three.js 0.188.0 is MIT. All notices ship with the assets and are linked in the viewer. No brand name/logo was reused as Life OS branding.

The upstream provenance says the author's body models were generated on a paid Tripo plan and released under MIT. The licence explicitly covers them; the author's paid-account history/legal title was not independently audited. Direct access to Tripo's terms was blocked during research, so no independent Tripo warranty is claimed. All motions are authored coded poses with inverse kinematics, not motion capture or medically validated movement. That limitation is visible in the product. These references are not a body scan or a representation of the owner.

The existing Diego Luján García anatomy is unchanged. Body uses actual logged primary/secondary muscle involvement; exercise references illustrate movement and approximate muscle regions. Those roles, geometry and attribution remain separate.

## Catalogue and subset

- Existing library: 127 stable IDs; 0 automatic additions and no renamed historical exercises.
- Matched references: 105, comprising 46 exact IDs and 59 reviewed name variants.
- Unmatched: 22, with explicit no-animation fallback. Detailed IDs and source names: src/exercise-animation-map.json.
- Other source candidates: 575 metadata entries in docs/exercise-candidates.json, not imported as exercises or animation assets.
- Selected male clips only. No female duplicates, full upstream app, logo, mistake UI or all-680 import.

105 motion clips and their required shared dependencies are self-hosted as 361 data files, 41,403,646 bytes total. Largest file is 1,230,912 bytes. Full upstream repository inventory is 310,270,777 bytes. All downloaded sizes, SHA-256 file hashes and embedded rig hashes are verified. No assets are stored in D1. No third-party hosting, R2 or paid service is used at runtime.

Official Cloudflare limits checked: Workers Free has 20,000 asset files per version, with a 25 MiB per-file maximum. This subset fits. Authentication uses run_worker_first, so protected asset requests still consume Worker requests/CPU; static-file billing alone does not make those invocations free of quota. Free request/CPU headroom must be monitored under actual use. Sources: https://developers.cloudflare.com/workers/platform/limits/ and https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ .

## Loading and lifecycle

Selecting an exercise shows instructions, equipment, actual history/PRs and a Load 3D button. No clip/model is fetched until requested. Three.js is in a separate lazy bundle (about 587 KiB uncompressed). A cold bench-press reference fetched eight data files, approximately 2.94 MB; warm loads reused the same-origin cache. Browser measurements are in docs/performance. Network traffic is only to Life OS.

The service worker caches versioned demonstration assets separately, with serialized cache writes and a 32 MiB byte budget. Old entries are evicted; offline playback works for warmed references, while missing/evicted references show an honest reconnect state. Personal records and API responses are never added to this asset cache. Revoking browser access also removes its reference cache. Model data is public licensed reference material, not personal measurements.

The model-only presentation plays while visible, except when reduced motion is preferred. It caps continuous updates at 30/second and DPR at 1.5. The model supports direct horizontal drag/zoom and accessible keyboard view controls; page scrolling remains enabled. Hidden/out-of-view playback pauses. Closing/Back disposes geometry, materials, controls, observers, fetch lifetime and the WebGL context. No continuous 3D rendering is added to Windows widgets.

## Measurements and remaining limits

All 105 selected motions passed a real Chromium WebGL rendering sweep and finite/changing-geometry/rig-hash tests. The sweep took 45.15 seconds in software SwiftShader. A bench-press sample measured 6.84 animation geometry updates/second; this is not physical-device FPS. Reported JS heap after the stress sweep was 58.35 MB, which excludes GPU/native memory. Physical iPhone GPU, battery, thermal and memory testing remain pending. Some coded poses/equipment intersections may need visual refinement; no clinical movement correctness is claimed.

Desktop 1440×900, mobile 390×844 and small mobile 320×720 interaction tests cover playback, pause, restart, rotate, zoom, speed, muscle emphasis, close/disposal, unsupported fallback and offline cache use. The existing Body renderer and actual training distribution remain separately tested.


## Owner UI refinement

The owner requested removal of the entire circled control/status/footer area. The ready viewer now contains only its canvas. Direct tap or Space toggles playback; horizontal drag rotates, pinch/wheel or keyboard +/− zooms, and arrow/Home keys adjust/reset the view. It plays while visible unless reduced motion is preferred, and still pauses/disposes on hiding/closing. Visible playback/speed/muscle menus and reference/footer captions are removed. Required MIT notices remain in the distributed licence files and source. This is a UI-only development-branch refinement, with no merge, deployment or database changes.
