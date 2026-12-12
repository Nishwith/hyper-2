# Asset Production Pipeline · Sample 02 (The Cinematic Studio)

## Toolchain Verified
- **Blender:** `5.3.1` (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`), Cycles CUDA (`NVIDIA GeForce RTX 3050 6GB Laptop GPU`) with OpenImageDenoise.
- **FFmpeg / FFprobe:** `9.1-full_build` (`ffmpeg-9.1-full_build/bin/{ffmpeg,ffprobe}.exe`).
- **Node / Frontend Stack:** Node.js `v24.11.0`, Vite `v8.4.0`, React `19.3.1`, GSAP `3.15.1`, `@gsap/react`, `three` (`@types/three`), Playwright `1.66.0`.

## Selected Hybrid Architecture (Option A + Option B)
- **Authoring (Option A):** Articulated Blender 5.3 hard-surface rigs built via `scripts/blender/`:
  - `build_camera.py`: Unbranded modular cinema body with bead-blasted matte black anodized chassis (`0.38–0.56` roughness) and machined CNC cage (`0.30–0.44` roughness), cantilevered bore-holed top handle, brass BNC/XLR connectors, V-mount battery, baseplate, twin 15mm hollow support rods, PL mount turret.
  - `build_lens.py`: 11 independently controllable optical parts along one coherent axis — matte front hood, retainer ring, 4 multi-coated violet AR glass elements, engraved focus barrel (`50MM T1.5`), baffle ring, geared aperture gear collar, 9-blade pivoting mechanical iris diaphragm, brushed stainless rear mount.
  - `build_notebook.py`: Monolithic closed obsidian black leather cover (`+179°` over-top hinge at `t=0`), flattened paper block tucked inside the covers at rest and expanding (`0.44 -> 1.0`) as cover opens, reduced paper blowout (`Value = 0.56`) with `Paper006` cotton relief, 3 arched curved turning storyboard pages, and plum-violet bookmark ribbon.
  - `export_models.py`: Exports compressed `.glb` models (`hxm_camera_and_lens.glb` + `hxm_storyboard_notebook.glb`) into `public/assets/cinematic/models/`. Raw `.blend`, 2K HDRI/PBR textures, and intermediate PNGs remain isolated in `assets-source/`.
- **Runtime Delivery (Option B):** Offline-rendered Cycles CUDA image sequences (`20` samples, adaptive sampling + OpenImageDenoise, `1280×720`) packaged via `scripts/blender/package_sequences.mjs` into lightweight desktop (`1280×720`) and mobile (`720×406`) WebP frames + static posters.

## Sequence Footprint (`108` Frames)
- `camera` (`000..023`, `24` frames): `502.8 KB` desktop (`1280×720`) / `206.3 KB` mobile (`720×406`)
- `exploded-lens` (`000..039`, `40` frames): `782.2 KB` desktop (`1280×720`) / `310.8 KB` mobile (`720×406`)
- `notebook` (`000..043`, `44` frames): `962.9 KB` desktop (`1280×720`) / `381.6 KB` mobile (`720×406`)
- `posters` (`hero-camera.webp`, `beyond-lens.webp`, `brand-strategy.webp`): `84.8 KB` total
