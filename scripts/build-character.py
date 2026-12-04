"""
Builds the services-road character (public/models/thinklab-man*.glb) from the
Mixamo downloads.

  blender -b --factory-startup --python scripts/build-character.py -- <src_dir> <out_dir>

<src_dir> must contain:
  Walking (1).fbx       walk, downloaded "With Skin", In Place   (the bind skeleton + mesh)
  Running.fbx           run,   "Without Skin"
  Breathing Idle.fbx    idle,  "Without Skin"
  Pointing.fbx          point, "Without Skin"
  Waving.fbx            wave,  "Without Skin"
  textures/basecolor.jpg, textures/metal_roughness.jpg, textures/normal.png
                        (the original Tripo PBR maps; the decimated mesh kept the UVs)

Writes <out_dir>/thinklab-man.glb (desktop: 2K colour, 1K normal + metal/roughness)
and <out_dir>/thinklab-man-mobile.glb (1K colour + 1K normal), Draco-compressed,
with clips named walk / run / idle / point / wave. Normally <out_dir> is public/models.

Why the retarget: Mixamo exports "Without Skin" clips on its T-pose skeleton,
while the skinned walk uses this character's arms-down rest pose. Both rigs are
the same Mixamo skeleton, so each bone's armature-space orientation is copied
across frame by frame (re-applying the clip's local rotations instead would bend
the arms twice).
"""
import bpy, sys, os
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
os.makedirs(OUT, exist_ok=True)

CLIPS = [('Running.fbx', 'run'), ('Breathing Idle.fbx', 'idle'),
         ('Pointing.fbx', 'point'), ('Waving.fbx', 'wave')]

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
scn.render.fps = 30

bpy.ops.import_scene.fbx(filepath=os.path.join(SRC, 'Walking (1).fbx'))
T = next(o for o in scn.objects if o.type == 'ARMATURE')
MESH = next(o for o in scn.objects if o.type == 'MESH')
T.name = 'Character'
MESH.name = 'thinklab_man'
walk = T.animation_data.action
walk.name = 'walk'
for pb in T.pose.bones:
    pb.rotation_mode = 'QUATERNION'


def fcurves(action):
    if getattr(action, 'layers', None):
        out = []
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    out.extend(bag.fcurves)
        return out
    return list(action.fcurves)


def retarget(fbx, name):
    objs, acts = set(scn.objects), set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=os.path.join(SRC, fbx))
    S = next(o for o in set(scn.objects) - objs if o.type == 'ARMATURE')
    src = next(a for a in bpy.data.actions if a not in acts)
    f0, f1 = map(int, src.frame_range)
    new = bpy.data.actions.new(name)
    T.animation_data.action = new
    for f in range(f0, f1 + 1):
        scn.frame_set(f)
        P = {}
        for bone in T.data.bones:  # parents come before children
            n = bone.name
            sb, spb = S.data.bones.get(n), S.pose.bones.get(n)
            Rb = bone.matrix_local
            rot = (spb.matrix.to_3x3() if sb else Rb.to_3x3()).normalized()
            if bone.parent is None:
                loc = Rb.translation + (spb.matrix.translation - sb.matrix_local.translation)
            else:
                pp = bone.parent
                loc = P[pp.name] @ (pp.matrix_local.inverted() @ Rb).translation
            M = rot.to_4x4()
            M.translation = loc
            P[n] = M
            if bone.parent is None:
                basis = Rb.inverted() @ M
            else:
                rel = bone.parent.matrix_local.inverted() @ Rb
                basis = rel.inverted() @ P[bone.parent.name].inverted() @ M
            l, q, _ = basis.decompose()
            pb = T.pose.bones[n]
            pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=f)
            if bone.parent is None:
                pb.location = l
                pb.keyframe_insert('location', frame=f)
    for o in set(scn.objects) - objs:
        bpy.data.objects.remove(o)
    bpy.data.actions.remove(src)
    return new


actions = [walk] + [retarget(f, n) for f, n in CLIPS]

