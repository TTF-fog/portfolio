# Board display models

These binary glTF 2.0 files use source CAD geometry, not generic board stand-ins. Both have their bounding-box center at `(0, 0, 0)`, source top facing `+Y`, and maximum dimension `1.8`. Geometry and normals are transformed into the assets. No viewer-side rotation or scale is needed for `camera-orbit="30deg 55deg auto"`.

| Asset | Bytes | Triangles | Display meshes | Dimensions, X × Y × Z |
| --- | ---: | ---: | ---: | --- |
| `uecg.glb` | 3,145,936 | 113,214 | 17 | 1.800 × 0.640 × 1.668 |
| `pico2probe.glb` | 2,603,284 | 69,843 | 18 | 0.932 × 0.260 × 1.800 |

## Sources and conversion

- [TTF-fog/uECG](https://github.com/TTF-fog/uECG/tree/2255d777c970e4b7e605516ef8e3fc9296cfe9d1), commit `2255d777c970e4b7e605516ef8e3fc9296cfe9d1`.
  - Tessellated `3d-models/uECG_real_final_trust.step` directly. The alternate `uECG.step` also lacks the USB connector.
  - Added the repo's `3d-models/USB-C_SMD-TYPE-C-31-M-12_1.step` using the placement recorded in `uECG.PcbDoc`, `ComponentBodies6/Data`: `MODEL.2D.X=2545.6378mil`, `MODEL.2D.Y=2179.9843mil`, `MODEL.3D.DZ=59.0551mil`, and `MODEL.3D.ROTZ=270.000`. These values are retained in the converter config. The source connector standoff is preserved.
  - Preserved source solid colors, with neutral gray where STEP supplies no color. The source assembly's radio module is on the bottom, unlike some older repo renders. This export keeps the CAD top facing up.
- [TTF-fog/Pico2Probe](https://github.com/TTF-fog/Pico2Probe/tree/5079f532cf1baa01ba54ee2b5f71e987258afc54), commit `5079f532cf1baa01ba54ee2b5f71e987258afc54`.
  - Read `PCB/design_files/Pico2Probe.kicad_pcb` without modifying it. No KiCad executable was available.
  - Extruded the actual `Edge.Cuts` lines/arcs by the source's 1.6 mm thickness. Cut source pad/via drills and generated source copper pad shapes. Used muted green for the substrate and gold for pads.
  - Decoded the board's base64/zstd-embedded STEP files and applied footprint positions/angles plus model offsets, rotations and scales. Source STEP colors are retained.
  - Resolved U2's stale external SOT-89 path to the board's embedded `SOT-89-3.step`. No generic replacement body was created.
  - Downloaded the two stock models referenced by the source footprints, `JST_SH_SM03B-SRSS-TB_1x03-1MP_P1.00mm_Horizontal.step` and `LED_0603_1608Metric.step`, from [KiCad packages3D](https://gitlab.com/kicad/libraries/kicad-packages3D/-/tree/706ebf838bc436fbfd8ff19ad9da44e89574bc11), commit `706ebf838bc436fbfd8ff19ad9da44e89574bc11`.

STEP tessellation uses `occt-import-js`, with 0.04 mm absolute linear deflection and 0.3 rad angular deflection. Three.js builds the source-derived PCB substrate/pads. glTF Transform writes GLB, deduplicates materials, joins compatible geometry, and removes unused data. The files need no compression extensions or external textures.

## Known limits

- Pico2Probe L2, `AOTA-B201610S3R3-101-T`, references an unavailable external WRL. Its body is omitted; its source pads remain. There is no invented inductor body.
- Pico2Probe silkscreen, routed traces, filled copper zones, solder fillets, and plated hole walls are not exported. Footprints without assigned component models remain pad-only.
- uECG retains the STEP assembly's simplified bodies and omissions of copper/silkscreen. J1/J3 bodies are absent from that source assembly. This is a display mesh, not a complete manufacturing assembly.
- The two project repositories contain no top-level license file at the pinned commits. Public availability is not a blanket redistribution license. Confirm the board owner's permission for the intended use. KiCad's added stock models use [CC-BY-SA 4.0 with the electronic-design exception](https://gitlab.com/kicad/libraries/kicad-packages3D/-/blob/706ebf838bc436fbfd8ff19ad9da44e89574bc11/LICENSE.md).

## Rebuild and verify

From the workspace root, with Node.js 24+ including zstd support, Bun, Git, and curl:

```sh
node portfolio/scripts/convert-board-models.mjs --setup
```

This installs pinned converter dependencies into `portfolio/.cache/tooling`, checks out the pinned source commits under `portfolio/.cache`, downloads the pinned stock models, and rebuilds both public assets. The app's package files are not involved. Later runs can omit `--setup`. Use `--inspect` to list the Pico board's embedded models and footprint assignments.

The converter runs Khronos glTF Validator before writing each output and saves a geometry/missing-model report to `portfolio/.cache/board-models-report.json`. Both current assets pass with zero errors and zero warnings. Separate checks confirmed centered bounds and a 1.8-unit maximum dimension after optimization. Both assets were also loaded and visually inspected in model-viewer 4.4.0 at the requested camera orbit.
