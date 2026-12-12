import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix
from configure_lighting import ROOT, set_bsdf_input


def make_anodized_metal(name="AnodizedBlack", color=(0.045, 0.047, 0.056, 1.0), metallic=0.92, rough_min=0.22, rough_max=0.38, bump=0.06):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    set_bsdf_input(bsdf, ["Anisotropic"], 0.35)

    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (3.5, 3.5, 3.5)

    rough_path = os.path.join(ROOT, "assets-source", "textures", "metal", "metal_plate_02_Rough.jpg")
    nor_path = os.path.join(ROOT, "assets-source", "textures", "metal", "metal_plate_02_nor_gl.jpg")

    if os.path.exists(rough_path):
        r_tex = nt.nodes.new("ShaderNodeTexImage")
        r_tex.image = bpy.data.images.load(rough_path, check_existing=True)
        r_tex.image.colorspace_settings.name = "Non-Color"
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = rough_min
        mr.inputs["To Max"].default_value = rough_max
        nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], r_tex.inputs["Vector"])
        nt.links.new(r_tex.outputs["Color"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])
    else:
        bsdf.inputs["Roughness"].default_value = (rough_min + rough_max) * 0.5

    if os.path.exists(nor_path) and bump > 0:
        n_tex = nt.nodes.new("ShaderNodeTexImage")
        n_tex.image = bpy.data.images.load(nor_path, check_existing=True)
        n_tex.image.colorspace_settings.name = "Non-Color"
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = bump
        nt.links.new(mapping.outputs["Vector"], n_tex.inputs["Vector"])
        nt.links.new(n_tex.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_scale_barrel_material():
    mat = bpy.data.materials.new("LensScaleBarrel")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    tex_path = os.path.join(ROOT, "assets-source", "textures", "generated", "lens_markings.png")
    coord = nt.nodes.new("ShaderNodeTexCoord")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(tex_path, check_existing=True)
    tex.extension = "REPEAT"

    # Markings have bright luminance -> lower metallic, crisp diffuse white/lavender
    rgb_bw = nt.nodes.new("ShaderNodeRGBToBW")
    mr_metal = nt.nodes.new("ShaderNodeMapRange")
    mr_metal.inputs["From Min"].default_value = 0.08
    mr_metal.inputs["From Max"].default_value = 0.35
    mr_metal.inputs["To Min"].default_value = 0.92
    mr_metal.inputs["To Max"].default_value = 0.05

    mr_rough = nt.nodes.new("ShaderNodeMapRange")
    mr_rough.inputs["From Min"].default_value = 0.08
    mr_rough.inputs["From Max"].default_value = 0.35
    mr_rough.inputs["To Min"].default_value = 0.28
    mr_rough.inputs["To Max"].default_value = 0.45

    # Subtle crisp silkscreen sheen on engraved white scale numbers
    em_mr = nt.nodes.new("ShaderNodeMapRange")
    em_mr.inputs["From Min"].default_value = 0.25
    em_mr.inputs["From Max"].default_value = 0.70
    em_mr.inputs["To Min"].default_value = 0.0
    em_mr.inputs["To Max"].default_value = 0.14
    nt.links.new(rgb_bw.outputs["Val"], em_mr.inputs["Value"])
    set_bsdf_input(bsdf, ["Emission Color", "Emission"], (0.94, 0.95, 1.0, 1.0))
    em_str = set_bsdf_input(bsdf, ["Emission Strength"], 0.0)
    if em_str is not None:
        nt.links.new(em_mr.outputs["Result"], em_str)

    nt.links.new(coord.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], rgb_bw.inputs["Color"])
    nt.links.new(rgb_bw.outputs["Val"], mr_metal.inputs["Value"])
    nt.links.new(rgb_bw.outputs["Val"], mr_rough.inputs["Value"])
    nt.links.new(mr_metal.outputs["Result"], bsdf.inputs["Metallic"])
    nt.links.new(mr_rough.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_optical_glass(name="OpticalGlassAR", tint=(0.94, 0.90, 1.0, 1.0), coat_tint=(0.58, 0.34, 1.0, 1.0), ior=1.62):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = tint
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.015
    bsdf.inputs["IOR"].default_value = ior
    set_bsdf_input(bsdf, ["Transmission Weight", "Transmission"], 0.96)
    set_bsdf_input(bsdf, ["Coat Weight", "Clearcoat"], 0.85)
    set_bsdf_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.03)
    set_bsdf_input(bsdf, ["Coat IOR"], 1.38)
    set_bsdf_input(bsdf, ["Coat Tint"], coat_tint)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def _finish_mesh(bm, name, mat, smooth=True, bevel_width=0.0, parent=None, loc=(0, 0, 0)):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel_width > 0:
        edges = [e for e in bm.edges if e.calc_face_angle(0.0) > 0.45]
        if edges:
            bmesh.ops.bevel(bm, geom=edges, offset=bevel_width, segments=2, affect="EDGES", clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    obj.location = loc
    if parent:
        obj.parent = parent
    return obj


def spin_profile(name, profile_rz, mat, steps=72, bevel_width=0.0004, parent=None, loc=(0, 0, 0), cylinder_uv=False):
    # Spins profile (r, z_local) around +Z axis (later oriented along lens axis)
    bm = bmesh.new()
    verts = [bm.verts.new((r, 0.0, z)) for r, z in profile_rz]
    for i in range(len(verts) - 1):
        bm.edges.new((verts[i], verts[i + 1]))
    res = bmesh.ops.spin(
        bm,
        geom=bm.verts[:] + bm.edges[:],
        cent=(0, 0, 0),
        axis=(0, 0, 1),
        angle=math.tau,
        steps=steps,
        use_merge=True,
    )
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)

    if cylinder_uv:
        uv_layer = bm.loops.layers.uv.verify()
        zs = [v.co.z for v in bm.verts]
        z_min, z_max = min(zs), max(zs)
        z_span = max(1e-5, z_max - z_min)
        for f in bm.faces:
            for loop in f.loops:
                co = loop.vert.co
                ang = (math.atan2(co.y, co.x) + math.pi) / math.tau
                v = (co.z - z_min) / z_span
                loop[uv_layer].uv = (ang, v)

    return _finish_mesh(bm, name, mat, smooth=True, bevel_width=bevel_width, parent=parent, loc=loc)


