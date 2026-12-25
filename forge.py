"""Run blender -b -t 2 -P forge.py to rebuild the shared Flagfall parts."""
import bpy,bmesh,os,math
bpy.ops.wm.read_factory_settings(use_empty=True)
def part(name,profile,depth,edge=0):
    # Model in game coordinates, convert to Blender's Z-up basis.
    mesh=bpy.data.meshes.new(name)
    n=len(profile)
    verts=[(x,-z,y) for x in (-depth/2,depth/2) for z,y in profile]
    faces=[list(range(n)),list(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh.from_pydata(verts,[],faces)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bm.calc_volume(signed=True)<0: bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    if edge:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=edge,segments=2,affect='EDGES',clamp_overlap=True)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    bm.to_mesh(mesh);bm.free();mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
part('Receiver',[(.19,.034),(.135,.105),(-.29,.105),(-.375,.056),(-.34,-.057),(-.21,-.089),(-.075,-.06),(.125,-.06),(.19,-.023)],.143,.012)
part('Stock',[(.14,.058),(.32,.058),(.375,.022),(.375,-.155),(.335,-.155),(.32,-.086),(.14,-.026)],.107,.012)
part('Grip',[(.115,-.03),(.16,-.235),(.052,-.255),(.014,-.055)],.081,.009)
part('Magazine',[(-.128,-.046),(-.164,-.277),(-.211,-.37),(-.345,-.319),(-.289,-.235),(-.259,-.048)],.093,.007)
part('Slide',[(.175,.032),(.142,.096),(-.41,.096),(-.458,.062),(-.458,-.021),(.14,-.021)],.12,.009)
part('Shroud',[(0,.074),(-.86,.074),(-1,.028),(-.935,-.058),(-.12,-.058),(0,-.025)],.118,.009)
part('Cheek',[(.148,.042),(.114,.083),(-.22,.083),(-.304,.019),(-.153,.019),(-.103,-.018),(.11,-.018)],.012,.003)
part('Wing',[(.01,.0),(-.083,.143),(-.29,.205),(-.158,.082),(-.12,.0)],.035,.005)
part('Blade',[(0,.041),(-.38,.058),(-.73,.099),(-1,.221),(-.912,.105),(-.74,.021),(-.38,-.021),(0,-.039)],.032,.003)
part('Edge',[(0,-.025),(-.38,-.007),(-.74,.035),(-.905,.12),(-1,.221),(-.914,.098),(-.742,.016),(-.38,-.026),(0,-.044)],.037,.001)
part('Fang',[(0,.052),(-.58,.07),(-1,0),(-.59,-.067),(0,-.04)],.044,.004)
part('Hook',[(0,0),(-.104,.204),(-.187,.16),(-.29,.25),(-.32,.174),(-.568,.265),(-.83,.246),(-1,.17),(-.618,.151),(-.38,.075),(-.116,-.07)],.056,.005)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('forge.glb'),export_format='GLB',export_cameras=False)
