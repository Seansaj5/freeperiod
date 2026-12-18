import * as THREE from '../../lib/three.module.min.js'

const { sin, cos, atan2, acos, PI } = Math
const TAU = 2 * PI, sides = [-1, 1]
const clamp = t => Math.max(0, Math.min(1,t))
const lerp = (a,b,t) => a + (b-a)*t
const shade = (color,k) => new THREE.Color(color).multiplyScalar(k).getHex()
const brass=0xffbf52, ivory=0xffefca, ink=0x201923, leather=0x572d29, saddle=0x884331
const material = new THREE.MeshLambertMaterial({ vertexColors:true })

// Rigid bone-local vertices let the entire mount and jockey share one draw call.
// Build angular solids from cross sections with individually cut corners.
function sculpt(root) {
  const verts=[], colors=[], joints=[], weights=[], triangles=[], bones=[]
  const v = new THREE.Vector3(), rot = new THREE.Euler(), tint = new THREE.Color()
  function bone(parent,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
    const b = new THREE.Bone()
    b.slot = bones.length
    bones.push(b)
    parent.add(b)
    b.position.set(x,y,z)
    b.rotation.set(rx,ry,rz)
    return b
  }
  function face(b,c,pts) {
    const first = verts.length/3
    tint.setHex(c)
    for (const p of pts) {
      verts.push(...p)
      colors.push(tint.r,tint.g,tint.b)
      joints.push(b.slot,0,0,0)
      weights.push(1,0,0,0)
    }
    for(let i=2;i<pts.length;i++) triangles.push(first,first+i-1,first+i)
  }
  function cut(b,c,x,y,z,sections,rx=0,ry=0,rz=0) {
    rot.set(rx,ry,rz)
    let bottom
    for (const [h,w,d,bevel=0,offsetZ=0,offsetX=0,paint=c] of sections) {
      const a=w/2, f=d/2, k=bevel
      const points = k ? [[-a+k,f],[a-k,f],[a,f-k],[a,k-f],[a-k,-f],[k-a,-f],[-a,k-f],[-a,f-k]]
                       : [[-a,f],[a,f],[a,-f],[-a,-f]]
      const top=points.map(([u,t])=>{
        v.set(u+offsetX,h,t+offsetZ).applyEuler(rot)
        return [v.x+x,v.y+y,v.z+z]
      })
      if(!bottom) face(b,paint,[...top].reverse())
      else for (let i=0;i<top.length;i++) {
        const j=(i+1)%top.length
        face(b,paint,[bottom[i],bottom[j],top[j],top[i]])
      }
      bottom=top
    }
    face(b,c,bottom)
  }
  const box=(b,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,k=0)=>
    cut(b,c,x,y,z,[[-h/2,w,d,k],[h/2,w,d,k]],rx,ry,rz)
  function finish() {
    const g = new THREE.BufferGeometry()
    g.setIndex(triangles)
    g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4))
    g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4))
    g.computeVertexNormals()
    const mesh = new THREE.SkinnedMesh(g,material)
    mesh.bind(new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4())),new THREE.Matrix4())
    mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.6,0),2.85)
    root.add(mesh)
    return mesh
  }
  return {bone,box,cut,finish}
}