def make_geared_ring(name, r_inner, r_outer, z0, z1, teeth=72, tooth_depth=0.0014, mat=None, parent=None, loc=(0, 0, 0)):
    bm = bmesh.new()
    segs = teeth * 2
    outer_pts_bot = []
    outer_pts_top = []
    inner_pts_bot = []
    inner_pts_top = []
    for i in range(segs):
        a = (i / segs) * math.tau
        r_out = r_outer + (tooth_depth if i % 2 == 0 else 0.0)
        c, s = math.cos(a), math.sin(a)
        outer_pts_bot.append(bm.verts.new((c * r_out, s * r_out, z0)))
        outer_pts_top.append(bm.verts.new((c * r_out, s * r_out, z1)))
        inner_pts_bot.append(bm.verts.new((c * r_inner, s * r_inner, z0)))
        inner_pts_top.append(bm.verts.new((c * r_inner, s * r_inner, z1)))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((outer_pts_bot[i], outer_pts_bot[j], outer_pts_top[j], outer_pts_top[i]))
        bm.faces.new((inner_pts_top[i], inner_pts_top[j], inner_pts_bot[j], inner_pts_bot[i]))
        bm.faces.new((inner_pts_top[i], outer_pts_top[i], outer_pts_top[j], inner_pts_top[j]))
        bm.faces.new((outer_pts_bot[i], inner_pts_bot[i], inner_pts_bot[j], outer_pts_bot[j]))
    return _finish_mesh(bm, name, mat, smooth=False, bevel_width=0.00025, parent=parent, loc=loc)


def make_knurled_band(name, r_inner, r_outer, z0, z1, ribs=96, rib_depth=0.0008, mat=None, parent=None, loc=(0, 0, 0)):
    return make_geared_ring(name, r_inner, r_outer, z0, z1, teeth=ribs, tooth_depth=rib_depth, mat=mat, parent=parent, loc=loc)


