import argparse
import math
import os
import sys
import time
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import bpy
from configure_lighting import ROOT, clear_scene, configure_render, setup_world_hdri, make_studio_floor, setup_studio_lights
from build_camera import build_cinema_camera
from build_lens import set_lens_explosion
from build_notebook import build_storyboard_notebook, set_notebook_pose


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / max(1e-6, edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def lerp3(a, b, t):
    return (lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t))


def aim_camera(cam_obj, target_pt):
    direction = Vector(target_pt) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def make_render_camera(lens_mm=50.0, fstop=5.2):
    cd = bpy.data.cameras.new("SeqCam")
    cd.lens = lens_mm
    cd.sensor_width = 36.0
    cd.clip_start = 0.01
    cd.clip_end = 50.0
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cam = bpy.data.objects.new("SeqCam", cd)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    return cam


def set_camera_lens_frame(idx, total_frames, cam_rig, lens_root, lens_parts, render_cam, lights_state):
    # Continuous 48-frame choreography (0..15 -> camera hero/rotation/detach, 16..47 -> exploded lens & iris transit)
    u = idx / max(1, total_frames - 1)

    if idx == 0:
        # Ensure lens starts mounted cleanly for 0..0.33 and unparents at threshold cleanly via world state
        pass

    # Phase 0..0.34: Turn 3/4 (-38 deg) -> frontal (-8 deg) while camera closes in
    t_rot = smoothstep(0.0, 0.34, u)
    # Phase 0.32..0.58: Lens detaches forward out of mount; body pulls back & fades away
    t_detach = smoothstep(0.32, 0.56, u)
    # Phase 0.40..0.74: 11 optical elements separate into full diagonal exploded view (Panel 2 peak around u=0.68..0.80)
    t_exp_up = smoothstep(0.40, 0.74, u)
    # Phase 0.80..1.00: Re-align along optical axis + open iris + camera flies through aperture
    t_align = smoothstep(0.80, 0.96, u)
    t_fly = smoothstep(0.84, 1.00, u)

    explode_t = t_exp_up * (1.0 - 0.82 * t_align) * 0.76
    iris_open = lerp(0.35, 0.76, smoothstep(0.40, 0.76, u))
    iris_open = lerp(iris_open, 1.0, smoothstep(0.82, 0.98, u))
    focus_spin = lerp(0.0, 1.25, smoothstep(0.22, 0.75, u))

    set_lens_explosion(lens_parts, explode_t=explode_t, iris_open=iris_open, focus_spin=focus_spin)

    # Camera body motion: centered-right hero (+0.07 X balances projecting lens) -> pulls back right after detach
    cam_pos = lerp3((0.065, 0.0, 0.0), (0.015, -0.04, 0.0), t_rot)
    cam_pos = lerp3(cam_pos, (0.34, 0.42, 0.0), t_detach)
    cam_rig.location = cam_pos
    cam_rig.rotation_euler = (0.0, 0.0, math.radians(lerp(-38.0, -8.0, t_rot) + lerp(0.0, -14.0, t_detach)))

    hide_body = u >= 0.56
    for o in [cam_rig, *cam_rig.children_recursive]:
        # Only hide camera chassis/cage/rods, never lens parts if still linked
        if o == lens_root or o in lens_root.children_recursive:
            continue
        o.hide_render = hide_body

    # Compute exact mounted lens world coordinates at any camera pose so detaching has zero seam
    rot_z_cam = cam_rig.rotation_euler.z
    cos_z, sin_z = math.cos(rot_z_cam), math.sin(rot_z_cam)
    lx, ly = 0.0, -0.076
    wx_mount = cam_pos[0] + lx * cos_z - ly * sin_z
    wy_mount = cam_pos[1] + lx * sin_z + ly * cos_z

    if u <= 0.32:
        lens_root.location = (wx_mount, wy_mount, 0.084)
        lens_root.rotation_euler = (math.radians(-90.0), 0.0, rot_z_cam)
        lens_root.scale = (1.16, 1.16, 1.24)
    else:
        t_pose = smoothstep(0.32, 0.74, u)
        # Forward slide out of PL mount before angling into exploded diagonal composition
        t_out = smoothstep(0.32, 0.50, u)
        fwd_x, fwd_y = -sin_z * (-0.065 * t_out), cos_z * (-0.065 * t_out)
        detach_loc = (wx_mount + fwd_x, wy_mount + fwd_y, 0.084)
        mid_loc = (0.035, 0.01, 0.155)
        loc_exploded = lerp3(detach_loc, mid_loc, smoothstep(0.38, 0.74, u))
        rot_x = lerp(-90.0, -76.0, t_pose)
        rot_z = lerp(math.degrees(rot_z_cam), -54.0, t_pose)
        # Re-align facing straight toward camera as we fly through aperture
        rot_x = lerp(rot_x, -90.0, t_align)
        rot_z = lerp(rot_z, 0.0, t_align)
        lens_root.location = lerp3(loc_exploded, (0.0, 0.0, 0.155), t_align)
        lens_root.rotation_euler = (math.radians(rot_x), 0.0, math.radians(rot_z))
        sc = lerp(1.16, 1.0, t_pose)
        lens_root.scale = (sc, sc, lerp(1.24, 1.0, t_pose))

    # Smooth light energy crossfade across camera -> exploded-lens (zero 1-frame flash)
    t_light = smoothstep(0.28, 0.62, u)
    for lobj, e_cam, e_lens in lights_state:
        lobj.data.energy = lerp(e_cam, e_lens, t_light)

    # Render camera framing
    cam_loc_hero = (-0.02, -0.82, 0.175)
    cam_tgt_hero = (0.01, -0.04, 0.095)
    cam_loc_front = (-0.01, -0.66, 0.145)
    cam_tgt_front = (0.005, -0.04, 0.092)
    cam_loc_exp = (0.0, -1.08, 0.195)
    cam_tgt_exp = (-0.045, 0.02, 0.145)
    cam_loc_fly = (0.0, -0.22, 0.155)
    cam_tgt_fly = (0.0, 0.15, 0.155)

    if u <= 0.34:
        rc_loc = lerp3(cam_loc_hero, cam_loc_front, t_rot)
        rc_tgt = lerp3(cam_tgt_hero, cam_tgt_front, t_rot)
        render_cam.data.shift_y = lerp(0.045, 0.02, t_rot)
    elif u <= 0.80:
        t_pan = smoothstep(0.34, 0.74, u)
        rc_loc = lerp3(cam_loc_front, cam_loc_exp, t_pan)
        rc_tgt = lerp3(cam_tgt_front, cam_tgt_exp, t_pan)
        render_cam.data.shift_y = lerp(0.02, 0.0, t_pan)
    else:
        rc_loc = lerp3(cam_loc_exp, cam_loc_fly, t_fly)
        rc_tgt = lerp3(cam_tgt_exp, cam_tgt_fly, t_fly)
        render_cam.data.shift_y = 0.0

    render_cam.location = rc_loc
    aim_camera(render_cam, rc_tgt)
    render_cam.data.dof.focus_distance = max(0.08, (Vector(rc_loc) - Vector(lens_root.location)).length)


