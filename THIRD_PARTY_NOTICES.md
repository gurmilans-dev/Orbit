# Third-party materials

Orbit-owned source is licensed under [MIT](LICENSE), selected with owner authorization
on 2026-11-06. This document preserves third-party notices; MIT does not replace the
dependencies' own licenses or grant rights in third-party marks.

## Distributed frontend

The production build writes bundled JavaScript dependency notices to
`dist/licenses/dependencies.txt`. Original Bricolage Grotesque and Geist font
notices (SIL OFL 1.1) and the Workbox notice (MIT) are copied from
[`public/licenses/`](public/licenses). Preserve these files when distributing the app.
Fonts are served locally. Lucide icons come from the pinned `lucide-react` package;
its ISC notice is included in the generated dependency notices.

Calendar-file import bundles unmodified `ical.js` 2.2.1 (MPL-2.0). Its full
[license](public/licenses/ical-js-LICENSE.txt) and exact-version
[source availability notice](public/licenses/ical-js-SOURCE.txt) are distributed
in `dist/licenses/` alongside the generated dependency notices. The package source
is available at the URL in that notice; Orbit does not modify covered library files.

The Orbit mark is defined in repository SVG/React code; PNG app icons are generated
by `scripts/icons.mjs`. Five README screenshots were visually reviewed with synthetic
records. These observations establish repository provenance, not independent proof
of trademark clearance. The publication candidate includes repository-created artwork
and synthetic screenshots, and retains the bundled upstream notices. No external
unlicensed artwork or personal backup was introduced.

## Server and development dependencies

`pnpm licenses list --json` inventories the installed dependency licenses. The audit
on Windows found MIT, MIT-0, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, MPL-2.0,
OFL-1.1, BlueOak-1.0.0, CC0-1.0, MIT-or-CC0, CC-BY-4.0 and a combined
Apache-2.0/LGPL-3.0-or-later declaration. No unknown license was reported in that
installed inventory. Optional binaries on other platforms require their own check.

Specific obligations need review for the chosen distribution:

- `web-push` is MPL-2.0; development tools axe and Lightning CSS also use MPL.
  Preserve notices and meet applicable source-availability obligations when
  redistributing covered files, including modifications. See [Mozilla's FAQ](https://www.mozilla.org/en-US/MPL/2.0/FAQ/).
- Sharp's Windows binary declares Apache-2.0 AND LGPL-3.0-or-later. Sharp is used to
  generate icons, not loaded by the browser app. Redistributing development tools,
  native binaries or container images requires a separate obligation review. See
  [Sharp's licensing documentation](https://sharp.pixelplumbing.com/install/#licensing).
- `caniuse-lite` declares CC-BY-4.0; preserve its data attribution if redistributing
  it. Font OFL notices and applicable reserved-name conditions must be retained.

No dependency source was modified during this audit. A metadata inventory cannot
replace a review of the licenses applicable to a particular distribution.
Container image contents and future deployment packages are outside the frontend
notice file. Review their upstream licenses separately; see the audit's release gates.
