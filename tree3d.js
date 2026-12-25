/* 3D Christmas tree — three.js r128 + RoomEnvironment. One WebGL canvas that can move between containers.
   API: mount(el), spin(d), pause(bool), setAll(on), lightOne() -> lit groups, litCount(), total */
function buildChristmasTree(opts){
  opts = opts || {};
  const T = THREE, reduce = !!opts.reduce;
  const r = new T.WebGLRenderer({antialias:true, alpha:true, powerPreference:"high-performance"});
  r.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
  r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .95;
  const canvas = r.domElement; canvas.style.touchAction = "none";
  const sc = new T.Scene();
  const pm = new T.PMREMGenerator(r); sc.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
  const cam = new T.PerspectiveCamera(30, 1, .1, 100);
  const target = new T.Vector3(0, 2.95, 0);
  const P = o=>new T.MeshPhysicalMaterial(o);
  const rnd = (a,b)=>a+Math.random()*(b-a);
  const tree = new T.Group(); sc.add(tree);
  const add = (g,m,p,parent)=>{ const o=new T.Mesh(g,m); if(p) o.position.set(p[0],p[1],p[2]); (parent||tree).add(o); return o; };
  const ctex = (w,h,draw)=>{ const c=document.createElement("canvas"); c.width=w; c.height=h; draw(c.getContext("2d"),w,h); const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; return t; };

  /* needle texture: dark green with light strokes */
  const needleTex = ctex(256,256,(g,w,h)=>{ g.fillStyle="#1d4a2f"; g.fillRect(0,0,w,h);
    for(let i=0;i<1400;i++){ const x=Math.random()*w,y=Math.random()*h,l=6+Math.random()*12,a=Math.random()*Math.PI;
      const c=[["#2f6b40",.9],["#14381f",.9],["#4c8a52",.7],["#0e2a17",.8]][i%4]; g.strokeStyle=c[0]; g.globalAlpha=c[1]; g.lineWidth=1.3;
      g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); g.stroke(); } g.globalAlpha=1; });
  needleTex.encoding = T.sRGBEncoding; needleTex.repeat.set(3,2);
  const pine = P({color:0x86a88c, map:needleTex, bumpMap:needleTex, bumpScale:.05, roughness:.92, sheen:new T.Color(0x1c3a26), envMapIntensity:.22});
  const pineDark = P({color:0x4a6a50, map:needleTex, roughness:.9, envMapIntensity:.25});

  /* tiers: drooping skirts with ragged edges */
  const tiers = [[0.95,2.35,1.25],[1.75,2.0,1.15],[2.5,1.68,1.05],[3.2,1.36,.95],[3.85,1.05,.85],[4.45,.76,.75],[4.98,.48,.62]];
  const surf = []; // [y, radius] samples for placing things
  tiers.forEach(([y,rad,hgt],ti)=>{
    const g = new T.ConeGeometry(rad, hgt, 64, 6, true);
    const pos = g.attributes.position, v = new T.Vector3();
    for(let i=0;i<pos.count;i++){ v.fromBufferAttribute(pos,i); const ang=Math.atan2(v.z,v.x), k=(hgt/2-v.y)/hgt; // 0 top .. 1 bottom
      const rag = 1 + k*(.10*Math.sin(ang*11+ti) + .06*Math.sin(ang*23+ti*2)) ;
      const droop = k>0.85 ? -(k-.85)*.9 : 0;
      v.x*=rag; v.z*=rag; v.y+=droop + k*k*.05*Math.sin(ang*7); pos.setXYZ(i,v.x,v.y,v.z); }
    g.computeVertexNormals();
    const m = add(g, pine, [0,y,0]); m.rotation.y = ti*.7;
    const inner = add(new T.ConeGeometry(rad*.82, hgt*.9, 32, 1, true), pineDark, [0,y-.05,0]);
    surf.push([y, rad, hgt]);
  });
  /* fluffy branch tips scattered on the tiers */
  { const tipG = new T.ConeGeometry(.11,.42,7,1); tipG.translate(0,.21,0);
    const N = 520, im = new T.InstancedMesh(tipG, pine, N), d = new T.Object3D(); let n=0;
    surf.forEach(([y,rad,hgt])=>{ const cnt=Math.round(30+rad*48); for(let i=0;i<cnt&&n<N;i++){ const a=Math.random()*Math.PI*2, k=Math.pow(Math.random(),.6), rr=rad*k*.98, yy=y+hgt/2-hgt*k-.02;
      d.position.set(Math.cos(a)*rr, yy, Math.sin(a)*rr); d.rotation.set(0,0,0); d.lookAt(Math.cos(a)*rr*3, yy-rr*.9-.3, Math.sin(a)*rr*3); d.rotateX(Math.PI/2);
      const s=rnd(.6,1.0)*(0.55+rad*.22); d.scale.set(s,s*rnd(.9,1.3),s); d.updateMatrix(); im.setMatrixAt(n++, d.matrix); } });
    im.count=n; tree.add(im); }
  const surfaceAt = (yy)=>{ // outer radius of the tree at height yy
    let best=0; for(const [y,rad,hgt] of surf){ const top=y+hgt/2, bot=y-hgt/2; if(yy<=top && yy>=bot-.1){ const k=Math.min(1,(top-yy)/hgt); best=Math.max(best, rad*k); } } return best; };

  /* trunk, skirt, snow */
  add(new T.CylinderGeometry(.22,.3,1.0,16), P({color:0x5a3a24, roughness:.9}), [0,.35,0]);
  { const skirtT = ctex(256,256,(g,w,h)=>{ g.fillStyle="#9e1328"; g.fillRect(0,0,w,h); for(let i=0;i<900;i++){ g.fillStyle=`rgba(255,255,255,${Math.random()*.05})`; g.fillRect(Math.random()*w,Math.random()*h,2,2);} });
    skirtT.encoding=T.sRGBEncoding;
    const sk = new T.CylinderGeometry(1.75,2.05,.08,64,1); const sm = P({color:0xffffff,map:skirtT,roughness:.8,sheen:new T.Color(0xff8080),sheenRoughness:.4});
    add(sk, sm, [0,.04,0]);
    add(new T.TorusGeometry(2.02,.07,10,72), P({color:0xfbf6ee,roughness:.9,sheen:new T.Color(0xffffff)}), [0,.06,0]).rotation.x=Math.PI/2; }

  /* presents */
  const boxes = [[ .95,.0, 1.15, .62,.5,.55, 0xc8102e, 0xe8b85a],[ -1.15,.0, .75, .5,.62,.5, 0x1f6b3f, 0xfbf3e4],[ .05,.0, 1.6, .44,.36,.44, 0xe8b85a, 0xc8102e],[ -.35,.0,-1.35, .55,.45,.55, 0xfbf3e4, 0xc8102e]];
  boxes.forEach(([x,,z,w,h,dp,col,rib],i)=>{ const g=new T.Group(); g.position.set(x,.08+h/2,z); g.rotation.y=i*.6+.3; tree.add(g);
    add(new T.BoxGeometry(w,h,dp), P({color:col,roughness:.4,clearcoat:.4,envMapIntensity:.4}), null, g);
    const rm = P({color:rib,roughness:.3,metalness:rib===0xe8b85a?.6:0,clearcoat:.6});
    add(new T.BoxGeometry(w*1.01,h*1.01,dp*.16), rm, null, g); add(new T.BoxGeometry(w*.16,h*1.01,dp*1.01), rm, null, g);
    const bowG=new T.TorusGeometry(.09,.035,8,16); const b1=add(bowG,rm,[-.08,h/2+.05,0],g); b1.rotation.set(0,Math.PI/2,.6); const b2=add(bowG,rm,[.08,h/2+.05,0],g); b2.rotation.set(0,Math.PI/2,-.6); });

  /* ornaments */
  const ornMats = [P({color:0xc8102e,roughness:.12,metalness:.3,clearcoat:1,envMapIntensity:1.2}), P({color:0xe8b85a,roughness:.18,metalness:1,envMapIntensity:1.3}),
                   P({color:0xf4efe6,roughness:.3,clearcoat:1,sheen:new T.Color(0xffffff),envMapIntensity:.9}), P({color:0x8e0d22,roughness:.5,metalness:.2,envMapIntensity:.8}),
                   P({color:0xd6dde2,roughness:.08,metalness:1,envMapIntensity:1.4})];
  const capM = P({color:0xd4b06a,metalness:1,roughness:.3});
  const sph = new T.SphereGeometry(1,24,16), capG = new T.CylinderGeometry(.25,.25,.3,10);
  let oi=0; for(let ring=0; ring<8; ring++){ const yy = .75 + ring*.56; const cnt = Math.max(3, Math.round(surfaceAt(yy)*3.4));
    for(let j=0;j<cnt;j++){ const a=j/cnt*Math.PI*2 + ring*.9 + rnd(-.15,.15), rr=surfaceAt(yy)*1.0; if(rr<.2) continue; const s=rnd(.13,.19)*(ring>5?.75:1);
      const o=add(sph, ornMats[oi++%ornMats.length], [Math.cos(a)*rr, yy-.05, Math.sin(a)*rr]); o.scale.setScalar(s);
      const c=add(capG, capM, [o.position.x, yy-.05+s*1.02, o.position.z]); c.scale.setScalar(s); } }

  /* garland of warm lights spiralling up, in groups that light one by one */
  const glowTex = (a,b)=>{ const c=document.createElement("canvas"); c.width=c.height=64; const g=c.getContext("2d"); const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,a); gr.addColorStop(.3,b); gr.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle=gr; g.fillRect(0,0,64,64); return new T.CanvasTexture(c); };
  const gWarm = glowTex("rgba(255,250,225,1)","rgba(255,200,110,.55)");
  const NG = 6, groups = []; for(let i=0;i<NG;i++) groups.push({lit:true, bulbs:[]});
  const bulbG = new T.SphereGeometry(.045,10,8);
  const NB = 110; for(let i=0;i<NB;i++){ const k=i/NB, yy=.62 + k*4.55, a=k*Math.PI*2*6.2, rr=surfaceAt(yy)*.99; if(rr<.12) continue;
    const m = new T.MeshBasicMaterial({color:0xfff1c8}); const b=add(bulbG, m, [Math.cos(a)*rr, yy, Math.sin(a)*rr]);
    const sp = new T.Sprite(new T.SpriteMaterial({map:gWarm,blending:T.AdditiveBlending,depthWrite:false,transparent:true,color:[0xffe2a0,0xffc8c8,0xfff4dc,0xffd08a][i%4]})); sp.position.copy(b.position); sp.scale.setScalar(.42); tree.add(sp);
    groups[Math.min(NG-1, Math.floor(k*NG))].bulbs.push({b,sp,ph:Math.random()*10}); }

  /* star on top */
  const shape = new T.Shape(); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2+Math.PI/2, rr=i%2?.13:.32; const x=Math.cos(a)*rr, y=Math.sin(a)*rr; i?shape.lineTo(x,y):shape.moveTo(x,y); } shape.closePath();
  const starG = new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:3}); starG.center();
  const starM = P({color:0xf2c75c, metalness:1, roughness:.22, emissive:new T.Color(0xffb640), emissiveIntensity:.0, envMapIntensity:1.4});
  const star = add(starG, starM, [0,5.42,0]);
  const starGlow = new T.Sprite(new T.SpriteMaterial({map:glowTex("rgba(255,248,215,1)","rgba(255,196,90,.5)"),blending:T.AdditiveBlending,depthWrite:false,transparent:true})); starGlow.position.set(0,5.42,0); starGlow.scale.setScalar(1.9); tree.add(starGlow);
  const starOn = {lit:true};

  /* lights */
  sc.add(new T.HemisphereLight(0xdff0ff,0x2a1a10,.4));
  const key=new T.DirectionalLight(0xfff0de,1.15); key.position.set(4,9,7); sc.add(key);
  const rim=new T.DirectionalLight(0x9fd0ff,.7); rim.position.set(-6,5,-6); sc.add(rim);
  const warm=new T.PointLight(0xffb860,1.2,9,2); warm.position.set(0,3,2.4); sc.add(warm);
  { const c=document.createElement("canvas"); c.width=c.height=256; const g=c.getContext("2d"); const gr=g.createRadialGradient(128,128,10,128,128,128); gr.addColorStop(0,"rgba(0,10,5,.5)"); gr.addColorStop(.55,"rgba(0,10,5,.2)"); gr.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle=gr; g.fillRect(0,0,256,256);
    const blob=new T.Mesh(new T.PlaneGeometry(6.5,6.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})); blob.rotation.x=-Math.PI/2; blob.position.y=.005; sc.add(blob); }

  /* mount / fit / drag / loop */
  let box=null, ro=null, dist=16, active=true;
  function fit(){ if(!box) return; const w=canvas.clientWidth||box.clientWidth||300,h=canvas.clientHeight||box.clientHeight||300; r.setSize(w,h,false); cam.aspect=w/h; const asp=w/h; dist=Math.max(12.3, 10/asp); cam.updateProjectionMatrix(); }
  function mount(el){ box=el; el.appendChild(canvas); if(ro) ro.disconnect(); ro=new ResizeObserver(fit); ro.observe(el); fit(); }
  let drag=false,px=0,vel=0,rotY=0;
  canvas.addEventListener("pointerdown",e=>{drag=true;px=e.clientX;try{canvas.setPointerCapture(e.pointerId)}catch(_){} e.stopPropagation();});
  canvas.addEventListener("pointermove",e=>{ if(!drag) return; const d=e.clientX-px; px=e.clientX; rotY+=d*.01; vel=d*.01; });
  const up=()=>{drag=false}; canvas.addEventListener("pointerup",up); canvas.addEventListener("pointercancel",up);
  let t=0;
  function frame(){ t+=.016; if(!drag){ vel*=.94; rotY+=(reduce?0:.0035)+vel; } tree.rotation.y=rotY;
    cam.position.set(0,2.95+dist*.1,dist); cam.lookAt(target);
    let n=0; groups.forEach(gr=>{ if(gr.lit) n++; gr.bulbs.forEach(o=>{ const tw = reduce?1:(.75+.25*Math.sin(t*3+o.ph)); o.sp.visible=gr.lit; o.sp.material.opacity=tw; o.b.material.color.setHex(gr.lit?0xfff1c8:0x5a5040); }); });
    starM.emissiveIntensity = starOn.lit ? 1.1+(reduce?0:Math.sin(t*2)*.15) : 0; starGlow.visible = starOn.lit; star.rotation.y = -rotY + t*.6;
    warm.intensity = .25 + 1.1*(n/NG);
    if(active && box && !document.hidden) r.render(sc,cam); }
  (function loop(){ frame(); requestAnimationFrame(loop); })();
  const lit = ()=>groups.filter(g=>g.lit).length + (starOn.lit?1:0);
  return {
    mount, spin(d){ vel+=d; }, pause(v){ active=!v; }, renderNow: frame,
    setAll(on){ groups.forEach(g=>g.lit=on); starOn.lit=on; },
    lightOne(){ const g=groups.find(g=>!g.lit); if(g) g.lit=true; else starOn.lit=true; return lit(); },
    litCount: lit, total: NG+1
  };
}