def set_notebook_frame(idx, total_frames, nb, render_cam):
    u = idx / max(1, total_frames - 1)
    # 0.00..0.18: closed -> rotating into position
    # 0.15..0.58: front cover opens smoothly
    # 0.35..0.88: stacked storyboard curved sheets fan upward & turn dramatically (Panel 3!)
    # 0.88..1.00: foreground storyboard page lifts gently toward viewer as Scene 04 bridge
    t_open = smoothstep(0.12, 0.56, u)
    t_turn = smoothstep(0.28, 0.90, u)
    t_lift = smoothstep(0.84, 1.00, u)

    # Slide notebook slightly right only as front cover swings left open onto floor
    set_notebook_pose(nb, open_t=t_open, page_turn=lerp(0.0, 0.44, t_turn))
    nb["root"].location = lerp3((-0.02, 0.0, 0.0), (0.045, 0.01, 0.0), t_open)
    nb["root"].rotation_euler = (0.0, 0.0, math.radians(lerp(-24.0, -11.0, t_open)))

    rc_loc = lerp3((-0.09, -0.76, 0.38), (-0.11, -0.74, 0.37), t_open)
    rc_loc = lerp3(rc_loc, (-0.06, -0.58, 0.30), t_lift)
    rc_tgt = lerp3((-0.03, 0.01, 0.05), (-0.035, 0.015, 0.065), t_open)
    rc_tgt = lerp3(rc_tgt, (-0.01, 0.03, 0.085), t_lift)

    render_cam.location = rc_loc
    aim_camera(render_cam, rc_tgt)
    render_cam.data.dof.focus_distance = (Vector(rc_loc) - Vector(nb["root"].location)).length


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--benchmark", action="store_true", help="Render 3 benchmark PNG frames only")
    parser.add_argument("--nb-gate", action="store_true", help="Render closed, half-open, full-open notebook gate + matte cam")
    parser.add_argument("--part", choices=["all", "camera", "notebook"], default="all")
    parser.add_argument("--samples", type=int, default=28)
    parser.add_argument("--res-x", type=int, default=1280)
    parser.add_argument("--res-y", type=int, default=720)
    args = parser.parse_args(argv)

    raw_dir = os.path.join(ROOT, "assets-source", "renders_raw")
    cam_raw = os.path.join(raw_dir, "camera_lens")
    nb_raw = os.path.join(raw_dir, "notebook")
    os.makedirs(cam_raw, exist_ok=True)
    os.makedirs(nb_raw, exist_ok=True)

    # Frame indices cleanly partitioned: 0..23 -> camera (24 frames), 24..63 -> exploded-lens (40 frames)
    TOTAL_CAM_LENS = 64
    TOTAL_NOTEBOOK = 44  # 0..43 -> notebook (44 frames)

    # ---- SEQUENCE A: CAMERA -> EXPLODED LENS ----
    if args.part in ("all", "camera"):
        clear_scene()
        configure_render(samples=args.samples, res_x=args.res_x, res_y=args.res_y)
        setup_world_hdri(strength=0.28, rotation_z=0.55)
        make_studio_floor(z_height=0.0)
        from configure_lighting import add_area_light
        # Rig both camera & lens studio lights simultaneously and crossfade energies smoothly
        lights_state = [
            (add_area_light("Cam_Key", (-1.05, -1.2, 1.38), (50, 0, -40), energy=68, size=1.2, size_y=0.8, color=(0.98, 0.98, 1.0), spread=1.25), 68.0, 0.0),
            (add_area_light("Cam_Fill", (-1.45, -0.35, 0.52), (76, 0, -76), energy=14, size=1.0, size_y=0.65, color=(0.86, 0.88, 1.0), spread=1.6), 14.0, 0.0),
            (add_area_light("Cam_Rim", (1.05, 1.15, 1.15), (120, 0, 142), energy=58, size=1.05, size_y=0.4, color=(0.88, 0.92, 1.0), spread=1.15), 58.0, 0.0),
            (add_area_light("Cam_VioletU", (-0.1, 0.45, 0.36), (110, 0, 168), energy=15, size=0.95, size_y=0.45, color=(0.56, 0.34, 0.96), spread=1.35), 15.0, 0.0),
            (add_area_light("Cam_VioletK", (-0.82, -0.95, 0.24), (82, 0, -34), energy=14, size=0.55, size_y=0.45, color=(0.64, 0.40, 1.0), spread=1.25), 14.0, 0.0),
            (add_area_light("Lens_Key", (-0.65, -0.55, 1.35), (28, -18, -12), energy=0.0, size=1.1, size_y=0.65, color=(0.98, 0.98, 1.0), spread=1.05), 0.0, 72.0),
            (add_area_light("Lens_Rim", (0.75, 0.72, 1.25), (125, 0, 145), energy=0.0, size=1.2, size_y=0.38, color=(0.90, 0.93, 1.0), spread=1.0), 0.0, 82.0),
            (add_area_light("Lens_VioletR", (-0.45, 0.55, 0.42), (105, 0, 165), energy=0.0, size=0.85, size_y=0.4, color=(0.56, 0.33, 0.98), spread=1.15), 0.0, 18.0),
            (add_area_light("Lens_VioletF", (-0.75, -0.45, 0.30), (75, 0, -55), energy=0.0, size=0.65, size_y=0.35, color=(0.62, 0.38, 1.0), spread=1.1), 0.0, 12.0),
        ]

        cam_rig, lens_parts = build_cinema_camera(with_lens=True)
        lens_root = lens_parts["root"]
        lens_root.parent = None  # Controlled cleanly in set_camera_lens_frame for unbroken animation curve
        render_cam = make_render_camera(lens_mm=50.0, fstop=5.4)

        indices = [0] if args.nb_gate else ([0, 32] if args.benchmark else list(range(TOTAL_CAM_LENS)))
        for idx in indices:
            set_camera_lens_frame(idx, TOTAL_CAM_LENS, cam_rig, lens_root, lens_parts, render_cam, lights_state)
            out_png = os.path.join(ROOT, "artifacts", "signature-runtime-fix", f"gate_cam_{idx:03d}.png") if args.nb_gate else os.path.join(cam_raw, f"frame_{idx:03d}.png")
            bpy.context.scene.render.filepath = out_png
            t0 = time.time()
            bpy.ops.render.render(write_still=True)
            print(f"[camera_lens {idx:03d}/{TOTAL_CAM_LENS-1}] {time.time() - t0:.2f}s -> {os.path.basename(out_png)}")

    # ---- SEQUENCE B: STORYBOARD NOTEBOOK ----
    if args.part in ("all", "notebook"):
        clear_scene()
        configure_render(samples=args.samples, res_x=args.res_x, res_y=args.res_y)
        setup_world_hdri(strength=0.22, rotation_z=0.85)
        make_studio_floor(z_height=0.0)
        setup_studio_lights("notebook")

        nb = build_storyboard_notebook()
        render_cam = make_render_camera(lens_mm=50.0, fstop=4.8)

        indices = [0] if args.nb_gate else ([24] if args.benchmark else list(range(TOTAL_NOTEBOOK)))
        for idx in indices:
            set_notebook_frame(idx, TOTAL_NOTEBOOK, nb, render_cam)
            out_png = os.path.join(ROOT, "artifacts", "signature-runtime-fix", f"gate_nb_{idx:03d}.png") if args.nb_gate else os.path.join(nb_raw, f"frame_{idx:03d}.png")
            bpy.context.scene.render.filepath = out_png
            t0 = time.time()
            bpy.ops.render.render(write_still=True)
            print(f"[notebook {idx:03d}/{TOTAL_NOTEBOOK-1}] {time.time() - t0:.2f}s -> {os.path.basename(out_png)}")


if __name__ == "__main__":
    main()
