# Third-party notices

## Anatomical model

“Male Full Body Ecorche” by Diego Luján García.

- Original model https://sketchfab.com/3d-models/male-full-body-ecorche-ab11ebff89224f03bd75efede1164cf6
- Licence https://creativecommons.org/licenses/by/4.0/
- Source acquisition through Objaverse.
- This project adapts the mesh, grouping, materials and lighting for interactive rendering. The binary model and textures in `life-os/web/studio/` and `Today/studio/` retain this attribution and licence.

This is a reference model. It is not a personal body scan and does not establish medical or anatomical accuracy. Rendering optimization and comprehensive anatomical validation remain acceptance work.

## Fonts

DM Sans and Instrument Serif are distributed under the SIL Open Font License 1.1. Licence texts are in `licenses/`. Some design HTML files embed the same font data.

## Icons

Lucide v0.468.0 is used under the ISC licence. Source headers retain the notices. The corresponding licence is included in `licenses/`.

## Application dependencies

Dependency versions are recorded in `life-os/package-lock.json`. Each package retains its own licence. Installed dependencies and generated bundles are not part of this repository.

## Exercise demonstration viewer (separate from Health Body anatomy)

The selected male exercise clips, rigs, texture and player code are from [talktofit-3d-exercises](https://github.com/cihataykas/talktofit-3d-exercises) at `af19398b6309c9985e064c4cedbbab2cdc6414cc`. Copyright (c) 2026 Mustafa Cihat Aykaş, MIT. The upstream README explicitly grants MIT for players, exercises and body models. Its provenance describes body models generated on the author's paid Tripo plan, coded motions, and approximate surface muscle regions. This is the upstream author's permission/provenance statement; the author's generation account and any legal title warranty were not independently audited. These coded motions are not medically validated guidance.

Selected `gym-*` equipment comes from gym3d, copyright (c) 2026 devteamdrew, MIT, upstream commit `6d4d3183bb5e8739a1fef5063fe048bd7049dfdf`. Three.js is MIT, copyright (c) 2010–2026 three.js authors. Full licence texts ship in `life-os/web/demos/talktofit-af19398/LICENSES.txt`. The TalktoFit name and logo are excluded; its branding and demo site were not copied. Life OS renderer adaptations add lifecycle controls, frame/DPR caps, rotation/zoom controls and bounded lazy caching.

The Diego Luján García Body anatomy and its original attribution remain unchanged. The exercise demonstrator does not replace that anatomy or represent the owner's body.
