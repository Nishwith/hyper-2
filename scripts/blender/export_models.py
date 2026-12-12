import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import bpy
from configure_lighting import ROOT, clear_scene
from build_camera import build_cinema_camera
from build_lens import set_lens_explosion
from build_notebook import build_storyboard_notebook, set_notebook_pose


def export_glb(out_path):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    # Use Draco + WebP texture compression when supported; fallback gracefully if flags differ
    try:
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            export_apply=True,
            export_materials="EXPORT",
            export_yup=True,
            export_image_format="WEBP",
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
        )
    except TypeError:
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            export_apply=True,
            export_materials="EXPORT",
            export_yup=True,
        )
    size_kb = os.path.getsize(out_path) / 1024.0
    print(f"Exported {os.path.relpath(out_path, ROOT)} ({size_kb:.1f} KB)")


def main():
    models_dir = os.path.join(ROOT, "public", "assets", "cinematic", "models")

    clear_scene()
    _, lens_parts = build_cinema_camera(with_lens=True)
    set_lens_explosion(lens_parts, explode_t=0.0, iris_open=0.35, focus_spin=0.0)
    export_glb(os.path.join(models_dir, "hxm_camera_and_lens.glb"))

    clear_scene()
    nb = build_storyboard_notebook()
    set_notebook_pose(nb, open_t=1.0, page_turn=0.45)
    export_glb(os.path.join(models_dir, "hxm_storyboard_notebook.glb"))


if __name__ == "__main__":
    main()