export function createRider({coat=0xb85a30,hat=0xffc269,shirt=0x166d80,skin=0xd78b5c,
  hair=0x301d25,detail='high',seed=0,mount=coat===0x342c32?2:coat===0xf3e8d6?1:0}={}) {
  const root = new THREE.Group(), {bone,box,cut,finish} = sculpt(root)
  const hero = detail==='high', pinto = mount===2 || (!hero && seed===6), white=mount===1 || (!hero && seed===5)
  if (!hero) hair = [hair,0x362631,0x8a513d,0x231d29,0x44262a,0x9c4a2e,0x38222e,0xe29142][seed] ?? hair
  const mane=white?0xb3a6aa:pinto?0x211c28:!hero && seed===7?0xffda86:0x44232a, locks=shade(mane,1.65)
  const scarf=hero?0xe63c2e:[0xed4931,0xffbf3f,0xdef7ea,0x27e1c1][seed%4]
  const body = bone(root,0,1.36,0), legs=[], ears=[]
  // Croup, barrel and breast.
  cut(body,coat,0,0,0,[[-.37,.49,1.52,.16],[-.21,.775,1.88,.18],
    [.19,.84,1.98,.21],[.405,.664,1.77,.16],[.45,.41,1.59,.11]])
  cut(body,pinto?ivory:coat,0,.12,.632,[[-.35,.68,.61,.18],[.1,.84,.8,.22],[.33,.64,.6,.156]])
  if (pinto) {
    box(body,ivory,0,.08,-.575,.868,.53,.46,-.16,0,0,.135)
    box(body,coat,0,.22,.68,.65,.35,.38,.24,0,0,.093)
  }
  const neck=bone(body,0,.11,-.63)
  cut(neck,coat,0,0,0,[[-.28,.62,.48,.138,-.1],[.13,.624,.69,.142,-.179],
    [.47,.439,.562,.095,-.322],[.781,.343,.37,.075,-.513]])
  for(let i=0;i<6;i++) {
    box(neck,i%3?mane:locks,0,.235+.105*i,.085-.082*i,.202,.254,.27,.34,0,0,.048)
  }
  const head=bone(neck,0,.686,-.574,-.79)
  // Horse's nose points down local -Z.
  cut(head,coat,0,0,0,[[-.61,.313,.324,.068,-.013],[-.305,.354,.357,.074,.003],
    [-.107,.431,.458,.082],[.126,.421,.413,.088],[.212,.317,.294,.073]],PI/2)
  const nose=white?0x826366:0x532c2e
  box(head,nose,0,-.029,-.589,.36,.292,.215,0,0,0,.055)
  box(head,leather,0,-.137,-.651,.337,.023,.101,0,0,0,.018)
  // White blaze, forelock and browband
  box(head,ivory,0,.191,-.229,pinto?.188:.113,.032,.251,-.217)
  box(head,ivory,0,.171,-.409,pinto?.143:.079,.032,.202,-.063)
  box(head,ivory,0,.225,-.115,.142,.026,.131,-.105,.785)
  box(head,leather,0,.216,-.038,.44,.051,.063,.17,0,0,.022)
  box(head,mane,-.067,.205,.096,.232,.132,.265,-.36,.131,-.07,.043)
  box(head,locks,.051,.232,.079,.141,.073,.195,-.265,-.152,0,.025)
  for (const s of sides) {
    const ear=bone(head,.14*s,.144,.12,.575,0,-s*.21)
    ears.push(ear)
    cut(ear,coat,0,0,0,[[0,.119,.093],[.134,.106,.092],[.209,.052,.048,0,.025]])
    box(ear,nose,0,.103,-.046,.061,.117,.013)
    box(head,ink,.085*s,.022,-.696,.064,.064,.021,0,0,.29*s)
    box(head,ink,.217*s,.059,-.104,.032,.09,.084,.13)
    box(head,0xfff6da,.235*s,.082,-.12,.012,.028,.029)
    box(head,leather,.214*s,.005,.041,.038,.398,.061,.047)
    box(head,leather,.218*s,-.045,-.197,.032,.049,.491,-.134,.045*s)
    box(head,brass,.232*s,-.017,.043,.017,.065,.065,.785)
    box(head,brass,.209*s,-.086,-.432,.035,.091,.083,.785)
  }
  box(head,leather,0,.013,-.445,.385,.389,.065,.152,0,0,.024)
  // Saddle blanket and woven border
  box(body,shirt,0,.142,0,.896,.59,.899,0,0,0,.097)
  box(body,scarf,0,-.094,0,.91,.066,.913,0,0,0,.092)
  box(body,ivory,0,-.035,0,.91,.028,.913,0,0,0,.092)
  box(body,leather,0,.071,-.21,.915,.85,.108)
  box(body,saddle,0,.432,0,.76,.122,.755,0,0,0,.104)
  box(body,leather,0,.487,.318,.646,.173,.166,.225,0,0,.066)
  box(body,leather,0,.51,-.34,.546,.19,.13,-.22,0,0,.052)
  if(hero) {
    box(body,saddle,0,.585,-.363,.109,.125,.108,-.12)
    box(body,brass,0,.655,-.367,.169,.045,.15,0,0,0,.047)
  }
  for (const s of sides) {
    box(body,leather,.435*s,.232,.294,.159,.314,.332,.09,0,.13*s,.042)
    box(body,saddle,.464*s,.286,.303,.142,.17,.351,.09,0,.13*s,.039)
    box(body,brass,.539*s,.255,.31,.023,.061,.061,.785)
    if(hero) box(body,saddle,.439*s,.287,.464,.088,.094,.073)
    for (const front of [true,false]) {
      const thigh=bone(body,s*.244,0,front?-.641:.652)
      const shin=bone(thigh,0,-.632,0), foot=bone(shin,0,-.646,0)
      legs.push({thigh,shin,foot,s,front})
      const top=(!front && pinto)?ivory:coat
      cut(thigh,top,0,0,0,[[-.71,.171,.174,.045],[-.476,.193,.24,.042,front?.04:-.044],
        [-.178,.321,.447,.093,front?-.026:-.052],[.119,.336,.529,.101],[.317,.259,.327,.066]])
      const sock=white || pinto || (s>0)===front
      cut(shin,coat,0,0,0,[[-.646,.143,.14,.032,0,0,sock?ivory:mane],
        [-.398,.121,.135,.03,0,0,sock?ivory:mane],[-.227,.133,.137,.03,0,0,shade(coat,.64)],
        [-.05,.174,.191,.034],[.056,.152,.153,.026]])
      cut(foot,ink,0,0,0,[[-.147,.219,.259,.045,-.031],[-.066,.19,.195,.035,-.018],[.015,.17,.155,.038]])
    }
  }
  const tail=bone(body,0,.283,.945), tip=bone(tail,0,-.51,.157)
  cut(tail,mane,0,0,0,[[-.595,.254,.256,.042,.172],[-.226,.292,.248,.056,.132],[.044,.202,.147,.041]])
  cut(tip,mane,0,0,0,[[-.62,.134,.146,.032,.107],[-.394,.242,.187,.036,.039],[.008,.256,.232,.05]])
  box(tip,locks,.101,-.263,.077,.087,.618,.11,-.11,.19,-.06)
  box(tip,mane,-.102,-.342,.008,.101,.515,.127,-.41)

  const {human,rider,chest,face,ribbon,tassel,arms} =
    buildPerson({bone,box,cut},body,{hat,shirt,skin,hair,hero,seed,scarf})
  const {star,pop}=handGear({bone,box},arms,true)
  const mesh=finish()

  const delta=new THREE.Vector3(), hand=new THREE.Vector3()
  const forward=new THREE.Vector3(0,0,1), inv=new THREE.Matrix4()
  let cheer=0, effort=0, translucent
  function update(dt,{speed=0,phase=0,jump=0,lean=0,sprint=false,time=0,result=0,empty=false,opacity=1,slot=1,move='',motion=0}={}) {
    const run=clamp(speed/6), idle=sin(time*2.1+seed), air=clamp(jump*1.48)
    cheer=lerp(cheer,result,clamp(dt*4))
    effort=lerp(effort,Number(sprint),clamp(dt*5))
    const stride=run*(1-air), bob=cos(phase-.1), pitch=sin(phase+.37)
    body.position.y=1.36+.008*idle*(1-run)+stride*(.002+.104*cos(phase+.82))
    body.rotation.set(.093*pitch*stride+.131*air,0,-.141*lean)
    for(let i=0;i<legs.length;i++) {
      const {thigh,shin,foot,s,front}=legs[i]
      const t=(phase/TAU+(front ? .64 : 1)-(s>0 ? .137 : 0)+1)%1
      const keys=front?frontStride:hindStride
      let k=1
      while(keys[k][0]<t) k++
      const a=keys[k-1], b=keys[k], u=(t-a[0])/(b[0]-a[0])
      const fwd=lerp((front?.077:-.083)*s,lerp(a[1],b[1],u),run)*(1-air)+(front?.09:-.324)*air
      const lift=lerp(a[2],b[2],u)*stride+(front?.535:.393)*air
      const origin=body.position.y-thigh.position.z*body.rotation.x+thigh.position.x*body.rotation.z
      const y=origin-.145-lift
      const bend=acos(clamp(Math.sqrt(fwd*fwd+y*y)/1.278))*(front?1:-1)
      thigh.rotation.x=atan2(fwd,y)+bend-body.rotation.x
      shin.rotation.x=-2*bend
      foot.rotation.x=lerp(a[3],b[3],u)*stride-.74*air-(thigh.rotation.x+shin.rotation.x+body.rotation.x)
    }
    tail.rotation.set(-.21-.72*run+.19*sin(phase-.61)*stride,0,.201*sin(4*time)+.41*lean)
    tip.rotation.set(.235*sin(phase-1.8)*stride+.28*sin(3*time),.083, .192*sin(5*time-.73))
    neck.rotation.set(idle*.046*(1-run)-run*.16+.087*stride*sin(phase+.553),-.135*lean+.056*cos(time)*(1-run),0)
    head.rotation.x=-.791+.117*run+.036*idle+.079*stride*cos(phase+.123)
    for(let i=0;i<2;i++) ears[i].rotation.x=.581+.101*run+.13*sin(time*3+i)+.39*Math.pow(Math.max(0,cos(time*4+2*i)),14)
    // Only the riderless horse may fade. Other racers share the opaque material.
    if(empty && opacity<1) {
      if(!translucent) {
        translucent=material.clone()
        translucent.transparent=true
        translucent.depthWrite=false
      }
      translucent.opacity=opacity
      mesh.material=translucent
    } else mesh.material=material
    mesh.visible=opacity>.01
    human.scale.setScalar(empty ? 0 : 1)
    rider.position.y=.54+.054*run-.065*stride*bob+.036*effort
    chest.rotation.set(-.095-.364*run-.14*effort-.235*air+.099*stride*sin(phase-.5)+.019*idle+cheer*.24,
        -.103*lean+.09*cos(time*1.161)*(1-run),-.153*lean+.014*idle)
    face.rotation.set(-.6*chest.rotation.x-.152*run+.03*stride*bob+cheer*.071,
        -.244*lean+.215*sin(time*1.616)*(1-run),-.044*idle)
    ribbon.rotation.set(1.014-.475*run+.124*sin(time*6.5),-.797+.114*sin(phase)*stride,-.226)
    tassel.rotation.set(-.22+.196*sin(time*7.2)*run,-.139+.296*sin(time*6.6),.133*sin(time*7))
    const armed=!empty && !result && slot>1
    star.scale.setScalar(armed && slot===2 ? 1.23 : 0)
    pop.scale.setScalar(armed && slot===3 ? 1.23 : 0)
    for(const {upper,lower,s} of arms) {
      if(armed && s>0){
        const toss=move==='toss' ? sin(motion*PI*2) : 0
        const fire=move==='shot' ? sin(motion*PI) : 0
        upper.rotation.set(1.34-chest.rotation.x+.42*fire+1.18*toss,-.5,.36)
        lower.rotation.set(.97-.79*fire-.43*toss,0,-.18)
        continue
      }
      const wave=s>0?Math.max(0,cheer):0
      upper.rotation.set(.565+.451*run+.177*air+.056*stride*bob+wave*2.46,0,s*(.195-.086*run+.373*wave))
      lower.rotation.set(1.013+.078*run+.082*stride*pitch-.542*wave,0,-s*.38)
    }
    // Align the reins to the hands and bits, even as the neck dips.
    body.updateWorldMatrix(true,false)
    inv.copy(body.matrixWorld).invert()
    for (const {s,rein,lower} of arms) {
      delta.set(.211*s,-.086,-.432)
      head.localToWorld(delta).applyMatrix4(inv)
      hand.set(0,-.319,0)
      const grip = s>0 && (cheer>.1 || armed) ? arms[0].lower : lower
      if(empty) hand.set(s*.182,.53,-.323)
      else grip.localToWorld(hand).applyMatrix4(inv)
      rein.position.copy(delta)
      hand.sub(delta)
      rein.scale.z=hand.length()
      rein.quaternion.setFromUnitVectors(forward,hand.normalize())
    }
  }
  update(0,{})
  return {root,update,dispose(){translucent?.dispose();mesh.geometry.dispose();mesh.skeleton.dispose()}}
}

