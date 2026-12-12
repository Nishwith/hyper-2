import bpy
import bmesh
import math
from mathutils import Vector, Matrix
from configure_lighting import ROOT, set_bsdf_input
from build_lens import make_anodized_metal, build_cinema_lens, spin_profile, _finish_mesh


def make_grip_leather():
    import os
    mat = bpy.data.materials.new("CamGripLeather")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.025, 0.025, 0.030, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.62

    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (6.0, 6.0, 6.0)
    nor_path = os.path.join(ROOT, "assets-source", "textures", "leather", "fabric_leather_02_nor_gl.jpg")
    rough_path = os.path.join(ROOT, "assets-source", "textures", "leather", "fabric_leather_02_Rough.jpg")

    if os.path.exists(nor_path):
        ntex = nt.nodes.new("ShaderNodeTexImage")
        ntex.image = bpy.data.images.load(nor_path, check_existing=True)
        ntex.image.colorspace_settings.name = "Non-Color"
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 0.45
        nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], ntex.inputs["Vector"])
        nt.links.new(ntex.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    if os.path.exists(rough_path):
        rtex = nt.nodes.new("ShaderNodeTexImage")
        rtex.image = bpy.data.images.load(rough_path, check_existing=True)
        rtex.image.colorspace_settings.name = "Non-Color"
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = 0.45
        mr.inputs["To Max"].default_value = 0.78
        nt.links.new(mapping.outputs["Vector"], rtex.inputs["Vector"])
        nt.links.new(rtex.outputs["Color"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_beveled_box(name, size_xyz, loc, mat, bevel=0.0022, segs=3, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size_xyz
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=segs, affect="EDGES", clamp_overlap=True)
    return _finish_mesh(bm, name, mat, smooth=True, bevel_width=0.0, parent=parent, loc=loc)


def add_cylinder(name, r, depth, loc, rot=(0, 0, 0), mat=None, segs=36, bevel=0.0005, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=r, depth=depth)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    obj = _finish_mesh(bm, name, mat, smooth=True, bevel_width=0.0, parent=parent, loc=loc)
    obj.rotation_euler = rot
    return obj


def add_hollow_tube(name, r_outer, r_inner, length, loc, rot=(0, 0, 0), mat=None, parent=None):
    # Oriented along local Z before rotation
    obj = spin_profile(
        name,
        [(r_inner, -length * 0.5), (r_outer, -length * 0.5), (r_outer, length * 0.5), (r_inner, length * 0.5), (r_inner, -length * 0.5)],
        mat, steps=48, bevel_width=0.00035, parent=parent, loc=loc
    )
    obj.rotation_euler = rot
    return obj


def punch_holes(target_obj, cutter_specs):
    # cutter_specs: list of (loc, rot_euler, radius, depth)
    cutters = []
    for idx, (loc, rot, r, depth) in enumerate(cutter_specs):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r, radius2=r, depth=depth)
        mesh = bpy.data.meshes.new(f"_cut_{target_obj.name}_{idx}")
        bm.to_mesh(mesh)
        bm.free()
        c_obj = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.collection.objects.link(c_obj)
        c_obj.location = loc
        c_obj.rotation_euler = rot
        cutters.append(c_obj)

    # Join cutters into one mesh for a single clean boolean pass
    if cutters:
        bpy.ops.object.select_all(action="DESELECT")
        for c in cutters:
            c.select_set(True)
        bpy.context.view_layer.objects.active = cutters[0]
        if len(cutters) > 1:
            bpy.ops.object.join()
        joined = bpy.context.view_layer.objects.active

        mod = target_obj.modifiers.new("CheeseHoles", "BOOLEAN")
        mod.operation = "DIFFERENCE"
        mod.solver = "EXACT" if hasattr(mod, "solver") else "FAST"
        mod.object = joined

        bpy.context.view_layer.objects.active = target_obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(joined, do_unlink=True)


def build_cinema_camera(name="CinemaCameraRig", with_lens=True):
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)

    # Bead-blasted cinema black anodized body & machined aluminum cage (eliminates plastic-like gloss)
    mat_chassis = make_anodized_metal("CamChassis", (0.022, 0.024, 0.030, 1.0), metallic=0.82, rough_min=0.38, rough_max=0.56, bump=0.09)
    mat_cage = make_anodized_metal("CamCageCNC", (0.048, 0.050, 0.058, 1.0), metallic=0.90, rough_min=0.30, rough_max=0.44, bump=0.06)
    mat_steel = make_anodized_metal("CamSteel", (0.56, 0.58, 0.63, 1.0), metallic=0.98, rough_min=0.14, rough_max=0.24, bump=0.02)
    mat_brass = make_anodized_metal("CamBrassBNC", (0.64, 0.49, 0.24, 1.0), metallic=0.98, rough_min=0.18, rough_max=0.28, bump=0.02)
    mat_grip = make_grip_leather()
    mat_rec = bpy.data.materials.new("CamRecAccent")
    mat_rec.use_nodes = True
    bsdf_r = mat_rec.node_tree.nodes.get("Principled BSDF")
    bsdf_r.inputs["Base Color"].default_value = (0.58, 0.36, 0.96, 1.0)
    set_bsdf_input(bsdf_r, ["Emission Color", "Emission"], (0.58, 0.36, 0.96, 1.0))
    set_bsdf_input(bsdf_r, ["Emission Strength"], 2.2)

    # Coordinate frame:
    # Z = 0 is ground floor. Camera baseplate sits at Z = 0.002..0.022.
    # Camera body spans Z = 0.024..0.144 (center Z = 0.084), Y = -0.068 (front) .. +0.068 (rear)
    # Optical axis height Z = 0.084, pointing along -Y!

    # 1. Modular Camera Core Chassis
    body = add_beveled_box("Cam_BodyCore", (0.112, 0.132, 0.114), (0, 0.002, 0.084), mat_chassis, bevel=0.0045, segs=3, parent=root)

    # Grip inlay panel on left/right sides (local Z=0 relative to body)
    add_beveled_box("Cam_GripPanelR", (0.006, 0.072, 0.076), (0.055, 0.005, 0.0), mat_grip, bevel=0.0018, segs=2, parent=body)
    add_beveled_box("Cam_GripPanelL", (0.006, 0.072, 0.076), (-0.055, 0.005, 0.0), mat_grip, bevel=0.0018, segs=2, parent=body)

    # 2. Machined Side & Top CNC Cheese-Plate Cage Frame
    # Right side cage plate (+X face, visible in 3/4 view!)
    cage_r = add_beveled_box("Cam_CageRight", (0.010, 0.138, 0.122), (0.062, 0.0, 0.084), mat_cage, bevel=0.0016, segs=2, parent=root)
    hole_specs_r = []
    # Vertical grid of 1/4"-20 & lightening holes along cage rails
    for y in (-0.056, -0.036, 0.036, 0.056):
        for z in (0.038, 0.058, 0.078, 0.098, 0.118, 0.134):
            hole_specs_r.append(((0.062, y, z), (0, math.pi * 0.5, 0), 0.0036, 0.024))
    # Central recessed pocket window for connectors/dials
    for y in (-0.014, 0.014):
        for z in (0.134, 0.038):
            hole_specs_r.append(((0.062, y, z), (0, math.pi * 0.5, 0), 0.0032, 0.024))
    punch_holes(cage_r, hole_specs_r)

    # Left side cage plate
    cage_l = add_beveled_box("Cam_CageLeft", (0.010, 0.138, 0.122), (-0.062, 0.0, 0.084), mat_cage, bevel=0.0016, segs=2, parent=root)
    hole_specs_l = [((-0.062, y, z), (0, math.pi * 0.5, 0), 0.0036, 0.024) for y in (-0.052, 0.0, 0.052) for z in (0.044, 0.084, 0.124)]
    punch_holes(cage_l, hole_specs_l)

    # Top & Bottom cage rails connecting left & right plates
    cage_top = add_beveled_box("Cam_CageTop", (0.134, 0.138, 0.011), (0, 0.0, 0.145), mat_cage, bevel=0.0015, segs=2, parent=root)
    punch_holes(cage_top, [((x, y, 0.145), (0, 0, 0), 0.0038, 0.024) for x in (-0.036, 0, 0.036) for y in (-0.045, 0, 0.045)])

    # 3. Cantilevered CNC Top Handle (signature silhouette from Panel 1!)
    handle_arm = add_beveled_box("Cam_TopHandleArm", (0.028, 0.145, 0.020), (0, -0.012, 0.192), mat_cage, bevel=0.0035, segs=3, parent=root)
    # Riser neck from top cage to handle
    add_beveled_box("Cam_TopHandleNeck", (0.026, 0.034, 0.042), (0, 0.036, 0.168), mat_cage, bevel=0.0025, segs=2, parent=root)
    # Angled front strut
    strut = add_beveled_box("Cam_TopHandleStrut", (0.022, 0.022, 0.048), (0, -0.028, 0.168), mat_cage, bevel=0.002, segs=2, parent=root)
    strut.rotation_euler.x = math.radians(24)
    # Weight-reduction bore holes along top handle
    punch_holes(handle_arm, [((0, y, 0.192), (0, math.pi * 0.5, 0), 0.0052, 0.04) for y in (-0.064, -0.044, -0.024, -0.004, 0.016, 0.036)])
    # Cold-shoe & thumbscrew on handle front
    add_cylinder("Cam_HandleBolt", 0.0065, 0.012, (0.016, -0.028, 0.188), (0, math.pi * 0.5, 0), mat_steel, parent=root)

    # 4. Machined Baseplate Riser & Twin Hollow 15mm Support Rods
    add_beveled_box("Cam_Baseplate", (0.128, 0.148, 0.022), (0, -0.004, 0.013), mat_cage, bevel=0.002, segs=2, parent=root)
    add_beveled_box("Cam_RodClamp", (0.092, 0.042, 0.026), (0, -0.072, 0.016), mat_chassis, bevel=0.0018, segs=2, parent=root)
    # Twin 15mm hollow metallic matte rods resting cleanly above floor
    add_hollow_tube("Cam_Rod_L", 0.0075, 0.0054, 0.255, (-0.030, -0.070, 0.017), (math.pi * 0.5, 0, 0), mat_cage, parent=root)
    add_hollow_tube("Cam_Rod_R", 0.0075, 0.0054, 0.255, (0.030, -0.070, 0.017), (math.pi * 0.5, 0, 0), mat_cage, parent=root)

    # 5. Side Precision Connectors (Brass/Gold SDI BNC, LEMO, XLR, Dials, Hex Bolts)
    # Two stacked brass/steel BNC coaxial ports on right cheek
    for idx, z in enumerate((0.064, 0.094)):
        add_cylinder(f"Cam_BNC_Base_{idx}", 0.009, 0.012, (0.065, 0.014, z), (0, math.pi * 0.5, 0), mat_steel, parent=root)
        add_cylinder(f"Cam_BNC_Core_{idx}", 0.0055, 0.015, (0.067, 0.014, z), (0, math.pi * 0.5, 0), mat_brass, parent=root)
    # Mini-XLR 5-pin port forward of BNCs
    add_cylinder("Cam_XLR_Collar", 0.0115, 0.010, (0.064, -0.014, 0.072), (0, math.pi * 0.5, 0), mat_steel, parent=root)
    add_cylinder("Cam_XLR_Core", 0.0082, 0.012, (0.065, -0.014, 0.072), (0, math.pi * 0.5, 0), mat_chassis, parent=root)
    # Rotary dial & subtle violet REC indicator
    add_cylinder("Cam_SideDial", 0.0085, 0.012, (0.064, -0.015, 0.106), (0, math.pi * 0.5, 0), mat_cage, segs=24, parent=root)
    add_cylinder("Cam_RecDot", 0.0022, 0.004, (0.067, -0.036, 0.118), (0, math.pi * 0.5, 0), mat_rec, segs=16, bevel=0.0, parent=root)

    # Tiny stainless hex bolts along cage corners
    for idx, (y, z) in enumerate([(-0.056, 0.145), (0.056, 0.145), (-0.056, 0.028), (0.056, 0.028)]):
        add_cylinder(f"Cam_Bolt_{idx}", 0.0028, 0.005, (0.068, y, z), (0, math.pi * 0.5, 0), mat_steel, segs=6, bevel=0.0003, parent=root)

    # 6. Rear V-Mount Battery Module
    add_beveled_box("Cam_BatteryPack", (0.096, 0.052, 0.118), (0, 0.096, 0.088), mat_chassis, bevel=0.0035, segs=3, parent=root)
    add_beveled_box("Cam_BatteryPlate", (0.082, 0.012, 0.105), (0, 0.068, 0.088), mat_cage, bevel=0.0015, segs=2, parent=root)

    # 7. Front Cinema PL Lens Turret (-90 deg X so local -Z points along -Y forward)
    front_turret = spin_profile(
        "Cam_FrontMount",
        [(0.032, -0.014), (0.048, -0.014), (0.048, 0.0), (0.032, 0.0), (0.032, -0.014)],
        mat_steel, steps=64, bevel_width=0.0003, parent=root
    )
    front_turret.location = (0, -0.062, 0.084)
    front_turret.rotation_euler = (-math.pi * 0.5, 0, 0)

    lens_parts = None
    if with_lens:
        lens_parts = build_cinema_lens("CinemaPrimeLens", parent=root)
        # Lens rear mount at local Z=0 aligns right onto Cam_FrontMount front at y = -0.076, z = 0.084;
        # -90 deg X projects local -Z (lens front) cleanly forward along -Y above the 15mm rods.
        lens_parts["root"].location = (0, -0.076, 0.084)
        lens_parts["root"].rotation_euler = (-math.pi * 0.5, 0, 0)
        lens_parts["root"].scale = (1.16, 1.16, 1.24)

    return root, lens_parts
