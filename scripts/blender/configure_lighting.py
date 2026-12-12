import bpy
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def set_bsdf_input(bsdf, names, value):
    for name in names:
        sock = bsdf.inputs.get(name)
        if sock is not None:
            sock.default_value = value
            return sock
    return None


def configure_render(samples=48, res_x=1440, res_y=810, transparent=False):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.get_devices()
    has_gpu = False
    for dev in prefs.devices:
        use = dev.type == "CUDA"
        dev.use = use
        if use:
            has_gpu = True
    scene.cycles.device = "GPU" if has_gpu else "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 6
    scene.cycles.transparent_max_bounces = 6
    scene.cycles.sample_clamp_indirect = 8.0

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"

    try:
        scene.view_settings.view_transform = "AgX"
        try:
            scene.view_settings.look = "AgX - Medium High Contrast"
        except Exception:
            scene.view_settings.look = "None"
    except Exception:
        scene.view_settings.view_transform = "Filmic"
    scene.view_settings.exposure = 0.0


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_world_hdri(strength=0.28, rotation_z=0.55):
    scene = bpy.context.scene
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength

    hdri_path = os.path.join(ROOT, "assets-source", "hdri", "studio_small_09_2k.hdr")
    if os.path.exists(hdri_path):
        tex = nt.nodes.new("ShaderNodeTexEnvironment")
        tex.image = bpy.data.images.load(hdri_path, check_existing=True)
        coord = nt.nodes.new("ShaderNodeTexCoord")
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Rotation"].default_value = (0.0, 0.0, rotation_z)
        # Keep backdrop nearly pure black while letting glossy/glass rays catch the HDRI
        light_path = nt.nodes.new("ShaderNodeLightPath")
        dark_bg = nt.nodes.new("ShaderNodeBackground")
        dark_bg.inputs["Color"].default_value = (0.004, 0.004, 0.006, 1.0)
        dark_bg.inputs["Strength"].default_value = 1.0
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
        nt.links.new(tex.outputs["Color"], bg.inputs["Color"])
        nt.links.new(light_path.outputs["Is Camera Ray"], mix.inputs["Fac"])
        nt.links.new(bg.outputs["Background"], mix.inputs[1])
        nt.links.new(dark_bg.outputs["Background"], mix.inputs[2])
        nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    else:
        bg.inputs["Color"].default_value = (0.01, 0.01, 0.014, 1.0)
        nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def make_studio_floor(name="StudioFloor", z_height=0.0):
    bpy.ops.mesh.primitive_plane_add(size=14.0, location=(0.0, 0.0, z_height))
    floor = bpy.context.active_object
    floor.name = name

    mat = bpy.data.materials.new("StudioFloorMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.0018, 0.0018, 0.0024, 1.0)

    coord = nt.nodes.new("ShaderNodeTexCoord")
    # Tight radial falloff keeps floor reflection subtle under object and melts to pure black before any horizon
    vlen = nt.nodes.new("ShaderNodeVectorMath")
    vlen.operation = "LENGTH"
    nt.links.new(coord.outputs["Object"], vlen.inputs[0])

    falloff = nt.nodes.new("ShaderNodeMapRange")
    falloff.clamp = True
    falloff.inputs["From Min"].default_value = 0.22
    falloff.inputs["From Max"].default_value = 0.88
    falloff.inputs["To Min"].default_value = 0.14
    falloff.inputs["To Max"].default_value = 0.0
    nt.links.new(vlen.outputs["Value"], falloff.inputs["Value"])
    spec_sock = set_bsdf_input(bsdf, ["Specular IOR Level", "Specular"], 0.12)
    if spec_sock is not None:
        nt.links.new(falloff.outputs["Result"], spec_sock)

    # Seamless fine studio matte micro-grain (no tiled seams)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 45.0
    noise.inputs["Detail"].default_value = 4.0
    nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["To Min"].default_value = 0.38
    ramp.inputs["To Max"].default_value = 0.56
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Value"])
    nt.links.new(ramp.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.025
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # Mix outer zone cleanly to emissionless pure black
    void_mask = nt.nodes.new("ShaderNodeMapRange")
    void_mask.clamp = True
    void_mask.inputs["From Min"].default_value = 0.25
    void_mask.inputs["From Max"].default_value = 0.88
    void_mask.inputs["To Min"].default_value = 0.0
    void_mask.inputs["To Max"].default_value = 1.0
    nt.links.new(vlen.outputs["Value"], void_mask.inputs["Value"])

    void_bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    void_bsdf.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
    mix_void = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(void_mask.outputs["Result"], mix_void.inputs["Fac"])
    nt.links.new(bsdf.outputs["BSDF"], mix_void.inputs[1])
    nt.links.new(void_bsdf.outputs["BSDF"], mix_void.inputs[2])
    nt.links.new(mix_void.outputs["Shader"], out.inputs["Surface"])

    floor.data.materials.append(mat)
    return floor


def add_area_light(name, loc, rot_deg, energy, size, size_y=None, color=(1.0, 1.0, 1.0), spread=2.2):
    import math
    ld = bpy.data.lights.new(name=name, type="AREA")
    ld.energy = energy
    ld.color = color
    ld.shape = "RECTANGLE" if size_y else "SQUARE"
    ld.size = size
    if size_y:
        ld.size_y = size_y
    if hasattr(ld, "spread"):
        ld.spread = spread
    obj = bpy.data.objects.new(name, ld)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    return obj


def setup_studio_lights(mode="camera"):
    # Clean neutral soft key + cool metallic edge rim + restrained violet studio glow
    if mode == "camera":
        add_area_light("KeySoft", (-1.05, -1.2, 1.38), (50, 0, -40), energy=68, size=1.2, size_y=0.8, color=(0.98, 0.98, 1.0), spread=1.25)
        add_area_light("FillLeft", (-1.45, -0.35, 0.52), (76, 0, -76), energy=14, size=1.0, size_y=0.65, color=(0.86, 0.88, 1.0), spread=1.6)
        add_area_light("RimCool", (1.05, 1.15, 1.15), (120, 0, 142), energy=58, size=1.05, size_y=0.4, color=(0.88, 0.92, 1.0), spread=1.15)
        add_area_light("VioletUnder", (-0.1, 0.45, 0.36), (110, 0, 168), energy=15, size=0.95, size_y=0.45, color=(0.56, 0.34, 0.96), spread=1.35)
        add_area_light("VioletGlassKick", (-0.82, -0.95, 0.24), (82, 0, -34), energy=14, size=0.55, size_y=0.45, color=(0.64, 0.40, 1.0), spread=1.25)
    elif mode == "lens":
        # Top-down & side rim lights angled off camera axis so dark background stays obsidian
        add_area_light("KeyTopLeft", (-0.65, -0.55, 1.35), (28, -18, -12), energy=72, size=1.1, size_y=0.65, color=(0.98, 0.98, 1.0), spread=1.05)
        add_area_light("RimTopRight", (0.75, 0.72, 1.25), (125, 0, 145), energy=82, size=1.2, size_y=0.38, color=(0.90, 0.93, 1.0), spread=1.0)
        add_area_light("VioletGlassRim", (-0.45, 0.55, 0.42), (105, 0, 165), energy=18, size=0.85, size_y=0.4, color=(0.56, 0.33, 0.98), spread=1.15)
        add_area_light("VioletFrontFill", (-0.75, -0.45, 0.30), (75, 0, -55), energy=12, size=0.65, size_y=0.35, color=(0.62, 0.38, 1.0), spread=1.1)
    elif mode == "notebook":
        # Tight overhead-right key illuminates storyboard spreads on right while keeping top-left dark for headline
        add_area_light("KeyRightTop", (0.55, -0.45, 1.22), (24, 18, 22), energy=42, size=0.95, size_y=0.75, color=(1.0, 0.97, 0.94), spread=0.98)
        add_area_light("FillSoft", (-0.65, -0.75, 0.85), (42, -16, -24), energy=11, size=0.75, size_y=0.6, color=(0.90, 0.92, 1.0), spread=1.1)
        add_area_light("VioletSpineRim", (0.18, 0.72, 0.48), (112, 0, 175), energy=14, size=0.85, size_y=0.4, color=(0.56, 0.34, 0.96), spread=1.15)
        add_area_light("VioletFloorEdge", (-0.12, 0.35, 0.20), (96, 0, 155), energy=6, size=0.65, size_y=0.3, color=(0.55, 0.33, 0.95), spread=1.2)