def make_optical_lens_element(name, radius, edge_z, center_front_z, center_back_z, mat, parent=None, loc=(0, 0, 0)):
    # Spins a curved spherical meniscus / biconvex / biconcave lens around +Z
    bm = bmesh.new()
    arc_steps = 14
    pts = []
    # Front surface from r=0 to r=radius
    for i in range(arc_steps + 1):
        t = i / arc_steps
        r = radius * t
        z = center_front_z + (edge_z * 0.5 - center_front_z) * (t * t)
        pts.append((r, z))
    # Back surface from r=radius back to r=0
    for i in range(arc_steps, -1, -1):
        t = i / arc_steps
        r = radius * t
        z = center_back_z + (-edge_z * 0.5 - center_back_z) * (t * t)
        pts.append((r, z))
    verts = [bm.verts.new((r, 0.0, z)) for r, z in pts]
    for i in range(len(verts) - 1):
        bm.edges.new((verts[i], verts[i + 1]))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=64, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return _finish_mesh(bm, name, mat, smooth=True, bevel_width=0.0, parent=parent, loc=loc)


def build_iris_assembly(parent, mat_housing, mat_blade, loc=(0, 0, 0)):
    ring = make_geared_ring("Lens_09_IrisRing", 0.036, 0.0445, -0.003, 0.003, teeth=68, tooth_depth=0.001, mat=mat_housing, parent=parent, loc=loc)
    blades = []
    n_blades = 9
    for i in range(n_blades):
        bm = bmesh.new()
        # Curved crescent blade extending from pivot near outer rim toward center
        v0 = bm.verts.new((0.0, 0.0, 0.0))
        v1 = bm.verts.new((0.015, 0.005, 0.0))
        v2 = bm.verts.new((0.031, -0.003, 0.0))
        v3 = bm.verts.new((0.025, -0.019, 0.0))
        v4 = bm.verts.new((0.004, -0.014, 0.0))
        bm.faces.new((v0, v1, v2, v3, v4))
        bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
        for v in bm.verts:
            if v.co.z == 0 and len([e for e in v.link_edges if e.other_vert(v).co.z == 0]) > 0:
                pass
        # Simpler clean solidify via modifier
        bm2 = bmesh.new()
        pts = [(0.0, 0.0, 0.0), (0.016, 0.006, 0.0), (0.032, -0.002, 0.0), (0.024, -0.019, 0.0), (0.003, -0.013, 0.0)]
        vs = [bm2.verts.new(p) for p in pts]
        bm2.faces.new(vs)
        bm.free()
        blade = _finish_mesh(bm2, f"Lens_09_Blade_{i}", mat_blade, smooth=False, bevel_width=0.0, parent=ring)
        mod = blade.modifiers.new("Thick", "SOLIDIFY")
        mod.thickness = 0.00045
        ang = (i / n_blades) * math.tau
        pivot_r = 0.0355
        blade.location = (math.cos(ang) * pivot_r, math.sin(ang) * pivot_r, (i % 2) * 0.00055 - 0.00025)
        blade.rotation_euler = (0.0, 0.0, ang + 2.38)
        blades.append(blade)
    return ring, blades


