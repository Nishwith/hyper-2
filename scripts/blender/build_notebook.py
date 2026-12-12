import bpy
import bmesh
import math
import os
from configure_lighting import ROOT, set_bsdf_input
from build_lens import _finish_mesh


def make_notebook_leather():
    mat = bpy.data.materials.new("NotebookLeather")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.004, 0.004, 0.006, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    set_bsdf_input(bsdf, ["Specular IOR Level", "Specular"], 0.18)

    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (3.8, 3.8, 3.8)

    nor_path = os.path.join(ROOT, "assets-source", "textures", "leather", "fabric_leather_02_nor_gl.jpg")
    rough_path = os.path.join(ROOT, "assets-source", "textures", "leather", "fabric_leather_02_Rough.jpg")

    if os.path.exists(nor_path):
        ntex = nt.nodes.new("ShaderNodeTexImage")
        ntex.image = bpy.data.images.load(nor_path, check_existing=True)
        ntex.image.colorspace_settings.name = "Non-Color"
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 0.55
        nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], ntex.inputs["Vector"])
        nt.links.new(ntex.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    if os.path.exists(rough_path):
        rtex = nt.nodes.new("ShaderNodeTexImage")
        rtex.image = bpy.data.images.load(rough_path, check_existing=True)
        rtex.image.colorspace_settings.name = "Non-Color"
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = 0.42
        mr.inputs["To Max"].default_value = 0.72
        nt.links.new(mapping.outputs["Vector"], rtex.inputs["Vector"])
        nt.links.new(rtex.outputs["Color"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])
    else:
        bsdf.inputs["Roughness"].default_value = 0.56

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_paper_material(name, tex_filename=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.0
    set_bsdf_input(bsdf, ["Subsurface Weight", "Subsurface"], 0.0)
    set_bsdf_input(bsdf, ["Specular IOR Level", "Specular"], 0.14)

    coord = nt.nodes.new("ShaderNodeTexCoord")

    if tex_filename:
        tex_path = os.path.join(ROOT, "assets-source", "textures", "generated", tex_filename)
        if os.path.exists(tex_path):
            itex = nt.nodes.new("ShaderNodeTexImage")
            itex.image = bpy.data.images.load(tex_path, check_existing=True)
            itex.extension = "EXTEND"
            # Preserve rich warm cotton paper tone and dark graphite ink lines without highlight blowout
            hsv = nt.nodes.new("ShaderNodeHueSaturation")
            hsv.inputs["Saturation"].default_value = 1.12
            hsv.inputs["Value"].default_value = 0.56
            nt.links.new(coord.outputs["UV"], itex.inputs["Vector"])
            nt.links.new(itex.outputs["Color"], hsv.inputs["Color"])
            nt.links.new(hsv.outputs["Color"], bsdf.inputs["Base Color"])
        else:
            bsdf.inputs["Base Color"].default_value = (0.58, 0.54, 0.48, 1.0)
    else:
        bsdf.inputs["Base Color"].default_value = (0.76, 0.72, 0.64, 1.0)

    nor_path = os.path.join(ROOT, "assets-source", "textures", "paper", "Paper006_2K-JPG_NormalGL.jpg")
    rough_path = os.path.join(ROOT, "assets-source", "textures", "paper", "Paper006_2K-JPG_Roughness.jpg")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (2.0, 2.0, 2.0)

    if os.path.exists(nor_path):
        ntex = nt.nodes.new("ShaderNodeTexImage")
        ntex.image = bpy.data.images.load(nor_path, check_existing=True)
        ntex.image.colorspace_settings.name = "Non-Color"
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 0.30
        nt.links.new(coord.outputs["UV"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], ntex.inputs["Vector"])
        nt.links.new(ntex.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    if os.path.exists(rough_path):
        rtex = nt.nodes.new("ShaderNodeTexImage")
        rtex.image = bpy.data.images.load(rough_path, check_existing=True)
        rtex.image.colorspace_settings.name = "Non-Color"
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = 0.68
        mr.inputs["To Max"].default_value = 0.92
        nt.links.new(mapping.outputs["Vector"], rtex.inputs["Vector"])
        nt.links.new(rtex.outputs["Color"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])
    else:
        bsdf.inputs["Roughness"].default_value = 0.82

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_ribbon_material():
    mat = bpy.data.materials.new("NotebookVioletRibbon")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.14, 0.045, 0.32, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.62
    set_bsdf_input(bsdf, ["Specular IOR Level", "Specular"], 0.08)
    set_bsdf_input(bsdf, ["Sheen Weight", "Sheen"], 0.0)
    return mat


def create_curved_page_mesh(name, width=0.165, height=0.225, nx=28, ny=18, side="right", lift=0.0, arch_z=0.018, curl_angle=0.0, mat=None, thickness=0.0004, parent=None, loc=(0, 0, 0)):
    # Creates a smooth curved paper page anchored along the spine (x = 0)
    # side = 'right' (+X) or 'left' (-X) or 'turning' (curves from +X toward -X via curl_angle)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    grid = []
    for j in range(ny + 1):
        v = j / ny
        y = (v - 0.5) * height
        row = []
        for i in range(nx + 1):
            u = i / nx
            r = u * width
            if side == "right":
                # Natural open book arch peaking around u=0.35 then settling gently
                z = arch_z * math.sin(u * math.pi) * (1.0 - 0.28 * u) + lift * (u ** 1.45) * (0.65 + 0.35 * v)
                x = r * math.cos(lift * 0.45)
            elif side == "left":
                z = arch_z * math.sin(u * math.pi) * (1.0 - 0.28 * u) + lift * (u ** 1.45) * (0.65 + 0.35 * v)
                x = -r * math.cos(lift * 0.45)
            else:
                # Smooth flexible page turn from right (+X) arching up and over to left (-X)
                # Top corner (v=1) lags slightly behind bottom corner (v=0) for authentic paper curl!
                local_angle = curl_angle * (0.90 + 0.14 * (1.0 - v) + 0.18 * math.sin(u * math.pi * 0.85))
                local_angle = max(0.03, min(math.pi - 0.03, local_angle))
                s_curve = math.sin(u * math.pi) * (0.022 + 0.018 * math.sin(local_angle))
                x = math.cos(local_angle) * r
                z = math.sin(local_angle) * r + s_curve
            vert = bm.verts.new((x, y, z))
            row.append((vert, u, v))
        grid.append(row)

    for j in range(ny):
        for i in range(nx):
            v00, u00, w00 = grid[j][i]
            v10, u10, w10 = grid[j][i + 1]
            v11, u11, w11 = grid[j + 1][i + 1]
            v01, u01, w01 = grid[j + 1][i]
            if side == "left":
                f = bm.faces.new((v10, v00, v01, v11))
                uvs = [(1.0 - u10, w10), (1.0 - u00, w00), (1.0 - u01, w01), (1.0 - u11, w11)]
            else:
                f = bm.faces.new((v00, v10, v11, v01))
                uvs = [(u00, w00), (u10, w10), (u11, w11), (u01, w01)]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    obj = _finish_mesh(bm, name, mat, smooth=True, bevel_width=0.0, parent=parent, loc=loc)
    sol = obj.modifiers.new("PaperThick", "SOLIDIFY")
    sol.thickness = thickness
    sol.offset = 0.0
    return obj


def update_turning_page_mesh(obj, width=0.165, height=0.225, nx=28, ny=18, curl_angle=0.55):
    # Updates vertices cleanly in-place for smooth animated page turning across keyframes/sequences
    mesh = obj.data
    idx = 0
    for j in range(ny + 1):
        v = j / ny
        for i in range(nx + 1):
            u = i / nx
            r = u * width
            local_angle = curl_angle * (0.90 + 0.14 * (1.0 - v) + 0.18 * math.sin(u * math.pi * 0.85))
            local_angle = max(0.03, min(math.pi - 0.03, local_angle))
            s_curve = math.sin(u * math.pi) * (0.022 + 0.018 * math.sin(local_angle))
            mesh.vertices[idx].co.x = math.cos(local_angle) * r
            mesh.vertices[idx].co.z = math.sin(local_angle) * r + s_curve
            idx += 1
    mesh.update()


def create_page_block(name, width=0.168, height=0.228, depth=0.014, side="right", mat_top=None, mat_edge=None, parent=None, loc=(0, 0, 0)):
    # Thick curved book page block with crisp layered edge + UV-mapped top spread
    bm = bmesh.new()
    nx, ny = 22, 14
    uv_layer = bm.loops.layers.uv.verify()
    top_grid = []
    bot_grid = []
    sign = 1.0 if side == "right" else -1.0

    for j in range(ny + 1):
        v = j / ny
        y = (v - 0.5) * height
        t_row, b_row = [], []
        for i in range(nx + 1):
            u = i / nx
            x = sign * (0.002 + u * width)
            arch = 0.015 * math.sin(u * math.pi) * (1.0 - 0.25 * u)
            z_top = depth + arch
            z_bot = 0.001 + 0.002 * u
            t_row.append((bm.verts.new((x, y, z_top)), u, v))
            b_row.append((bm.verts.new((x, y, z_bot)), u, v))
        top_grid.append(t_row)
        bot_grid.append(b_row)

    for j in range(ny):
        for i in range(nx):
            t00, u00, w00 = top_grid[j][i]
            t10, u10, w10 = top_grid[j][i + 1]
            t11, u11, w11 = top_grid[j + 1][i + 1]
            t01, u01, w01 = top_grid[j + 1][i]
            if side == "left":
                f = bm.faces.new((t10, t00, t01, t11))
                uvs = [(1.0 - u10, w10), (1.0 - u00, w00), (1.0 - u01, w01), (1.0 - u11, w11)]
            else:
                f = bm.faces.new((t00, t10, t11, t01))
                uvs = [(u00, w00), (u10, w10), (u11, w11), (u01, w01)]
            f.material_index = 0
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

            b00, _, _ = bot_grid[j][i]
            b10, _, _ = bot_grid[j][i + 1]
            b11, _, _ = bot_grid[j + 1][i + 1]
            b01, _, _ = bot_grid[j + 1][i]
            fb = bm.faces.new((b01, b11, b10, b00) if side == "right" else (b11, b01, b00, b10))
            fb.material_index = 1

    # Perimeter side faces (paper stack edges)
    for i in range(nx):
        for j_edge, flip in ((0, side == "left"), (ny, side == "right")):
            f = bm.faces.new((
                (bot_grid[j_edge][i][0], bot_grid[j_edge][i + 1][0], top_grid[j_edge][i + 1][0], top_grid[j_edge][i][0])
                if not flip else
                (top_grid[j_edge][i][0], top_grid[j_edge][i + 1][0], bot_grid[j_edge][i + 1][0], bot_grid[j_edge][i][0])
            ))
            f.material_index = 1
    for j in range(ny):
        for i_edge, flip in ((0, side == "right"), (nx, side == "left")):
            f = bm.faces.new((
                (bot_grid[j][i_edge][0], top_grid[j][i_edge][0], top_grid[j + 1][i_edge][0], bot_grid[j + 1][i_edge][0])
                if not flip else
                (bot_grid[j + 1][i_edge][0], top_grid[j + 1][i_edge][0], top_grid[j][i_edge][0], bot_grid[j][i_edge][0])
            ))
            f.material_index = 1

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat_top)
    obj.data.materials.append(mat_edge)
    obj.location = loc
    if parent:
        obj.parent = parent
    return obj


def build_storyboard_notebook(name="StoryboardNotebookRig"):
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)

    mat_leather = make_notebook_leather()
    mat_paper_left = make_paper_material("PaperSpreadLeft", "storyboard_left.png")
    mat_paper_right = make_paper_material("PaperSpreadRight", "storyboard_right.png")
    mat_paper_edge = make_paper_material("PaperBlockEdge", None)
    mat_ribbon = make_ribbon_material()

    # Spine wraps along X=0 linking back cover (right) cleanly up to closing front cover (left)
    spine_bm = bmesh.new()
    bmesh.ops.create_cube(spine_bm, size=1.0)
    bmesh.ops.scale(spine_bm, vec=(0.024, 0.242, 0.018), verts=spine_bm.verts)
    bmesh.ops.bevel(spine_bm, geom=spine_bm.edges[:], offset=0.0022, segments=3, affect="EDGES", clamp_overlap=True)
    spine = _finish_mesh(spine_bm, "NB_Spine", mat_leather, smooth=True, bevel_width=0.0, parent=root, loc=(0, 0, 0.011))

    # Left (front) & Right (back) cover hinges
    hinge_l = bpy.data.objects.new("NB_HingeLeft", None)
    bpy.context.collection.objects.link(hinge_l)
    hinge_l.parent = root
    hinge_l.location = (-0.011, 0, 0.005)

    hinge_r = bpy.data.objects.new("NB_HingeRight", None)
    bpy.context.collection.objects.link(hinge_r)
    hinge_r.parent = root
    hinge_r.location = (0.011, 0, 0.005)

    def make_cover(cname, sign, parent_hinge):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(0.178, 0.242, 0.0048), verts=bm.verts)
        bmesh.ops.translate(bm, vec=(sign * 0.089, 0, 0.0), verts=bm.verts)
        bmesh.ops.bevel(bm, geom=spine_edges if False else bm.edges[:], offset=0.0015, segments=3, affect="EDGES", clamp_overlap=True)
        return _finish_mesh(bm, cname, mat_leather, smooth=True, bevel_width=0.0, parent=parent_hinge)

    cover_l = make_cover("NB_CoverLeft", -1.0, hinge_l)
    cover_r = make_cover("NB_CoverRight", 1.0, hinge_r)

    # Thick paper blocks: block_l sits tucked behind front cover and scales smoothly in Z as sheets open;
    # block_r sits directly atop NB_CoverRight
    block_l = create_page_block("NB_BlockLeft", 0.168, 0.228, 0.013, "left", mat_paper_left, mat_paper_edge, parent=hinge_l, loc=(0, 0, 0.0024))
    block_r = create_page_block("NB_BlockRight", 0.168, 0.228, 0.014, "right", mat_paper_right, mat_paper_edge, parent=hinge_r, loc=(0, 0, 0.0024))

    # 3 articulated turning/floating pages emerging from spine gutter!
    turn_1 = create_curved_page_mesh("NB_TurnPage_1", side="turning", curl_angle=1.35, mat=mat_paper_right, parent=root, loc=(0.002, 0, 0.019))
    turn_2 = create_curved_page_mesh("NB_TurnPage_2", side="turning", curl_angle=0.82, mat=mat_paper_left, parent=root, loc=(0.004, 0, 0.0185))
    turn_3 = create_curved_page_mesh("NB_TurnPage_3", side="turning", curl_angle=0.38, mat=mat_paper_right, parent=root, loc=(0.006, 0, 0.018))

    # Violet ribbon bookmark exiting cleanly out the bottom edge under pages onto floor
    rb_bm = bmesh.new()
    pts_y = [-0.02, -0.105, -0.128, -0.155, -0.190, -0.230]
    pts_z = [0.0022, 0.0020, 0.0018, 0.0016, 0.0015, 0.0014]
    pts_x = [0.0, -0.004, -0.009, -0.014, -0.018, -0.022]
    rows = []
    for k in range(len(pts_y)):
        w = 0.0055
        rows.append((
            rb_bm.verts.new((pts_x[k] - w, pts_y[k], pts_z[k])),
            rb_bm.verts.new((pts_x[k] + w, pts_y[k], pts_z[k])),
        ))
    for k in range(len(rows) - 1):
        rb_bm.faces.new((rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]))
    ribbon = _finish_mesh(rb_bm, "NB_Ribbon", mat_ribbon, smooth=True, bevel_width=0.0, parent=root)
    sol = ribbon.modifiers.new("RibbonThick", "SOLIDIFY")
    sol.thickness = 0.0005

    return {
        "root": root,
        "spine": spine,
        "hinge_l": hinge_l,
        "hinge_r": hinge_r,
        "cover_l": cover_l,
        "cover_r": cover_r,
        "block_l": block_l,
        "block_r": block_r,
        "turns": [turn_1, turn_2, turn_3],
        "ribbon": ribbon,
    }


