import bpy, math, os, random
from mathutils import Vector

# FLAGFALL - 16 WEAPON BLENDER GENERATOR
# Run from Blender > Scripting > Open > Run Script.
# Exports one GLB per weapon into ~/Desktop/Flagfall_Weapon_Exports.
random.seed(19)

# Clean scene
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name != "Collection":
        bpy.data.collections.remove(c)
scene = bpy.context.scene
base = bpy.data.collections.get("Collection")
base.name = "FLAGFALL_ARSENAL_PREVIEW"

OUT = os.path.join(os.path.expanduser("~"), "Desktop", "Flagfall_Weapon_Exports")
os.makedirs(OUT, exist_ok=True)

def mat(name, color, metal=0.3, rough=0.28, glow=0.0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*color,1)
    p.inputs["Metallic"].default_value=metal; p.inputs["Roughness"].default_value=rough
    if glow:
        p.inputs["Emission Color"].default_value=(*color,1)
        p.inputs["Emission Strength"].default_value=glow
    return m

STEEL=mat("01 | Graphite titanium",(0.035,0.045,0.065),.88,.24)
BLACK=mat("02 | Ceramic black",(0.009,0.014,0.024),.55,.3)
SILVER=mat("03 | Machined steel",(.34,.42,.52),.92,.2)
RUBBER=mat("04 | Grip rubber",(.018,.022,.03),.08,.72)
GOLD=mat("05 | Brushed gold",(.72,.39,.09),.86,.22)
WHITE=mat("06 | White markings",(.72,.82,.95),.35,.3)
VIOLET=mat("07 | Rift violet",(.32,.025,1),.35,.22,5)
MAGENTA=mat("08 | Rift magenta",(1,.012,.31),.25,.2,7)
CYAN=mat("09 | Arc cyan",(.015,.62,1),.25,.2,6)
ORANGE=mat("10 | Heat orange",(1,.19,.018),.25,.24,4)
GREEN=mat("11 | Toxic green",(.12,1,.24),.2,.25,4)

PALETTES={
 "pistol":CYAN,"rifle":ORANGE,"smg":VIOLET,"shotgun":GOLD,
 "sniper":CYAN,"lmg":ORANGE,"carbine":GREEN,"burst":MAGENTA,
 "revolver":GOLD,"arc":CYAN,"crossbow":VIOLET,"knife":MAGENTA,
 "katana":VIOLET,"longsword":CYAN,"dualblades":MAGENTA,"scythe":VIOLET
}

def link_obj(obj,col):
    for c in list(obj.users_collection): c.objects.unlink(obj)
    col.objects.link(obj)
    return obj

def cube(name,loc,dim,ma,col,bev=.025):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o=link_obj(bpy.context.object,col); o.name=name; o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(ma)
    if bev:
        b=o.modifiers.new("Machined edge radii","BEVEL"); b.width=bev; b.segments=3
        o.modifiers.new("Weighted corner normals","WEIGHTED_NORMAL")
    return o

def cyl(name,loc,radius,depth,ma,col,vertices=32,axis="Z",bev=.012):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=depth,location=loc)
    o=link_obj(bpy.context.object,col); o.name=name
    if axis=="Y": o.rotation_euler[0]=math.pi/2
    if axis=="X": o.rotation_euler[1]=math.pi/2
    o.data.materials.append(ma)
    if bev:
        b=o.modifiers.new("Machined bevel","BEVEL"); b.width=bev; b.segments=2
        o.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    return o

def sphere(name,loc,scale,ma,col):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=loc)
    o=link_obj(bpy.context.object,col); o.name=name; o.scale=scale; o.data.materials.append(ma)
    for p in o.data.polygons:p.use_smooth=True
    return o

def torus(name,loc,major,minor,ma,col,rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=major,minor_radius=minor,major_segments=32,minor_segments=10,location=loc)
    o=link_obj(bpy.context.object,col);o.name=name;o.data.materials.append(ma)
    if rot:o.rotation_euler=rot
    return o

def tube(name,pts,r,ma,col):
    cu=bpy.data.curves.new(name,"CURVE");cu.dimensions="3D";cu.bevel_depth=r;cu.bevel_resolution=3
    sp=cu.splines.new("POLY");sp.points.add(len(pts)-1)
    for p,v in zip(sp.points,pts):p.co=(*v,1)
    o=bpy.data.objects.new(name,cu);col.objects.link(o);o.data.materials.append(ma);return o

def empty(name,loc,parent,col):
    o=bpy.data.objects.new(name,None);o.empty_display_type="SPHERE";o.empty_display_size=.07
    col.objects.link(o);o.location=loc;o.parent=parent;return o