def build_cinema_lens(name="CinemaPrimeLens", parent=None):
    # Root oriented so +Z in local space points FRONT-to-REAR along optical axis
    # We keep assembled Z offsets neatly centered so both Camera and Exploded Lens share the exact model.
    lens_root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(lens_root)
    if parent:
        lens_root.parent = parent

    mat_dark = make_anodized_metal("LensAnodizedBlack", (0.035, 0.037, 0.045, 1.0), metallic=0.92, rough_min=0.20, rough_max=0.35, bump=0.05)
    mat_gun = make_anodized_metal("LensGunmetal", (0.08, 0.082, 0.095, 1.0), metallic=0.95, rough_min=0.18, rough_max=0.30, bump=0.04)
    mat_steel = make_anodized_metal("LensStainless", (0.58, 0.60, 0.65, 1.0), metallic=0.98, rough_min=0.14, rough_max=0.22, bump=0.02)
    mat_blade = make_anodized_metal("IrisBlade", (0.055, 0.058, 0.068, 1.0), metallic=0.78, rough_min=0.28, rough_max=0.42, bump=0.03)
    mat_scale = make_scale_barrel_material()
    mat_glass_1 = make_optical_glass("OpticalGlassFront", tint=(0.94, 0.90, 1.0, 1.0), coat_tint=(0.56, 0.30, 1.0, 1.0), ior=1.62)
    mat_glass_2 = make_optical_glass("OpticalGlassInner", tint=(0.90, 0.87, 1.0, 1.0), coat_tint=(0.66, 0.42, 1.0, 1.0), ior=1.68)

    # Local Z = 0 at rear mount flange; negative Z = forward toward front glass/hood!
    # 1. Front Matte Hood (z: -0.142 to -0.116)
    hood = spin_profile(
        "Lens_01_Hood",
        [
            (0.053, -0.142), (0.0545, -0.141), (0.0545, -0.118), (0.051, -0.116),
            (0.049, -0.116), (0.0495, -0.125), (0.0505, -0.135), (0.052, -0.142), (0.053, -0.142)
        ],
        mat_dark, steps=80, bevel_width=0.00035, parent=lens_root
    )

    # 2. Front Retaining Ring (z: -0.118 to -0.104)
    retainer = spin_profile(
        "Lens_02_Retainer",
        [
            (0.0475, -0.118), (0.0512, -0.118), (0.0512, -0.104), (0.0465, -0.104),
            (0.0465, -0.111), (0.0475, -0.118)
        ],
        mat_gun, steps=72, bevel_width=0.0003, parent=lens_root
    )

    # 3. Front Meniscus Glass (centered around z: -0.108)
    glass_front = make_optical_lens_element(
        "Lens_03_GlassFront", radius=0.0455, edge_z=0.006, center_front_z=-0.011, center_back_z=-0.003,
        mat=mat_glass_1, parent=lens_root, loc=(0, 0, -0.106)
    )

    # 4. Main Focus & Markings Barrel (z: -0.106 to -0.036)
    barrel_main = spin_profile(
        "Lens_04_BarrelMain",
        [
            (0.043, -0.106), (0.0495, -0.106), (0.0498, -0.095), (0.0488, -0.092),
            (0.0488, -0.044), (0.0468, -0.036), (0.0415, -0.036), (0.0415, -0.100), (0.043, -0.106)
        ],
        mat_scale, steps=80, bevel_width=0.0003, parent=lens_root, cylinder_uv=True
    )
    # Attach precision geared focus ring & knurled grip ring onto BarrelMain
    focus_gear = make_geared_ring("Lens_04_FocusGear", 0.0485, 0.0512, -0.072, -0.058, teeth=84, tooth_depth=0.0014, mat=mat_gun, parent=barrel_main)
    grip_knurl = make_knurled_band("Lens_04_KnurlGrip", 0.0488, 0.0506, -0.094, -0.078, ribs=110, rib_depth=0.0008, mat=mat_dark, parent=barrel_main)

    # 5. Mid Glass Element 1 (biconcave / meniscus)
    glass_mid1 = make_optical_lens_element(
        "Lens_05_GlassMid1", radius=0.037, edge_z=0.007, center_front_z=-0.002, center_back_z=0.0035,
        mat=mat_glass_2, parent=lens_root, loc=(0, 0, -0.084)
    )

    # 6. Internal Precision Baffle / Spacer Collar
    baffle = spin_profile(
        "Lens_06_BaffleRing",
        [
            (0.033, -0.072), (0.043, -0.072), (0.043, -0.062), (0.034, -0.062),
            (0.033, -0.067), (0.033, -0.072)
        ],
        mat_gun, steps=64, bevel_width=0.0003, parent=lens_root
    )

    # 7. Mid Glass Element 2 (biconvex condensing element)
    glass_mid2 = make_optical_lens_element(
        "Lens_07_GlassMid2", radius=0.0345, edge_z=0.0045, center_front_z=-0.0085, center_back_z=0.0085,
        mat=mat_glass_1, parent=lens_root, loc=(0, 0, -0.054)
    )

    # 8. Aperture Collar + Geared T-stop Ring (z: -0.038 to -0.022)
    aperture_collar = spin_profile(
        "Lens_08_ApertureCollar",
        [
            (0.039, -0.038), (0.0468, -0.038), (0.0468, -0.022), (0.039, -0.022), (0.039, -0.038)
        ],
        mat_dark, steps=72, bevel_width=0.0003, parent=lens_root
    )
    make_geared_ring("Lens_08_ApertureGear", 0.0462, 0.0486, -0.034, -0.025, teeth=78, tooth_depth=0.0012, mat=mat_gun, parent=aperture_collar)

    # 9. Mechanical 9-Blade Iris Diaphragm Assembly
    iris_ring, iris_blades = build_iris_assembly(lens_root, mat_gun, mat_blade, loc=(0, 0, -0.030))

    # 10. Rear Glass Element
    glass_rear = make_optical_lens_element(
        "Lens_10_GlassRear", radius=0.029, edge_z=0.005, center_front_z=-0.006, center_back_z=0.005,
        mat=mat_glass_2, parent=lens_root, loc=(0, 0, -0.016)
    )

    # 11. Brushed Stainless PL/EF Rear Mount Flange (z: -0.022 to 0.0)
    rear_mount = spin_profile(
        "Lens_11_RearMount",
        [
            (0.029, -0.022), (0.044, -0.022), (0.0445, -0.011), (0.039, -0.011),
            (0.039, -0.001), (0.034, 0.0), (0.029, 0.0), (0.029, -0.022)
        ],
        mat_steel, steps=72, bevel_width=0.0003, parent=lens_root
    )

    parts = {
        "root": lens_root,
        "hood": hood,
        "retainer": retainer,
        "glass_front": glass_front,
        "barrel_main": barrel_main,
        "glass_mid1": glass_mid1,
        "baffle": baffle,
        "glass_mid2": glass_mid2,
        "aperture_collar": aperture_collar,
        "iris_ring": iris_ring,
        "iris_blades": iris_blades,
        "glass_rear": glass_rear,
        "rear_mount": rear_mount,
    }
    return parts


