# Board display models

These binary glTF 2.0 files use source CAD geometry, not generic board stand-ins. Both have their bounding-box center at `(0, 0, 0)`, source top facing `+Y`, and maximum dimension `1.8`. Geometry and normals are transformed into the assets. No viewer-side rotation or scale is needed for `camera-orbit="30deg 55deg auto"`.

| Asset | Bytes | Triangles | Display meshes | Dimensions, X × Y × Z |
| --- | ---: | ---: | ---: | --- |
| `uecg.glb` | 3,159,216 | 113,564 | 15 | 1.800 × 0.497 × 1.668 |
| `pico2probe.glb` | 2,603,284 | 69,843 | 18 | 0.932 × 0.260 × 1.800 |

## Sources and conversion

- User-supplied `file-uECG.step`, preserved byte-for-byte as [`scripts/source-models/uECG.step`](../../scripts/source-models/uECG.step), 6,680,046 bytes.
  - STEP header: `uECG.step`, timestamp `2026-11-30T21:27:56+05:30`, originating system `Autodesk Translation Framework v15.17.0.0`.
  - Source SHA-256: `55a61a23e85cb24d9b1478ecd598f5f92ce5870296972d6c768480bd58d6546b`. The converter verifies this hash before tessellation.
  - Tessellated only this assembly, including its existing USB-C body and placement. No separate USB geometry, PCB placement adjustment, or other component geometry is appended. The older repository STEP and USB placement config are no longer used.
  - Imported 235 source meshes. Before normalization, oriented bounds are 20.396203 × 5.635820 × 18.900983 mm, X × Y × Z. Source top remains up, including the source assembly's bottom-mounted bodies.
  - Preserved source solid/face colors, with neutral gray where STEP supplies no color.
- [TTF-fog/Pico2Probe](https://github.com/TTF-fog/Pico2Probe/tree/5079f532cf1baa01ba54ee2b5f71e987258afc54), commit `5079f532cf1baa01ba54ee2b5f71e987258afc54`.
  - Read `PCB/design_files/Pico2Probe.kicad_pcb` without modifying it. No KiCad executable was available.
  - Extruded the actual `Edge.Cuts` lines/arcs by the source's 1.6 mm thickness. Cut source pad/via drills and generated source copper pad shapes. Used muted green for the substrate and gold for pads.
  - Decoded the board's base64/zstd-embedded STEP files and applied footprint positions/angles plus model offsets, rotations and scales. Source STEP colors are retained.
  - Resolved U2's stale external SOT-89 path to the board's embedded `SOT-89-3.step`. No generic replacement body was created.
  - Downloaded the two stock models referenced by the source footprints, `JST_SH_SM03B-SRSS-TB_1x03-1MP_P1.00mm_Horizontal.step` and `LED_0603_1608Metric.step`, from [KiCad packages3D](https://gitlab.com/kicad/libraries/kicad-packages3D/-/tree/706ebf838bc436fbfd8ff19ad9da44e89574bc11), commit `706ebf838bc436fbfd8ff19ad9da44e89574bc11`.

STEP tessellation uses `occt-import-js`, with 0.04 mm absolute linear deflection and 0.3 rad angular deflection. For Pico2Probe, Three.js builds the source-derived PCB substrate/pads. glTF Transform writes GLB, deduplicates materials, joins compatible geometry, and removes unused data. The files need no compression extensions or external textures.

### Asset SHA-256

- `uecg.glb`: `49dd045575895822aafe7d70e61705bf2d5cf4ed207c28c293c561b0e921f0b5`.
- `pico2probe.glb`: `8a1682d60c7b424ba98966d840950a7e541b3006c9a8cbc4b2827a94667f0eee`, unchanged by the uECG replacement.

## Known limits

- Pico2Probe L2, `AOTA-B201610S3R3-101-T`, references an unavailable external WRL. Its body is omitted; its source pads remain. There is no invented inductor body.
- Pico2Probe silkscreen, routed traces, filled copper zones, solder fillets, and plated hole walls are not exported. Footprints without assigned component models remain pad-only.
- uECG retains the supplied assembly's simplified bodies and placements. Missing source detail is not reconstructed. CAD textures/decals and physical material properties are not reproduced; the display uses shared roughness and metallic settings. This is a display mesh, not a verified manufacturing assembly.
- The user-supplied uECG STEP includes no license grant. Pico2Probe's repository contains no top-level license file at the pinned commit. Confirm the owners' permission for the intended use. KiCad's added stock models use [CC-BY-SA 4.0 with the electronic-design exception](https://gitlab.com/kicad/libraries/kicad-packages3D/-/blob/706ebf838bc436fbfd8ff19ad9da44e89574bc11/LICENSE.md).

## Rebuild and verify

From the workspace root, with Node.js 24+ including zstd support and Bun, rebuild only uECG without touching Pico:

```sh
node portfolio/scripts/convert-board-models.mjs --setup --uecg-only
```

This installs pinned converter dependencies into `portfolio/.cache/tooling` and reads the persistent STEP from `scripts/source-models`. It needs no uECG repository checkout or separate connector model. The app's package files are not involved. Later runs can omit `--setup`.

To rebuild both assets, omit `--uecg-only`. With `--setup`, this also requires Git and curl, checks out the pinned Pico source under `portfolio/.cache`, and downloads the pinned stock models. Use `--inspect` to list the Pico board's embedded models and footprint assignments.

The converter runs Khronos glTF Validator before writing each output and saves hashes, geometry metrics, and missing-model details for the rebuilt assets to `portfolio/.cache/board-models-report.json`. Both current assets pass with zero errors and zero warnings. Independent GLB checks confirmed finite geometry, unit normals, centered bounds, and a 1.8-unit maximum dimension after optimization. Both assets were loaded and visually inspected in model-viewer 4.4.0 at `30deg 55deg auto` after this replacement. The uECG underside was also inspected at `210deg 125deg auto`.