def start_weapon(wid):
    col=bpy.data.collections.new("WEAPON | "+wid.upper());scene.collection.children.link(col)
    root=bpy.data.objects.new("WeaponRoot",None);root.empty_display_type="CUBE";root.empty_display_size=.12;col.objects.link(root)
    accent=PALETTES[wid]
    return col,root,accent

def gun(wid,kind):
    col,root,accent=start_weapon(wid)
    # Forward is +Z; grip is below receiver (-Y).
    dims={
      "pistol":(.30,.25,.72),"rifle":(.38,.30,1.05),"smg":(.34,.28,.82),
      "shotgun":(.39,.32,1.12),"sniper":(.36,.31,1.38),"lmg":(.46,.36,1.10),
      "carbine":(.36,.29,.94),"burst":(.37,.30,.98),"revolver":(.32,.29,.62),
      "arc":(.42,.34,.94),"crossbow":(.68,.20,.88)
    }
    w,h,l=dims[wid]
    cube(wid+" | receiver",(0,0,0),(w,h,l),STEEL,col,.045)
    cube(wid+" | upper receiver",(0,h*.43,.04),(w*.84,h*.28,l*.72),BLACK,col,.025)
    # front assembly, barrel and muzzle
    barrel_len={"pistol":.35,"revolver":.31,"sniper":.72,"shotgun":.55,"lmg":.46,"crossbow":.10}.get(wid,.42)
    cyl(wid+" | barrel",(0,.015,l*.5+barrel_len*.48),w*.105,barrel_len,BLACK,col)
    cyl(wid+" | muzzle brake",(0,.015,l*.5+barrel_len),w*.15,.10,SILVER,col)
    torus(wid+" | muzzle rim",(0,.015,l*.5+barrel_len+.05),w*.13,.012,accent,col)
    # handguard / side rails
    if wid not in ("pistol","revolver"):
        cube(wid+" | handguard",(0,-.015,l*.22),(w*1.08,h*.65,l*.43),BLACK,col,.035)
        for side in [-1,1]:
            for n in range(5):
                cube(wid+" | cooling slot",(side*w*.505,-.01,l*.05+n*l*.075),(.018,h*.18,.035),SILVER,col,.006)
            cube(wid+" | side rail",(side*w*.56,h*.22,.05),(.035,.045,l*.72),SILVER,col,.008)
    # grip and trigger guard
    cube(wid+" | pistol grip",(0,-h*.78,-l*.12),(w*.48,h*.95,w*.50),RUBBER,col,.035)
    cube(wid+" | grip backstrap",(0,-h*.82,-l*.12),(w*.51,h*.78,.055),STEEL,col,.015)
    tube(wid+" | trigger guard",[(-.09,-h*.55,-.10),(-.09,-h*.62,-.30),(0,-h*.62,-.34),(.09,-h*.62,-.30),(.09,-h*.55,-.10)],.014,SILVER,col)
    cube(wid+" | trigger",(0,-h*.58,-.19),(.025,.10,.045),GOLD,col,.008)
    # stock
    if wid not in ("pistol","revolver"):
        stocklen=.52 if wid in ("sniper","lmg") else .34
        cube(wid+" | stock",(0,.015,-l*.5-stocklen*.40),(w*.72,h*.68,stocklen),BLACK,col,.045)
        cube(wid+" | buttpad",(0,.015,-l*.5-stocklen),(w*.78,h*.78,.075),RUBBER,col,.02)
    # top picatinny rail
    cube(wid+" | top rail",(0,h*.62,.02),(w*.42,.055,l*.88),SILVER,col,.009)
    for n in range(8):
        cube(wid+" | rail tooth",(0,h*.66,-l*.38+n*l*.105),(w*.48,.025,.035),GOLD if n==0 else SILVER,col,.006)
    # optic / weapon-specific profile
    if wid in ("sniper","rifle","carbine","burst","lmg"):
        scopez=-.02 if wid=="sniper" else .0
        cyl(wid+" | optic tube",(0,h*.95,scopez),.075,.38,BLACK,col,axis="Z")
        for z in [scopez-.19,scopez+.19]:
            torus(wid+" | optic ring",(0,h*.95,z),.078,.014,accent,col)
        cube(wid+" | optic mount",(0,h*.72,scopez),(.13,.12,.18),SILVER,col,.015)
        if wid=="sniper":
            cyl("Sniper | objective lens",(0,h*.95,scopez+.205),.063,.012,CYAN,col)
            cube("Sniper | cheek rest",(0,h*.50,-.38),(w*.72,.10,.30),RUBBER,col,.035)
    if wid in ("pistol","smg","carbine","burst"):
        cube(wid+" | magazine",(0,-h*.92,-.02),(w*.48,.32,.25),BLACK,col,.025)
        for n in range(4):
            cube(wid+" | mag groove",(0,-h*1.08,-.11+n*.055),(w*.50,.012,.018),SILVER,col,.004)
    if wid=="shotgun":
        cyl("Shotgun | tubular magazine",(0,-h*.48,l*.20),.075,.65,STEEL,col,axis="Z")
        for z in [-.06,.12,.30]: torus("Shotgun | tube collar",(0,-h*.48,z),.077,.012,GOLD,col)
    if wid=="lmg":
        cyl("LMG | drum magazine",(0,-h*.88,-.12),.22,.20,BLACK,col,axis="Y")
        torus("LMG | drum rim",(0,-h*.88,-.12),.19,.014,accent,col,rot=(math.pi/2,0,0))
        for n in range(8):
            a=n*math.tau/8
            sphere("LMG | drum bolt",(.19*math.cos(a),-h*.88-.11,-.12+.19*math.sin(a)),(.025,.018,.025),SILVER,col)
    if wid=="revolver":
        cyl("Revolver | cylinder",(0,-.015,-.08),.16,.24,SILVER,col,axis="Y")
        for n in range(6):
            a=n*math.tau/6
            sphere("Revolver | chamber",(.105*math.cos(a),-.15,-.08+.105*math.sin(a)),(.025,.012,.025),BLACK,col)
        cube("Revolver | hammer",(0,.19,-.27),(.10,.12,.13),GOLD,col,.02)
    if wid=="arc":
        for side in [-1,1]:
            tube("Arc | energy coil",[(side*.17,-.02,-.30),(side*.23,-.02,0),(side*.17,-.02,.32)],.025,accent,col)
        sphere("Arc | plasma chamber",(0,-.22,.08),(.15,.10,.19),CYAN,col)
        for z in [-.25,0,.25]: torus("Arc | coil ring",(0,-.20,z),.16,.012,CYAN,col)
    if wid=="crossbow":
        cube("Crossbow | central rail",(0,.05,.0),(.12,.13,1.15),BLACK,col,.02)
        for side in [-1,1]:
            tube("Crossbow | prod arm",[(0,.08,.28),(side*.35,.08,.20),(side*.52,.08,-.02),(side*.40,.08,-.22)],.045,STEEL,col)
            tube("Crossbow | bowstring",[(side*.40,.08,-.22),(0,.08,.90),(side*.40,.08,-.22)],.009,accent,col)
        cube("Crossbow | stock",(0,-.04,-.60),(.20,.22,.40),RUBBER,col,.025)
    # Signature color accents, side vents and screws
    for side in [-1,1]:
        for n in range(3):
            z=-l*.25+n*l*.24
            cube(wid+" | illuminated side strip",(side*w*.53,-.02,z),(.018,.035,.12),accent,col,.006)
            sphere(wid+" | fastener",(side*w*.54,h*.15,z+.07),(.018,.018,.018),GOLD,col)
    empty("GripPoint",(0,-h*.72,-l*.10),root,col)
    empty("MuzzlePoint",(0,.015,l*.5+barrel_len+.06),root,col)
    empty("SightPoint",(0,h*.95,0),root,col)
    empty("ShellEjectPoint",(w*.52,h*.15,.02),root,col)
    return col,root