# Lock travel to the spot: any hips location channel that drifts more than
# 30cm over a clip is root motion (the run moves ~2.9m per loop).
for act in actions:
    for fc in fcurves(act):
        if fc.data_path.endswith('"mixamorig:Hips"].location'):
            vals = [k.co[1] for k in fc.keyframe_points]
            if vals and max(vals) - min(vals) > 0.3:
                first = vals[0]
                for k in fc.keyframe_points:
                    k.co[1] = first
                    k.handle_left[1] = first
                    k.handle_right[1] = first
                print('BUILD stripped root motion', act.name, fc.array_index)
    act.use_fake_user = True
    # Only rotations carry the motion (plus the hips bob): drop scale and every
    # other bone's location so the GLB doesn't ship ~80 constant channels.
    to_drop = [fc for fc in fcurves(act) if fc.data_path.endswith('.scale') or (
        fc.data_path.endswith('.location') and '"mixamorig:Hips"' not in fc.data_path)]
    if getattr(act, 'layers', None):
        for layer in act.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for fc in [f for f in bag.fcurves if f in to_drop]:
                        bag.fcurves.remove(fc)
    else:
        for fc in to_drop:
            act.fcurves.remove(fc)
    print('BUILD', act.name, 'channels kept', len(fcurves(act)))

# Reset the pose so bones without location/scale keys sit at their rest values.
for pb in T.pose.bones:
    pb.location = (0, 0, 0)
    pb.scale = (1, 1, 1)

# Check that no clip travels any more.
for act in actions:
    T.animation_data.action = act
    if getattr(act, 'slots', None):
        T.animation_data.action_slot = act.slots[0]
    f0, f1 = map(int, act.frame_range)
    scn.frame_set(f0); a = T.matrix_world @ T.pose.bones['mixamorig:Hips'].head
    scn.frame_set(f1); b = T.matrix_world @ T.pose.bones['mixamorig:Hips'].head
    print('BUILD clip', act.name, 'frames', f0, f1, 'travel', round((b - a).length, 3))

# Push every clip onto its own NLA track so the exporter emits each as an animation.
T.animation_data.action = None
for act in actions:
    tr = T.animation_data.nla_tracks.new()
    tr.name = act.name
    st = tr.strips.new(act.name, int(act.frame_range[0]), act)
    st.name = act.name
    tr.mute = True


# ---------- material ----------
def load(path, size, colorspace):
    img = bpy.data.images.load(path)
    img.colorspace_settings.name = colorspace
    if img.size[0] != size:
        img.scale(size, size)
    return img


tex = os.path.join(SRC, 'textures')


def build_material(color_px, extra_px, with_orm):
    mat = bpy.data.materials.new('thinklab_man')
    mat.use_nodes = True
    mat.use_backface_culling = True  # exported as single-sided
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    col = nt.nodes.new('ShaderNodeTexImage')
    col.image = load(os.path.join(tex, 'basecolor.jpg'), color_px, 'sRGB')
    nt.links.new(col.outputs['Color'], bsdf.inputs['Base Color'])
    nrm = nt.nodes.new('ShaderNodeTexImage')
    nrm.image = load(os.path.join(tex, 'normal.png'), extra_px, 'Non-Color')
    nm = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(nrm.outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    if with_orm:
        orm = nt.nodes.new('ShaderNodeTexImage')
        orm.image = load(os.path.join(tex, 'metal_roughness.jpg'), extra_px, 'Non-Color')
        sep = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(orm.outputs['Color'], sep.inputs['Color'])
        nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
        nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
    else:
        bsdf.inputs['Roughness'].default_value = 0.55
        bsdf.inputs['Metallic'].default_value = 0.0
    return mat


def export(path, mat):
    MESH.data.materials.clear()
    MESH.data.materials.append(mat)
    for o in bpy.context.view_layer.objects:
        o.select_set(o in (T, MESH))
    bpy.context.view_layer.objects.active = T
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True,
        export_animations=True, export_animation_mode='NLA_TRACKS',
        export_force_sampling=True, export_optimize_animation_size=True,
        export_def_bones=True, export_morph=False, export_skins=True,
        export_image_format='WEBP', export_image_quality=82,
        export_tangents=False, export_yup=True,
        # Draco: three.js ships the decoder (copied to public/draco/), loaded with the model.
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=7,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_draco_generic_quantization=12,
    )
    strip_constant_channels(path)
    print('BUILD wrote', path, os.path.getsize(path))


