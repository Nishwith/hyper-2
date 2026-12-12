import bpy
import math
import os
import sys
import time
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from configure_lighting import ROOT, clear_scene, configure_render, setup_world_hdri, make_studio_floor, setup_studio_lights
from build_camera import build_cinema_camera
from build_lens import build_cinema_lens, set_lens_explosion
from build_notebook import build_storyboard_notebook, set_notebook_pose


def aim_camera(cam_obj, target_pt):
    direction = Vector(target_pt) - cam_obj.location
    rot_quat = direction.to_track_quat("-Z", "Y")
    cam_obj.rotation_euler = rot_quat.to_euler()


def make_render_camera(loc, target, lens_mm=52.0, shift_x=0.0, shift_y=0.0, fstop=4.0):
    cd = bpy.data.cameras.new("RenderCam")
    cd.lens = lens_mm
    cd.sensor_width = 36.0
    cd.shift_x = shift_x
    cd.shift_y = shift_y
    cd.clip_start = 0.01
    cd.clip_end = 50.0
    cd.dof.use_dof = True
    cd.dof.focus_distance = (Vector(loc) - Vector(target)).length
    cd.dof.aperture_fstop = fstop
    cam = bpy.data.objects.new("RenderCam", cd)
    bpy.context.collection.objects.link(cam)
    cam.location = loc
    aim_camera(cam, target)
    bpy.context.scene.camera = cam
    return cam


def render_to(out_path):
    bpy.context.scene.render.filepath = out_path
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {os.path.basename(out_path)} in {time.time() - t0:.2f}s")