def blade(wid,style):
    col,root,accent=start_weapon(wid)
    # blade extends forward along +Z, handle extends toward -Z
    length={"knife":1.0,"katana":2.15,"longsword":1.85,"dualblades":1.35,"scythe":1.75}[wid]
    handle_len=.48 if wid=="knife" else .72
    width={"knife":.15,"katana":.22,"longsword":.20,"dualblades":.17,"scythe":.27}[wid]
    # Curved blade surface with tapered point
    verts=[];faces=[];steps=28
    for side in [-1,1]:
        for i in range(steps+1):
            t=i/steps; z=.12+t*length
            curve=0.10*math.sin(t*math.pi) if wid in ("katana","scythe") else 0.025*math.sin(t*math.pi)
            half=width*(1-.82*t)
            for j in range(3):
                u=j/2
                x=curve+side*half*u
                y=side*.035 + .025*math.sin(u*math.pi)
                verts.append((x,y,z))
    count=(steps+1)*3
    for si in range(2):
        off=si*count
        for i in range(steps):
            for j in range(2):
                a=off+i*3+j;faces.append((a,a+3,a+4,a+1))
    for i in range(steps):
        for j in [0,2]:
            a=i*3+j;b=(i+1)*3+j;c=count+(i+1)*3+j;d=count+i*3+j
            faces.append((a,d,c,b))
    mesh=bpy.data.meshes.new(wid+" | forged blade mesh");mesh.from_pydata(verts,[],faces);mesh.materials.append(STEEL);mesh.materials.append(SILVER)
    obj=bpy.data.objects.new(wid+" | forged blade",mesh);col.objects.link(obj)
    bevelmod=obj.modifiers.new("Forged blade edge bevel","BEVEL");bevelmod.width=.012;bevelmod.segments=2
    obj.modifiers.new("Blade weighted normals","WEIGHTED_NORMAL")
    # central dark fuller and glowing branching fractures
    pts=[]
    for i in range(24):
        t=i/23;pts.append((.0+.10*math.sin(t*math.pi),-.062,.18+t*length*.92))
    tube(wid+" | blade fuller",pts,.012,BLACK,col)
    for n in range(13 if wid!="knife" else 5):
        t=random.uniform(.08,.88);z=.15+t*length
        x=random.uniform(-width*.65,width*.65)
        points=[(x,-.073,z)]
        for k in range(1,5):
            points.append((x+random.uniform(-.06,.06),-.074,z+k*random.uniform(.025,.065)))
        tube(wid+" | glowing rift crack",points,.009,accent,col)
    # hilt and grip
    cube(wid+" | handle core",(0,0,-handle_len*.48),(.15,.14,handle_len),RUBBER,col,.035)
    for n in range(8):
        z=-.08-n*handle_len/8
        tube(wid+" | grip wrap",[(-.078,-.075,z),(.078,-.075,z-.07)],.009,GOLD if n%2==0 else SILVER,col)
    if wid in ("katana","longsword","dualblades"):
        if wid=="dualblades":
            # second blade offset on opposite side of the grip
            for sign in [-1,1]:
                cube("Dualblades | crossguard",(sign*.19,0,-.02),(.40,.10,.10),GOLD,col,.025)
                cyl("Dualblades | pommel",(sign*.19,0,-handle_len),.09,.10,GOLD,col)
        else:
            torus(wid+" | ornate guard",(0,0,.04),.23,.045,GOLD,col,rot=(math.pi/2,0,0))
            for n in range(8):
                a=n*math.tau/8
                sphere(wid+" | guard jewel",(.22*math.cos(a),-.025,.04+.22*math.sin(a)),(.025,.025,.025),accent,col)
    elif wid=="scythe":
        # sweeping hooked crescent silhouette
        hook=[]
        for i in range(28):
            t=i/27;a=math.radians(-105+210*t)
            hook.append((.18+math.cos(a)*.43,-.025,length*.72+math.sin(a)*.43))
        tube("Scythe | crescent obsidian hook",hook,.075,STEEL,col)
        tube("Scythe | violet cutting edge",[(x,-.105,z) for x,y,z in hook],.018,accent,col)
        cube("Scythe | shaft",(0,0,-.28),(.12,.12,1.0),BLACK,col,.025)
    else:
        cube("Knife | crossguard",(0,0,-.02),(.30,.12,.10),GOLD,col,.025)
    empty("GripPoint",(0,0,-handle_len*.48),root,col)
    empty("BladeTip",(0,0,.12+length),root,col)
    empty("MuzzlePoint",(0,0,.12+length),root,col)
    return col,root

def build(wid):
    if wid in ("knife","katana","longsword","dualblades","scythe"):
        return blade(wid,wid)
    return gun(wid,wid)

WEAPONS=["pistol","rifle","smg","shotgun","sniper","lmg","carbine","burst",
         "revolver","arc","crossbow","knife","katana","longsword","dualblades","scythe"]

# Build and export each weapon separately
for wid in WEAPONS:
    col,root=build(wid)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in col.objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active=root
    path=os.path.join(OUT,wid+".glb")
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True,
        export_apply=True, export_animations=False
    )
    print("Exported:",path)

# Leave a useful full arsenal preview scene
bpy.ops.object.select_all(action="DESELECT")
for obj in bpy.context.scene.objects:
    if obj.type=="MESH": obj.select_set(True)
print("\\nFLAGFALL ARSENAL COMPLETE")
print("16 GLB files exported to:",OUT)
print("Each GLB contains WeaponRoot plus named grip/muzzle/sight anchors.")