// A four-beat gallop. Each key is a fraction of a stride, forward reach,
// clearance, and hoof pitch. Opposite legs land a little over an eighth apart.
const frontStride = [
  [0,.52,0,0],[.12,0,0,0],[.235,-.52,.046,-.333],[.381,-.635,.526,-1.231],
  [.56,-.075,.729,-1.409],[.73,.73,.54,-.55],[.875,.971,.327,.34],[1,.52,0,0]
]
const hindStride = [
  [0,.651,0,0],[.147,0,0,0],[.294,-.724,.099,-.533],[.437,-.958,.418,-.691],
  [.56,-.38,.5,-.621],[.75,.35,.35,-.734],[.9,.72,.18,-.501],[1,.651,0,0]
]

// Both rigs use the same clothing, face and tack colors. The mounted version
// includes the saddle straps, the walking version uses articulated knees.
function buildPerson({bone,box,cut},body,{hat,shirt,skin,hair,hero,seed,scarf,onFoot=false}){
  const human=bone(body), arms=[], legs=[]
  const jeans=0x333450, glove=0x462633, boot=0x49232b
  const rider=bone(human,0,.546,.018)
  box(rider,jeans,0,.016,0,.586,.228,.351,0,0,0,.035)
  for (const s of sides) {
    const leg=bone(human,s*.35,.582,-.075,0,0,.492*s)
    if (onFoot) box(leg,jeans,0,-.172,0,.242,.49,.274,0,0,0,.031)
    else box(leg,jeans,0,-.167,-.079,.228,.558,.274,.593,0,0,.037)
    const shin=bone(human,s*.526,.237,-.223,-.123)
    if(onFoot) {
      rider.add(leg)
      leg.add(shin)
      leg.position.set(.143*s,0,0)
      shin.position.set(0,-.385,0)
      legs.push({leg,shin,s})
    }
    box(shin,jeans,0,-.098,0,.218,.264,.245)
    box(shin,boot,0,-.286,0,.221,.283,.24,0,0,0,.022)
    box(shin,saddle,0,-.179,0,.24,.061,.256)
    box(shin,boot,0,-.448,-.058,.235,.156,.377,.12,0,0,.035)
    box(shin,ink,0,-.522,-.048,.245,.042,.358,.075,0,0,.027)
    box(shin,brass,0,-.508,-.091,.302,.038,.069)
    box(shin,brass,.141*s,-.428,-.091,.026,.185,.045)
    if(hero) {
      box(shin,saddle,.11*s,-.25,0,.019,.063,.063,.785)
      box(shin,brass,.11*s,-.416,.119,.046,.082,.082,.785)
    }
  }
  const chest=bone(rider,0,.057,0)
  cut(chest,shirt,0,0,0,[[0,.49,.307,.027],[.444,.556,.339,.039],[.522,.436,.28,.036]])
  box(chest,leather,0,.046,0,.539,.099,.341,0,0,0,.032)
  box(chest,brass,0,.043,-.179,.137,.097,.027,0,0,0,.011)
  const piping=shade(shirt,1.66)
  box(chest,piping,0,.425,0,.568,.121,.348,0,0,0,.039)
  for(const s of sides) {
    box(chest,leather,.225*s,.283,-.148,.067,.429,.068,.045,0,-s*.044)
    box(chest,brass,.226*s,.303,-.187,.068,.038,.016)
    box(chest,ivory,.13*s,.371,.175,.262,.034,.02,0,0,.196*s)
    const upper=bone(chest,.36*s,.405,-.018)
    box(upper,shirt,0,-.102,0,.209,.36,.25,0,0,0,.021)
    box(upper,piping,0,-.27,0,.221,.066,.266)
    if(hero) box(upper,ivory,0,-.206,0,.218,.021,.262)
    const lower=bone(upper,0,-.284,0)
    box(lower,skin,0,-.135,0,.183,.287,.187,0,0,0,.021)
    box(lower,glove,0,-.296,0,.194,.214,.209,0,0,0,.025)
    box(lower,saddle,0,-.214,0,.209,.055,.214)
    box(lower,glove,-s*.071,-.306,-.091,.094,.104,.095,0,0,-s*.182)
    const rein=onFoot ? null : bone(body)
    if(rein) box(rein,leather,0,0,.5,.024,.032,1)
    arms.push({upper,lower,rein,s})
  }
  // Jacket emblem is a four-point sun on a dark diamond.
  box(chest,leather,0,.223,.168,.201,.201,.024,0,0,PI/4)
  box(chest,brass,0,.223,.183,.136,.136,.018,0,0,PI/4)
  box(chest,brass,0,.223,.185,.049,.283,.017)
  box(chest,brass,0,.223,.185,.275,.042,.018)
  box(chest,ivory,0,.223,.196,.058,.058,.015,0,0,PI/4)
  const face=bone(chest,0,.561,-.032)
  box(face,skin,0,.196,0,.47,.454,.441,0,0,0,.04)
  box(face,hair,0,.271,.084,.504,.35,.33,0,0,0,.059)
  box(face,hair,0,.404,-.113,.503,.161,.249,0,0,0,.043)
  for (const s of sides) {
    box(face,hair,.214*s,.269,-.128,.062,.199,.131,-.223)
    box(face,skin,.24*s,.16,-.02,.055,.107,.089)
    box(face,ink,.105*s,.198,-.225,.041,.074,.016)
    box(face,hair,.106*s,.267,-.227,.103,.031,.018,0,0,.214*s)
    if(hero) {
      box(face,ivory,.099*s,.217,-.236,.015,.016,.011)
      box(face,shade(skin,.73),.137*s,.131,-.223,.05,.017,.01)
      box(face,brass,.251*s,.119,-.057,.032,.041,.024)
    }
    box(face,hair,.157*s,.117,.191,.124,.135,.127,0,0,.19*s)
  }
  box(face,ink,-.008,.096,-.224,.099,.021,.016,0,0,.037)
  box(face,ink,.046,.108,-.225,.04,.02,.016,0,0,.576)
  if(!hero && (seed===2 || seed===6)) {
    box(face,hair,0,.117,-.237,.224,.052,.033)
    for(const s of sides) box(face,hair,.105*s,.093,-.239,.052,.091,.037,0,0,s*.332)
  }
  if(!hero && (seed===1 || seed===5 || seed===7)) {
    box(face,hair,0,.104,.244,.151,.161,.144,-.423,0,0,.04)
    box(face,scarf,0,.071,.281,.174,.066,.128,-.423)
    box(face,hair,0,-.029,.354,.182,.257,.147,-.792,0,0,.04)
  }
  if(onFoot && !hero) {
    // A kerchief and striped sleeves identify the checkpoint crew from either side.
    box(face,scarf,0,.061,-.109,.478,.17,.261,-.115,0,0,.045)
    box(face,ivory,0,.066,-.248,.065,.065,.018,-.115,0,PI/4)
    for(const {upper} of arms) box(upper,scarf,0,-.135,0,.222,.06,.264)
  }
  // Turned-up brim, leather band and gilt concho
  const stetson=bone(face,0,.39,0,.055,0,hero?-.032:(seed%3-1)*.091)
  const brim=shade(hat,.72)
  cut(stetson,hat,0,0,0,[[-.032,.823,.842,.173],[-.012,.848,.862,.173,0,0,brim],[.025,.845,.86,.193]])
  for(const s of sides) {
    box(stetson,hat,.422*s,.038,.004,.166,.061,.498,0,0,.51*s,.047)
  }
  cut(stetson,hat,0,0,0,[[0,.613,.609,.116],[.201,.547,.493,.117],[.239,.46,.439,.093]])
  box(stetson,leather,0,.069,0,.614,.09,.609,0,0,0,.119)
  box(stetson,brass,0,.069,-.308,.109,.109,.028,0,0,.785)
  box(stetson,shirt,0,.069,-.327,.058,.058,.014,0,0,.785)
  for(const s of sides) box(stetson,brass,.143*s,.069,-.307,.035,.035,.023,0,0,.785)
  if(hero) {
    box(stetson,brass,0,.069,.308,.081,.081,.027,0,0,.785)
    box(stetson,shade(hat,.79),0,.24,0,.155,.01,.354,0,0,0,.058)
  }
  box(chest,scarf,0,.517,0,.536,.108,.427,-.072,0,0,.085)
  box(chest,scarf,0,.45,-.167,.206,.206,.061,0,0,.785)
  box(chest,scarf,-.147,.541,.202,.139,.135,.155,0,0,.43,.027)
  const ribbon=bone(chest,-.145,.527,.22)
  const tassel=bone(ribbon,0,0,.384)
  box(ribbon,scarf,0,0,.191,.142,.052,.404)
  box(tassel,scarf,0,0,.231,.171,.043,.488)
  box(tassel,ivory,0,0,.383,.174,.047,.038)
  box(ribbon,shade(scarf,.72),-.111,-.04,.256,.103,.041,.562,.135,-.385,.17)
  return {human,rider,chest,face,ribbon,tassel,arms,legs}
}