def set_notebook_pose(nb, open_t=1.0, page_turn=0.45):
    # Positive +Y rotation swings front left cover OVER TOP (+Z) onto right cover (closed black book at +179 deg)
    # smoothly lifting and opening left-flat onto studio floor (-5 deg) as open_t reaches 1.0!
    closed_angle_l = math.radians(179.0)
    open_angle_l = math.radians(-5.0)
    angle_l = closed_angle_l + (open_angle_l - closed_angle_l) * open_t
    nb["hinge_l"].rotation_euler.y = angle_l
    nb["hinge_l"].location.x = 0.011 + (-0.011 - 0.011) * min(1.0, open_t * 1.35)
    nb["hinge_l"].location.z = 0.025 + (0.005 - 0.025) * min(1.0, open_t * 1.35)
    nb["hinge_r"].rotation_euler.y = math.radians(5.0 * open_t)

    # Spine rises subtly when closed and settles flat onto table as covers open
    nb["spine"].location.z = 0.0135 + (0.004 - 0.0135) * min(1.0, open_t * 1.4)
    nb["spine"].scale.z = 1.0 - 0.65 * min(1.0, open_t * 1.4)

    # Keep right stack flat & tucked strictly beneath top leather cover when closed, expanding to full arch as cover opens
    arch_open = max(0.0, min(1.0, (open_t - 0.12) / 0.48))
    nb["block_l"].hide_render = open_t < 0.10
    nb["block_l"].hide_viewport = open_t < 0.10
    nb["block_l"].scale.z = 0.06 + 0.94 * arch_open
    nb["block_r"].scale.z = 0.44 + 0.56 * arch_open

    # Turning pages remain hidden inside closed/cracking book, fan out dramatically after cover clears >42%
    if open_t < 0.42:
        for t_obj in nb["turns"]:
            t_obj.hide_render = True
            t_obj.hide_viewport = True
    else:
        for idx, t_obj in enumerate(nb["turns"]):
            t_obj.hide_render = False
            t_obj.hide_viewport = False
            base_ang = 0.12 + page_turn * 1.45 + idx * 0.34
            update_turning_page_mesh(t_obj, curl_angle=min(2.85, max(0.10, base_ang)))