def set_lens_explosion(parts, explode_t=0.0, iris_open=0.35, focus_spin=0.0):
    # explode_t = 0.0 -> fully assembled inside camera mount
    # explode_t = 1.0 -> dramatic diagonal optical explosion matching Reference Panel 2!
    # Forward components move toward -Z; rear components move toward +Z
    offsets = {
        "hood": -0.265,
        "retainer": -0.200,
        "glass_front": -0.145,
        "barrel_main": -0.070,
        "glass_mid1": 0.005,
        "baffle": 0.065,
        "glass_mid2": 0.125,
        "aperture_collar": 0.190,
        "iris_ring": 0.255,
        "glass_rear": 0.310,
        "rear_mount": 0.365,
    }
    base_z = {
        "hood": 0.0, "retainer": 0.0, "glass_front": -0.106, "barrel_main": 0.0,
        "glass_mid1": -0.084, "baffle": 0.0, "glass_mid2": -0.054, "aperture_collar": 0.0,
        "iris_ring": -0.030, "glass_rear": -0.016, "rear_mount": 0.0,
    }
    for k, dz in offsets.items():
        obj = parts[k]
        obj.location.z = base_z[k] + dz * explode_t

    # Focus barrel rotation (+0.68 rad aligns distance scale toward viewer)
    parts["barrel_main"].rotation_euler.z = focus_spin + 0.68
    parts["aperture_collar"].rotation_euler.z = -focus_spin * 0.6

    # Iris blades pivot smoothly to open/close aperture
    n = len(parts["iris_blades"])
    for i, blade in enumerate(parts["iris_blades"]):
        ang = (i / n) * math.tau
        blade.rotation_euler.z = ang + 2.52 - iris_open * 0.42