function handGear({bone,box},arms,enabled){
  // Oversized, candy-colored arcade pickups with the rider's sunburst crest.
  const star=bone(arms[1].lower,0,-.36,-.145)
  const pop=bone(arms[1].lower,0,-.356,-.135)
  if(enabled) {
    box(star,0x294362,0,-.068,0,.17,.433,.173,0,0,0,.036)
    box(star,0xffb437,0,-.283,0,.195,.088,.19,0,0,0,.032)
    box(star,0xff6132,0,-.32,0,.119,.038,.123)
    for(const s of sides){
      box(star,brass,.088*s,-.013,0,.044,.179,.178,PI/4)
      box(star,ivory,.115*s,-.013,0,.016,.093,.093)
    }
    box(pop,0xfd3b20,0,0,0,.192,.42,.192,0,0,0,.05)
    box(pop,ivory,0,-.015,0,.201,.126,.201,0,0,0,.05)
    box(pop,brass,0,-.227,0,.152,.044,.152,0,0,0,.024)
    box(pop,brass,0,-.301,0,.106,.106,.106,.65,.55,.35)
  }
  return {star,pop}
}

export function createFighter({hat=0xffc269,shirt=0x166d80,skin=0xd78b5c,hair=0x301d25,seed=0,scarf=0xe63c2e}={}){
  const root=new THREE.Group(), kit=sculpt(root), {bone,box}=kit
  const {rider,chest,face,ribbon,tassel,arms,legs}=buildPerson(kit,root,{hat,shirt,skin,hair,hero:!seed,seed,scarf,onFoot:true})
  const {star,pop}=handGear(kit,arms,!seed)
  const mesh=kit.finish()
  let phase=0
  function update(dt,{speed=0,time=0,slot=1,move='',motion=0,guard=false,charge=0,hurt=0,down=0,seat=0}={}){
    const gait=clamp(speed/5), sway=sin(time*3+seed)
    phase=(phase+dt*(3.5+speed*1.7))%TAU
    const swing=sin(phase)*gait
    const hit=sin(clamp(motion*1.5)*PI)*Number(move==='jab'||move==='hook'||move==='kick')
    const kick=move==='kick' ? hit : 0
    const dodge=move==='dodge' ? sin(PI*motion) : 0
    const brace=Number(guard)
    const impact=sin(clamp(hurt)*PI)
    const fall=clamp(down)
    const bop=sin(PI*motion)
    const ready=!seed && slot>1 && !brace && !fall && !dodge
    star.scale.setScalar(ready&&slot===2 ? 1 : 0)
    pop.scale.setScalar(ready&&slot===3 ? 1 : 0)
    rider.position.set(0,.899+.018*sway+gait*(.059*cos(phase*2)-.025)-.128*brace-.24*dodge-.612*fall+.109*kick,0)
    rider.rotation.set(fall*1.37,-.216*(1-gait)+hit*(move==='hook'?-.95:.68),dodge*.43+fall*.14)
    chest.rotation.set(-.105-.237*gait-.343*brace-.412*dodge+.643*impact+.34*charge-.216*hit,
      -.223*swing+.571*charge,sway*.034-.214*kick)
    face.rotation.set(.081+.146*gait+.12*brace-.27*impact+.17*fall,-rider.rotation.y*.54-.13*charge,-.063*sway)
    ribbon.rotation.set(1.063-.428*gait+.122*sin(time*5),-.544,-.321)
    tassel.rotation.set(.182*sin(time*6),-.239+.267*cos(time*5),.131)
    for (const {s,leg,shin} of legs) {
      const forward=s*swing
      const bend=.12+Math.max(0,-forward)*.82+.432*brace+.75*dodge+.48*seat
      leg.rotation.set(.662*forward+.142*s+bend*.5+(s>0?kick*1.42:0),0,s*(.173+.34*seat+.19*brace))
      shin.rotation.set(-bend,0,0)
    }
    for (const {s,upper,lower} of arms) {
      const lead=s===(move==='hook'?-1:1) && !kick
      const reach=lead?hit:0
      const lift=s>0?charge:0
      const held=s>0 && ready
      let pitch=.27-swing*s*.63+.225*(1-gait)+.396*brace-.73*lift+.39*impact
      let elbow=.881-.314*gait+.544*brace+.224*lift
      if(held) {
        pitch=1.138+.079*sway+Number(move==='shot')*.457*bop+Number(move==='toss')*.896*sin(PI*motion*2)
        elbow=1.28-.933*bop
      }
      upper.rotation.set(lerp(pitch,1.845,reach),held?-.48:-s*.146,s*(.192+.294*brace+.373*lift+.783*seat))
      lower.rotation.set(lerp(elbow,.063,reach),0,-s*(.19+.493*brace+.316*reach))
    }
  }
  update(0)
  return {root,update,dispose(){mesh.geometry.dispose();mesh.skeleton.dispose()}}
}