def strip_constant_channels(path):
    """The exporter samples translation/rotation/scale for every bone. Only the
    rotations move (plus the hips translation), so drop the rest and repack."""
    import json, struct
    data = open(path, 'rb').read()
    jlen = struct.unpack('<I', data[12:16])[0]
    gl = json.loads(data[20:20 + jlen])
    off = 20 + jlen
    blen = struct.unpack('<I', data[off:off + 4])[0]
    bin_ = data[off + 8:off + 8 + blen]
    nodes = gl['nodes']
    for anim in gl['animations']:
        keep = [c for c in anim['channels'] if c['target']['path'] == 'rotation' or (
            c['target']['path'] == 'translation' and nodes[c['target']['node']]['name'].endswith('Hips'))]
        used = sorted({c['sampler'] for c in keep})
        remap = {o: n for n, o in enumerate(used)}
        anim['samplers'] = [anim['samplers'][i] for i in used]
        for c in keep:
            c['sampler'] = remap[c['sampler']]
        anim['channels'] = keep
    # accessors still referenced
    acc_used = set()
    for m in gl['meshes']:
        for p in m['primitives']:
            acc_used |= set(p['attributes'].values())
            if 'indices' in p:
                acc_used.add(p['indices'])
    for s in gl.get('skins', []):
        if 'inverseBindMatrices' in s:
            acc_used.add(s['inverseBindMatrices'])
    for a in gl['animations']:
        for s in a['samplers']:
            acc_used |= {s['input'], s['output']}
    acc_order = sorted(acc_used)
    amap = {o: n for n, o in enumerate(acc_order)}
    gl['accessors'] = [gl['accessors'][i] for i in acc_order]
    for m in gl['meshes']:
        for p in m['primitives']:
            p['attributes'] = {k: amap[v] for k, v in p['attributes'].items()}
            if 'indices' in p:
                p['indices'] = amap[p['indices']]
    for s in gl.get('skins', []):
        if 'inverseBindMatrices' in s:
            s['inverseBindMatrices'] = amap[s['inverseBindMatrices']]
    for a in gl['animations']:
        for s in a['samplers']:
            s['input'], s['output'] = amap[s['input']], amap[s['output']]
    # bufferViews still referenced, then rebuild the binary chunk
    bv_refs = [a for a in gl['accessors'] if 'bufferView' in a] + gl.get('images', [])
    for m in gl['meshes']:
        for p in m['primitives']:
            ext = p.get('extensions', {}).get('KHR_draco_mesh_compression')
            if ext:
                bv_refs.append(ext)
    bv_order = sorted({r['bufferView'] for r in bv_refs})
    bmap = {o: n for n, o in enumerate(bv_order)}
    new_bin, views = bytearray(), []
    for i in bv_order:
        v = dict(gl['bufferViews'][i])
        start = v.get('byteOffset', 0)
        chunk = bin_[start:start + v['byteLength']]
        while len(new_bin) % 4:
            new_bin += b'\0'
        v['byteOffset'] = len(new_bin)
        new_bin += chunk
        views.append(v)
    while len(new_bin) % 4:
        new_bin += b'\0'
    gl['bufferViews'] = views
    for r in bv_refs:
        r['bufferView'] = bmap[r['bufferView']]
    gl['buffers'] = [{'byteLength': len(new_bin)}]
    js = json.dumps(gl, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(new_bin)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, total))
        f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
        f.write(struct.pack('<I4s', len(new_bin), b'BIN\0')); f.write(new_bin)


export(os.path.join(OUT, 'thinklab-man.glb'), build_material(2048, 1024, True))
export(os.path.join(OUT, 'thinklab-man-mobile.glb'), build_material(1024, 1024, False))
