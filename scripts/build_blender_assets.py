"""
Blender 4.5 Hero Architectural Props & Belarusian Landscape Models for Modul S 3D Configurator.
Exports clean non-Draco GLB models to public/models/ with Blender 4.5 EDGE_SPLIT + smooth shading.
Run via:
  "C:\\Program Files\\Blender Foundation\\Blender 4.5\\blender.exe" --background --python scripts/build_blender_assets.py
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Euler, Matrix, Vector, noise

OUT_DIR = r"C:\Users\exerp\.gemini\antigravity\scratch\moduls-banya-3d\public\models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name: str, color=(0.5, 0.5, 0.5, 1.0), metallic=0.0, roughness=0.7, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if emission is not None and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = emission
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def apply_smooth_edge_split(obj, angle_deg: float = 38.0):
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True
    mod = obj.modifiers.new(name="EdgeSplit", type="EDGE_SPLIT")
    mod.split_angle = math.radians(angle_deg)
    mod.use_edge_angle = True


def create_mesh_obj(name: str, bm: bmesh.types.BMesh, mat=None, smooth_angle: float = 38.0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    apply_smooth_edge_split(obj, smooth_angle)
    return obj


def add_box(bm, center: Vector, size: Vector, rot_euler=(0.0, 0.0, 0.0), bevel: float = 0.0):
    m = Matrix.Translation(center) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((size.x, size.y, size.z, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=m)
    if bevel > 0.0:
        verts = res["verts"]
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    return res["verts"]


def add_cyl(bm, center: Vector, r1: float, r2: float, depth: float, segs: int = 24, rot_euler=(0.0, 0.0, 0.0), cap_ends=True):
    m = Matrix.Translation(center) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    res = bmesh.ops.create_cone(
        bm,
        cap_ends=cap_ends,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=depth,
        matrix=m,
    )
    return res["verts"]


def export_glb(objs, filename: str):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    for o in objs:
        if o.type == "MESH":
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    filepath = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
    )
    size_kb = os.path.getsize(filepath) / 1024.0
    print(f"Exported {filename} ({size_kb:.1f} KB)")


# 1. SAUNA STOVE (mesh cage + 65 gabbro-diabase stones + firebox glass + ember core + flue collar)
def build_sauna_stove():
    clear_scene()
    m_steel = make_mat("StoveSteel", (0.045, 0.048, 0.052, 1.0), metallic=0.82, roughness=0.42)
    m_chrome = make_mat("StoveChrome", (0.72, 0.74, 0.76, 1.0), metallic=0.95, roughness=0.22)
    m_stone = make_mat("GabbroStone", (0.11, 0.115, 0.12, 1.0), metallic=0.0, roughness=0.88)
    m_glass = make_mat("FireGlass", (0.04, 0.03, 0.025, 1.0), metallic=0.1, roughness=0.08)
    m_ember = make_mat("EmberGlow", (1.0, 0.36, 0.06, 1.0), metallic=0.0, roughness=0.6, emission=(1.0, 0.35, 0.05, 1.0), emission_strength=4.5)

    # Outer cage, base plinth, rings, ribs, firebox frame, flue collar
    bm_steel = bmesh.new()
    # Base plinth
    add_cyl(bm_steel, Vector((0, 0, 0.03)), 0.26, 0.26, 0.06, segs=24)
    # Inner firebox core cylinder
    add_cyl(bm_steel, Vector((0, 0, 0.30)), 0.17, 0.17, 0.48, segs=16)
    # Upper collar / flue starter
    add_cyl(bm_steel, Vector((0, 0, 0.76)), 0.062, 0.062, 0.22, segs=20)
    # Cage horizontal rings
    for z in (0.08, 0.28, 0.48, 0.68):
        for i in range(16):
            a0 = (i / 16.0) * math.tau
            a1 = ((i + 1) / 16.0) * math.tau
            mid_a = 0.5 * (a0 + a1)
            r = 0.245
            seg_len = 2.0 * r * math.sin(math.pi / 16.0) + 0.004
            add_box(bm_steel, Vector((math.cos(mid_a) * r, math.sin(mid_a) * r, z)), Vector((0.012, seg_len, 0.014)), (0, 0, mid_a))
    # 12 vertical steel cage bars
    for i in range(12):
        a = (i / 12.0) * math.tau
        r = 0.245
        add_box(bm_steel, Vector((math.cos(a) * r, math.sin(a) * r, 0.38)), Vector((0.014, 0.014, 0.62)), (0, 0, a))
    # Front cast-iron firebox bezel (+Y front in Blender -> +Z in glTF after Y-up? Wait: Blender Z=up -> glTF Y=up, Blender -Y -> glTF +Z)
    # Place front door facing -Y in Blender so it faces +Z in Three.js!
    add_box(bm_steel, Vector((0, -0.225, 0.24)), Vector((0.26, 0.04, 0.28)), bevel=0.008)
    # Ash pan drawer below door
    add_box(bm_steel, Vector((0, -0.235, 0.075)), Vector((0.18, 0.03, 0.055)), bevel=0.005)
    o_steel = create_mesh_obj("stove_body", bm_steel, m_steel, 36.0)

    # Chrome handle & air vent slider
    bm_chr = bmesh.new()
    add_box(bm_chr, Vector((0.10, -0.258, 0.24)), Vector((0.014, 0.022, 0.075)), bevel=0.003)
    add_box(bm_chr, Vector((0.0, -0.255, 0.075)), Vector((0.055, 0.015, 0.014)), bevel=0.003)
    o_chr = create_mesh_obj("stove_chrome", bm_chr, m_chrome, 40.0)

    # Firebox glass & glowing ember behind it
    bm_gl = bmesh.new()
    add_box(bm_gl, Vector((0, -0.246, 0.24)), Vector((0.19, 0.006, 0.21)))
    o_gl = create_mesh_obj("stove_glass", bm_gl, m_glass, 30.0)

    bm_em = bmesh.new()
    add_box(bm_em, Vector((0, -0.236, 0.22)), Vector((0.17, 0.012, 0.16)))
    # Top glowing stone bed hint
    add_cyl(bm_em, Vector((0, 0, 0.56)), 0.14, 0.11, 0.04, segs=12)
    o_em = create_mesh_obj("stove_ember", bm_em, m_ember, 45.0)

    # 65 organically displaced gabbro-diabase stones
    bm_st = bmesh.new()
    rng = random.Random(101)
    stone_idx = 0
    # Ring layers inside cage + dome on top
    for layer_z, count, r_min, r_max in [
        (0.14, 10, 0.185, 0.225),
        (0.24, 10, 0.185, 0.225),
        (0.34, 10, 0.185, 0.225),
        (0.45, 11, 0.180, 0.225),
        (0.56, 12, 0.095, 0.215),
        (0.64, 9, 0.080, 0.175),
        (0.70, 5, 0.075, 0.125),
    ]:
        for i in range(count):
            ang = (i / count) * math.tau + rng.uniform(-0.22, 0.22)
            rad = rng.uniform(r_min, r_max)
            pos = Vector((math.cos(ang) * rad, math.sin(ang) * rad, layer_z + rng.uniform(-0.015, 0.018)))
            # Leave opening near front door (-Y) on lower layers
            if layer_z < 0.42 and pos.y < -0.14 and abs(pos.x) < 0.15:
                continue
            res = bmesh.ops.create_icosphere(bm_st, subdivisions=1, radius=rng.uniform(0.036, 0.052))
            rot_m = Euler((rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3)), "XYZ").to_matrix()
            sx, sy, sz = rng.uniform(0.8, 1.25), rng.uniform(0.75, 1.2), rng.uniform(0.65, 1.05)
            seed_v = Vector((stone_idx * 1.7, stone_idx * 0.9, 0.0))
            for v in res["verts"]:
                p = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
                n = noise.noise(p * 8.0 + seed_v)
                p *= (1.0 + 0.18 * n)
                v.co = pos + (rot_m @ p)
            stone_idx += 1
    o_st = create_mesh_obj("stove_stones", bm_st, m_stone, 65.0)
    export_glb([o_steel, o_chr, o_gl, o_em, o_st], "sauna_stove.glb")


# 2. FURAKO PLUNGE TUB (staved cedar tub + stainless bands + external wood heater + steps + water)
def build_plunge_tub():
    clear_scene()
    m_cedar = make_mat("TubCedar", (0.44, 0.26, 0.14, 1.0), metallic=0.0, roughness=0.64)
    m_steel = make_mat("TubStainless", (0.68, 0.70, 0.72, 1.0), metallic=0.92, roughness=0.28)
    m_dark = make_mat("TubBlack", (0.05, 0.055, 0.06, 1.0), metallic=0.75, roughness=0.45)
    m_water = make_mat("TubWater", (0.14, 0.36, 0.42, 1.0), metallic=0.05, roughness=0.06)

    bm_wood = bmesh.new()
    r_outer = 0.92
    r_inner = 0.86
    stave_count = 36
    # Bottom floor disc
    add_cyl(bm_wood, Vector((0, 0, 0.12)), r_outer - 0.02, r_outer - 0.02, 0.05, segs=36)
    # 36 beveled cedar staves
    stave_w = (2.0 * math.pi * r_outer) / stave_count - 0.004
    for i in range(stave_count):
        a = (i / stave_count) * math.tau
        r_mid = 0.5 * (r_outer + r_inner)
        add_box(bm_wood, Vector((math.cos(a) * r_mid, math.sin(a) * r_mid, 0.52)), Vector((0.045, stave_w, 1.02)), (0, 0, a), bevel=0.003)
    # Top cedar rim segments
    for i in range(24):
        a = (i / 24.0) * math.tau
        seg_l = (2.0 * math.pi * 0.89) / 24.0 + 0.02
        add_box(bm_wood, Vector((math.cos(a) * 0.89, math.sin(a) * 0.89, 1.035)), Vector((0.11, seg_l, 0.032)), (0, 0, a), bevel=0.004)
    # Internal circular seating bench
    for i in range(18):
        a = (i / 18.0) * math.tau
        seg_l = (2.0 * math.pi * 0.66) / 18.0 + 0.015
        add_box(bm_wood, Vector((math.cos(a) * 0.66, math.sin(a) * 0.66, 0.44)), Vector((0.32, seg_l, 0.035)), (0, 0, a), bevel=0.003)
    # 2-step timber ladder at -Y front
    add_box(bm_wood, Vector((0, -1.08, 0.20)), Vector((0.68, 0.24, 0.04)), bevel=0.004)
    add_box(bm_wood, Vector((0, -1.26, 0.09)), Vector((0.68, 0.24, 0.04)), bevel=0.004)
    for sx in (-0.28, 0.28):
        add_box(bm_wood, Vector((sx, -1.17, 0.14)), Vector((0.045, 0.42, 0.24)), bevel=0.003)
    o_wood = create_mesh_obj("tub_wood", bm_wood, m_cedar, 36.0)

    # Stainless tension bands + external cylindrical wood heater (+X side) + flue
    bm_st = bmesh.new()
    for bz in (0.26, 0.78):
        for i in range(28):
            a = (i / 28.0) * math.tau
            seg_l = (2.0 * math.pi * 0.928) / 28.0 + 0.006
            add_box(bm_st, Vector((math.cos(a) * 0.928, math.sin(a) * 0.928, bz)), Vector((0.008, seg_l, 0.032)), (0, 0, a))
    # External heater drum on +X
    add_cyl(bm_st, Vector((1.24, 0.0, 0.42)), 0.22, 0.22, 0.68, segs=22)
    # Connecting water pipes
    add_cyl(bm_st, Vector((1.04, -0.06, 0.28)), 0.028, 0.028, 0.28, segs=12, rot_euler=(0, math.pi / 2, 0))
    add_cyl(bm_st, Vector((1.04, 0.06, 0.56)), 0.028, 0.028, 0.28, segs=12, rot_euler=(0, math.pi / 2, 0))
    # Chimney pipe + rain cap
    add_cyl(bm_st, Vector((1.24, 0.0, 1.32)), 0.055, 0.055, 1.15, segs=18)
    add_cyl(bm_st, Vector((1.24, 0.0, 1.94)), 0.11, 0.02, 0.08, segs=18)
    o_st = create_mesh_obj("tub_steel", bm_st, m_steel, 38.0)

    # Heater firebox door
    bm_dk = bmesh.new()
    add_box(bm_dk, Vector((1.46, 0.0, 0.38)), Vector((0.03, 0.22, 0.24)), bevel=0.005)
    o_dk = create_mesh_obj("tub_heater_door", bm_dk, m_dark, 35.0)

    # Water disc
    bm_wt = bmesh.new()
    add_cyl(bm_wt, Vector((0, 0, 0.88)), 0.855, 0.855, 0.02, segs=36)
    o_wt = create_mesh_obj("tub_water", bm_wt, m_water, 30.0)

    export_glb([o_wood, o_st, o_dk, o_wt], "plunge_tub.glb")


# 3. SCANDINAVIAN SLATTED DECK CHAIR (matching Modul S 6909223)
def build_deck_chair():
    clear_scene()
    m_wood = make_mat("ChairTimber", (0.56, 0.36, 0.18, 1.0), metallic=0.0, roughness=0.65)
    bm = bmesh.new()
    # Two side A-frame runners + angled legs
    for sx in (-0.29, 0.29):
        add_box(bm, Vector((sx, 0.0, 0.03)), Vector((0.04, 0.78, 0.06)), bevel=0.004)
        add_box(bm, Vector((sx, -0.26, 0.22)), Vector((0.04, 0.055, 0.42)), (0.18, 0, 0), bevel=0.004)
        add_box(bm, Vector((sx, 0.18, 0.46)), Vector((0.04, 0.055, 0.86)), (-0.42, 0, 0), bevel=0.004)
        # Armrests
        add_box(bm, Vector((sx, -0.04, 0.48)), Vector((0.06, 0.56, 0.032)), (-0.08, 0, 0), bevel=0.004)
    # 5 seat slats
    for i in range(5):
        y = -0.26 + i * 0.095
        z = 0.34 - i * 0.026
        add_box(bm, Vector((0, y, z)), Vector((0.56, 0.075, 0.022)), (-0.28, 0, 0), bevel=0.003)
    # 6 backrest slats
    for i in range(6):
        y = 0.11 + i * 0.046
        z = 0.36 + i * 0.092
        add_box(bm, Vector((0, y, z)), Vector((0.54, 0.022, 0.075)), (-0.42, 0, 0), bevel=0.003)
    obj = create_mesh_obj("deck_chair", bm, m_wood, 36.0)
    export_glb([obj], "deck_chair.glb")


# 4. SAUNA BUCKET & LADLE
def build_sauna_bucket():
    clear_scene()
    m_wood = make_mat("BucketWood", (0.58, 0.38, 0.20, 1.0), metallic=0.0, roughness=0.62)
    m_band = make_mat("BucketBand", (0.12, 0.12, 0.13, 1.0), metallic=0.88, roughness=0.35)
    bm_w = bmesh.new()
    add_cyl(bm_w, Vector((0, 0, 0.03)), 0.115, 0.115, 0.02, segs=20)
    for i in range(18):
        a = (i / 18.0) * math.tau
        add_box(bm_w, Vector((math.cos(a) * 0.125, math.sin(a) * 0.125, 0.12)), Vector((0.016, 0.042, 0.22)), (0, 0, a), bevel=0.002)
    # Ladle resting diagonally
    add_box(bm_w, Vector((0.06, 0.0, 0.27)), Vector((0.36, 0.022, 0.014)), (0, 0.45, 0.2), bevel=0.003)
    add_cyl(bm_w, Vector((-0.07, -0.02, 0.19)), 0.042, 0.032, 0.045, segs=14, rot_euler=(0, 0.45, 0))
    o_w = create_mesh_obj("bucket_wood", bm_w, m_wood, 36.0)

    bm_b = bmesh.new()
    for bz, br in ((0.06, 0.132), (0.18, 0.135)):
        for i in range(20):
            a = (i / 20.0) * math.tau
            add_box(bm_b, Vector((math.cos(a) * br, math.sin(a) * br, bz)), Vector((0.005, 0.044, 0.014)), (0, 0, a))
    o_b = create_mesh_obj("bucket_bands", bm_b, m_band, 36.0)
    export_glb([o_w, o_b], "sauna_bucket.glb")


# 5. ARCHITECTURAL UP-DOWN WALL SCONCE
def build_wall_sconce():
    clear_scene()
    m_body = make_mat("SconceBlack", (0.04, 0.042, 0.045, 1.0), metallic=0.80, roughness=0.35)
    m_glow = make_mat("LampGlow", (1.0, 0.84, 0.56, 1.0), metallic=0.0, roughness=0.25, emission=(1.0, 0.78, 0.45, 1.0), emission_strength=3.6)

    bm_b = bmesh.new()
    add_box(bm_b, Vector((0, -0.055, 0)), Vector((0.09, 0.10, 0.24)), bevel=0.006)
    add_box(bm_b, Vector((0, -0.015, 0)), Vector((0.07, 0.03, 0.18)), bevel=0.003)
    o_b = create_mesh_obj("sconce_body", bm_b, m_body, 36.0)

    bm_g = bmesh.new()
    add_box(bm_g, Vector((0, -0.062, 0.121)), Vector((0.072, 0.075, 0.008)))
    add_box(bm_g, Vector((0, -0.062, -0.121)), Vector((0.072, 0.075, 0.008)))
    o_g = create_mesh_obj("sconce_glow", bm_g, m_glow, 30.0)
    export_glb([o_b, o_g], "wall_sconce.glb")


# 6. LANDSCAPE PATH BOLLARD LAMP
def build_bollard_lamp():
    clear_scene()
    m_body = make_mat("BollardDark", (0.05, 0.055, 0.06, 1.0), metallic=0.82, roughness=0.36)
    m_glow = make_mat("LampGlow", (1.0, 0.86, 0.60, 1.0), metallic=0.0, roughness=0.2, emission=(1.0, 0.80, 0.48, 1.0), emission_strength=3.4)

    bm_b = bmesh.new()
    add_cyl(bm_b, Vector((0, 0, 0.012)), 0.085, 0.085, 0.024, segs=20)
    add_cyl(bm_b, Vector((0, 0, 0.29)), 0.056, 0.056, 0.54, segs=20)
    add_cyl(bm_b, Vector((0, 0, 0.66)), 0.060, 0.056, 0.04, segs=20)
    o_b = create_mesh_obj("bollard_body", bm_b, m_body, 36.0)

    bm_g = bmesh.new()
    add_cyl(bm_g, Vector((0, 0, 0.60)), 0.052, 0.052, 0.085, segs=20)
    o_g = create_mesh_obj("bollard_glow", bm_g, m_glow, 36.0)
    export_glb([o_b, o_g], "bollard_lamp.glb")


# 7. GRANITE BOULDER (with UVs for rock_08 PBR)
def build_boulder():
    clear_scene()
    m_rock = make_mat("GraniteRock", (0.42, 0.43, 0.44, 1.0), metallic=0.0, roughness=0.88)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=0.52)
    seed = Vector((4.2, 1.9, 7.1))
    for v in bm.verts:
        p = Vector((v.co.x * 1.25, v.co.y * 0.95, v.co.z * 0.68))
        n1 = noise.noise(p * 2.2 + seed)
        n2 = noise.noise(p * 5.1 + seed) * 0.35
        p *= (1.0 + 0.24 * n1 + 0.08 * n2)
        if p.z < -0.18:
            p.z = -0.18 + (p.z + 0.18) * 0.25
        v.co = p + Vector((0, 0, 0.18))
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            u = 0.5 + math.atan2(co.y, co.x) / math.tau
            v = 0.5 + co.z * 0.8
            loop[uv_layer].uv = (u, v)
    obj = create_mesh_obj("boulder", bm, m_rock, 55.0)
    export_glb([obj], "boulder.glb")


FOLIAGE_DIR = r"C:\Users\exerp\.gemini\antigravity\scratch\moduls-banya-3d\public\textures\foliage"


def make_foliage_card_mat(name: str, png_filename: str):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    img_path = os.path.join(FOLIAGE_DIR, png_filename)
    img = bpy.data.images.load(img_path, check_existing=True)
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = img
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_node.outputs["Alpha"], bsdf.inputs["Alpha"])
    bsdf.inputs["Roughness"].default_value = 0.78
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.25
    mat.blend_method = "CLIP"
    mat.alpha_threshold = 0.42
    mat.use_backface_culling = False
    return mat


def add_cupped_branch_card(bm, uv_layer, center: Vector, euler_xyz, width: float, height: float, cup: float = 0.14):
    rot_m = Euler(euler_xyz, "XYZ").to_matrix()
    grid = []
    for r in range(3):
        v = r / 2.0
        row = []
        for c in range(3):
            u = c / 2.0
            lx = (u - 0.5) * width
            lz = (v - 0.5) * height
            ly = -cup * (abs(u - 0.5) * 1.45 + abs(v - 0.5) * 0.9)
            row.append(bm.verts.new(center + rot_m @ Vector((lx, ly, lz))))
        grid.append(row)
    for r in range(2):
        for c in range(2):
            f = bm.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
            f.smooth = True
            u0, u1 = c / 2.0, (c + 1) / 2.0
            v0, v1 = r / 2.0, (r + 1) / 2.0
            for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv


def transfer_volumetric_normals(target_obj, lobes):
    h_bm = bmesh.new()
    for center, scale_xyz in lobes:
        s_bm = bmesh.new()
        bmesh.ops.create_icosphere(s_bm, subdivisions=2, radius=1.0)
        for v in s_bm.verts:
            v.co = Vector((v.co.x * scale_xyz[0], v.co.y * scale_xyz[1], v.co.z * scale_xyz[2])) + center
        for f in s_bm.faces:
            f.smooth = True
        tmp = bpy.data.meshes.new("tmp_hull")
        s_bm.to_mesh(tmp)
        s_bm.free()
        h_bm.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
    h_mesh = bpy.data.meshes.new("NormalHull")
    h_bm.to_mesh(h_mesh)
    h_bm.free()
    hull_obj = bpy.data.objects.new("NormalHull", h_mesh)
    bpy.context.collection.objects.link(hull_obj)
    bpy.context.view_layer.objects.active = target_obj
    mod = target_obj.modifiers.new(name="TransferVolumetricNormals", type="DATA_TRANSFER")
    mod.object = hull_obj
    mod.use_loop_data = True
    mod.data_types_loops = {"CUSTOM_NORMAL"}
    mod.loop_mapping = "POLYINTERP_NEAREST"
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(hull_obj, do_unlink=True)
    bpy.data.meshes.remove(h_mesh)


# 8. AAA BELARUSIAN SPRUCE TREE (curved trunk + cupped pine-needle bough cards + volumetric normals)
def build_spruce_tree():
    clear_scene()
    m_bark = make_mat("SpruceBark", (0.20, 0.14, 0.10, 1.0), metallic=0.0, roughness=0.92)
    m_bough = make_foliage_card_mat("SpruceBoughs", "spruce_bough.png")

    bm_trunk = bmesh.new()
    segs = 9
    rings = []
    for k in range(8):
        t = k / 7.0
        z = t * 5.8
        r = 0.14 * (1.0 - t * 0.86) + (0.045 if k == 0 else 0.0)
        cx = math.sin(t * 2.1) * 0.04
        cy = math.cos(t * 1.8) * 0.03
        ring = []
        for s in range(segs):
            a = (s / segs) * math.tau
            ring.append(bm_trunk.verts.new(Vector((cx + math.cos(a) * r, cy + math.sin(a) * r, z))))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm_trunk.faces.new((rings[k][s], rings[k][ns], rings[k + 1][ns], rings[k + 1][s]))
    o_trunk = create_mesh_obj("spruce_trunk", bm_trunk, m_bark, 55.0)

    bm_fol = bmesh.new()
    uv = bm_fol.loops.layers.uv.new("UVMap")
    rng = random.Random(42)
    tiers = [
        (1.25, 1.45, 9, 1.35),
        (1.85, 1.32, 9, 1.25),
        (2.45, 1.18, 8, 1.15),
        (3.05, 1.02, 8, 1.05),
        (3.65, 0.86, 7, 0.95),
        (4.25, 0.70, 6, 0.84),
        (4.80, 0.52, 5, 0.72),
        (5.30, 0.34, 4, 0.58),
    ]
    for tidx, (tz, max_r, branches, card_sz) in enumerate(tiers):
        for b in range(branches):
            ang = (b / branches) * math.tau + tidx * 0.55 + rng.uniform(-0.22, 0.22)
            rad = max_r * rng.uniform(0.50, 0.72)
            pos = Vector((math.cos(ang) * rad, math.sin(ang) * rad, tz + rng.uniform(-0.08, 0.08)))
            # Drooping horizontal-tilted needle bough card + crossed inner card for 360° volume
            add_cupped_branch_card(
                bm_fol,
                uv,
                pos,
                (1.18 + rng.uniform(-0.18, 0.18), rng.uniform(-0.22, 0.22), ang + math.pi / 2),
                card_sz * 1.15,
                card_sz * 1.25,
                cup=0.14,
            )
            add_cupped_branch_card(
                bm_fol,
                uv,
                pos + Vector((0, 0, 0.08)),
                (0.75 + rng.uniform(-0.15, 0.15), rng.uniform(-0.25, 0.25), ang + math.pi / 2 + 0.5),
                card_sz * 0.95,
                card_sz * 1.05,
                cup=0.12,
            )
    # Spire apex cross-cards
    for a in (0.0, math.pi / 2):
        add_cupped_branch_card(bm_fol, uv, Vector((0, 0, 5.75)), (0.05, 0.0, a), 0.75, 1.05, cup=0.06)

    bmesh.ops.recalc_face_normals(bm_fol, faces=bm_fol.faces)
    fol_mesh = bpy.data.meshes.new("SpruceBoughsMesh")
    bm_fol.to_mesh(fol_mesh)
    bm_fol.free()
    o_fol = bpy.data.objects.new("spruce_foliage", fol_mesh)
    bpy.context.collection.objects.link(o_fol)
    o_fol.data.materials.append(m_bough)
    transfer_volumetric_normals(o_fol, [(Vector((0, 0, 3.3)), (1.55, 1.55, 2.75))])
    export_glb([o_trunk, o_fol], "spruce_tree.glb")


# 9. SLENDER WHITE-BARKED BIRCH TREE (with cupped serrated birch leaf cards)
def build_birch_tree():
    clear_scene()
    m_bark = make_mat("BirchBark", (0.82, 0.80, 0.76, 1.0), metallic=0.0, roughness=0.82)
    m_leaves = make_foliage_card_mat("BirchLeaves", "birch_twig.png")

    bm_t = bmesh.new()
    segs = 8
    def add_limb(pts, radii):
        rings = []
        for idx, (pt, r) in enumerate(zip(pts, radii)):
            tang = (pts[min(idx + 1, len(pts) - 1)] - pts[max(idx - 1, 0)]).normalized()
            rot = tang.to_track_quat("Z", "Y").to_matrix()
            ring = []
            for s in range(segs):
                a = (s / segs) * math.tau
                ring.append(bm_t.verts.new(pt + rot @ Vector((math.cos(a) * r, math.sin(a) * r, 0))))
            rings.append(ring)
        for k in range(len(rings) - 1):
            for s in range(segs):
                ns = (s + 1) % segs
                bm_t.faces.new((rings[k][s], rings[k][ns], rings[k + 1][ns], rings[k + 1][s]))

    add_limb([Vector((0, 0, 0)), Vector((0.06, 0.04, 1.5)), Vector((0.12, 0.09, 3.2)), Vector((0.04, 0.14, 4.9))], [0.11, 0.08, 0.055, 0.025])
    add_limb([Vector((-0.05, -0.02, 0.4)), Vector((-0.26, -0.12, 1.8)), Vector((-0.44, -0.18, 3.4)), Vector((-0.52, -0.14, 4.5))], [0.075, 0.055, 0.038, 0.018])
    add_limb([Vector((0.09, 0.07, 2.3)), Vector((0.55, 0.32, 3.3)), Vector((0.88, 0.46, 4.1))], [0.04, 0.026, 0.014])
    add_limb([Vector((-0.34, -0.15, 2.5)), Vector((-0.82, 0.25, 3.4)), Vector((-1.05, 0.45, 4.0))], [0.035, 0.022, 0.012])
    o_t = create_mesh_obj("birch_trunk", bm_t, m_bark, 45.0)

    bm_fol = bmesh.new()
    uv = bm_fol.loops.layers.uv.new("UVMap")
    rng = random.Random(77)
    clusters = [
        (0.05, 0.14, 4.85, 1.35),
        (0.75, 0.40, 4.05, 1.25),
        (-0.55, -0.16, 4.45, 1.30),
        (-0.98, 0.38, 3.85, 1.18),
        (0.42, -0.45, 3.70, 1.15),
        (-0.20, 0.55, 4.25, 1.20),
        (0.18, 0.05, 3.55, 1.22),
        (-0.48, -0.52, 3.30, 1.08),
    ]
    for cx, cy, cz, sz in clusters:
        for k in range(5):
            off = Vector((rng.uniform(-0.32, 0.32), rng.uniform(-0.32, 0.32), rng.uniform(-0.25, 0.28)))
            add_cupped_branch_card(
                bm_fol,
                uv,
                Vector((cx, cy, cz)) + off,
                (rng.uniform(0.35, 1.25), rng.uniform(-0.45, 0.45), rng.uniform(0, math.tau)),
                sz * rng.uniform(0.85, 1.1),
                sz * rng.uniform(0.85, 1.1),
                cup=0.14,
            )
    bmesh.ops.recalc_face_normals(bm_fol, faces=bm_fol.faces)
    fol_mesh = bpy.data.meshes.new("BirchLeavesMesh")
    bm_fol.to_mesh(fol_mesh)
    bm_fol.free()
    o_fol = bpy.data.objects.new("birch_foliage", fol_mesh)
    bpy.context.collection.objects.link(o_fol)
    o_fol.data.materials.append(m_leaves)
    transfer_volumetric_normals(o_fol, [(Vector((0, 0, 4.1)), (1.5, 1.5, 1.2))])
    export_glb([o_t, o_fol], "birch_tree.glb")


# 10. ORNAMENTAL GARDEN BUSH (hydrangea cluster cards)
def build_ornamental_bush():
    clear_scene()
    m_bush = make_foliage_card_mat("BushFoliage", "bush_cluster.png")
    bm_fol = bmesh.new()
    uv = bm_fol.loops.layers.uv.new("UVMap")
    rng = random.Random(205)
    for i in range(14):
        a = (i / 14.0) * math.tau + rng.uniform(-0.15, 0.15)
        rad = rng.uniform(0.08, 0.28)
        c = Vector((math.cos(a) * rad, math.sin(a) * rad, rng.uniform(0.28, 0.48)))
        add_cupped_branch_card(
            bm_fol,
            uv,
            c,
            (rng.uniform(0.2, 1.1), rng.uniform(-0.4, 0.4), a + math.pi / 2),
            rng.uniform(0.68, 0.88),
            rng.uniform(0.68, 0.88),
            cup=0.12,
        )
    bmesh.ops.recalc_face_normals(bm_fol, faces=bm_fol.faces)
    fol_mesh = bpy.data.meshes.new("BushMesh")
    bm_fol.to_mesh(fol_mesh)
    bm_fol.free()
    o_fol = bpy.data.objects.new("ornamental_bush", fol_mesh)
    bpy.context.collection.objects.link(o_fol)
    o_fol.data.materials.append(m_bush)
    transfer_volumetric_normals(o_fol, [(Vector((0, 0, 0.35)), (0.65, 0.65, 0.45))])
    export_glb([o_fol], "ornamental_bush.glb")


def main():
    build_sauna_stove()
    build_plunge_tub()
    build_deck_chair()
    build_sauna_bucket()
    build_wall_sconce()
    build_bollard_lamp()
    build_boulder()
    build_spruce_tree()
    build_birch_tree()
    build_ornamental_bush()
    print("ALL_BLENDER_ASSETS_EXPORTED_OK")


if __name__ == "__main__":
    main()