def main():
    out_dir = os.path.join(ROOT, "artifacts", "asset-previews")
    os.makedirs(out_dir, exist_ok=True)
    blend_dir = os.path.join(ROOT, "assets-source", "blender")
    os.makedirs(blend_dir, exist_ok=True)

    # ---- PART A: Camera & Exploded Lens Keyframes ----
    clear_scene()
    configure_render(samples=36, res_x=960, res_y=540)
    setup_world_hdri(strength=0.30, rotation_z=0.55)
    make_studio_floor(z_height=0.0)
    setup_studio_lights("camera")

    cam_rig, lens_parts = build_cinema_camera(with_lens=True)
    # 3/4 view matching Panel 1: lens points left-forward (-X, -Y)
    cam_rig.rotation_euler = (0.0, 0.0, math.radians(-38.0))
    render_cam = make_render_camera(loc=(-0.02, -0.82, 0.175), target=(0.0, -0.05, 0.092), lens_mm=50.0, shift_y=0.042, fstop=5.6)

    # Save camera source .blend
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(blend_dir, "hxm_camera_and_lens.blend"))

    # Keyframe 01: Complete camera, 3/4 view matching Panel 1 margins & headline headroom
    set_lens_explosion(lens_parts, explode_t=0.0, iris_open=0.35, focus_spin=0.0)
    render_to(os.path.join(out_dir, "kf_01_camera_three_quarter.png"))

    # Keyframe 02: Camera rotating toward viewer
    cam_rig.rotation_euler = (0.0, 0.0, math.radians(-10.0))
    cam_rig.location = (0.01, -0.05, 0.0)
    render_cam.location = (-0.01, -0.64, 0.14)
    render_cam.data.shift_y = 0.02
    aim_camera(render_cam, (0.0, -0.05, 0.088))
    render_to(os.path.join(out_dir, "kf_02_camera_front.png"))

    # Keyframe 03: Lens detaching & body receding
    lens_root = lens_parts["root"]
    lens_root.parent = None
    lens_root.scale = (1.12, 1.12, 1.16)
    lens_root.location = (-0.02, -0.15, 0.098)
    lens_root.rotation_euler = (math.radians(-85.0), 0.0, math.radians(-24.0))
    cam_rig.location = (0.14, 0.18, 0.0)
    cam_rig.rotation_euler = (0.0, 0.0, math.radians(-22.0))
    set_lens_explosion(lens_parts, explode_t=0.22, iris_open=0.45, focus_spin=0.45)
    render_cam.location = (-0.02, -0.74, 0.155)
    render_cam.data.shift_y = 0.0
    aim_camera(render_cam, (0.01, -0.02, 0.10))
    render_to(os.path.join(out_dir, "kf_03_lens_detached.png"))

    # Switch to exploded-lens studio lighting for KF 04 & 05
    for obj in list(bpy.data.objects):
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)
    setup_studio_lights("lens")

    # Keyframe 04: Partially exploded lens along diagonal axis
    cam_rig.location = (0.36, 0.45, 0.0)
    lens_root.scale = (1.04, 1.04, 1.04)
    lens_root.location = (0.03, -0.01, 0.135)
    lens_root.rotation_euler = (math.radians(-78.0), 0.0, math.radians(-48.0))
    set_lens_explosion(lens_parts, explode_t=0.52, iris_open=0.55, focus_spin=1.0)
    render_cam.location = (0.0, -0.94, 0.18)
    aim_camera(render_cam, (-0.02, 0.01, 0.13))
    render_to(os.path.join(out_dir, "kf_04_lens_partial_explode.png"))

    # Keyframe 05: Fully exploded lens matching Panel 2 (left empty for headline, all 11 parts cleanly in frame)
    for o in [cam_rig, *cam_rig.children_recursive]:
        o.hide_render = True
    lens_root.scale = (1.0, 1.0, 1.0)
    lens_root.location = (0.035, 0.01, 0.155)
    lens_root.rotation_euler = (math.radians(-76.0), 0.0, math.radians(-54.0))
    set_lens_explosion(lens_parts, explode_t=0.76, iris_open=0.72, focus_spin=1.2)
    render_cam.location = (0.0, -1.08, 0.195)
    aim_camera(render_cam, (-0.045, 0.02, 0.145))
    render_to(os.path.join(out_dir, "kf_05_lens_exploded_full.png"))

    # ---- PART B: Storyboard Notebook Keyframes ----
    clear_scene()
    configure_render(samples=36, res_x=960, res_y=540)
    setup_world_hdri(strength=0.22, rotation_z=0.85)
    make_studio_floor(z_height=0.0)
    setup_studio_lights("notebook")

    nb = build_storyboard_notebook()
    nb["root"].location = (0.08, 0.01, 0.0)
    nb["root"].rotation_euler = (0.0, 0.0, math.radians(-14.0))
    render_cam = make_render_camera(loc=(-0.09, -0.66, 0.34), target=(-0.03, -0.01, 0.055), lens_mm=50.0, fstop=4.8)

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(blend_dir, "hxm_storyboard_notebook.blend"))

    # Keyframe 06: Closed notebook centered in right half
    set_notebook_pose(nb, open_t=0.0, page_turn=0.0)
    nb["root"].location = (0.04, 0.01, 0.0)
    nb["root"].rotation_euler = (0.0, 0.0, math.radians(-24.0))
    render_to(os.path.join(out_dir, "kf_06_notebook_closed.png"))

    # Keyframe 07: Partially opened notebook
    set_notebook_pose(nb, open_t=0.52, page_turn=0.16)
    nb["root"].location = (0.075, 0.01, 0.0)
    nb["root"].rotation_euler = (0.0, 0.0, math.radians(-17.0))
    render_to(os.path.join(out_dir, "kf_07_notebook_partial.png"))

    # Keyframe 08: Fully opened notebook with lifting storyboard pages (Panel 3!)
    set_notebook_pose(nb, open_t=1.0, page_turn=0.42)
    nb["root"].location = (0.09, 0.01, 0.0)
    nb["root"].rotation_euler = (0.0, 0.0, math.radians(-11.0))
    render_to(os.path.join(out_dir, "kf_08_notebook_open_lifting.png"))


if __name__ == "__main__":
    main()
