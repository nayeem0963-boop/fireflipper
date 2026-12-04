import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const MAT = {
  road: new T.MeshStandardMaterial({ color: '#26293a', roughness: .72 }),
  curb: new T.MeshStandardMaterial({ color: '#50526a', roughness: .93 }),
  ink: new T.MeshStandardMaterial({ color: '#151522', roughness: .88 }),
  trim: new T.MeshStandardMaterial({ color: '#322834', metalness: .36, roughness: .65 }),
  shutter: new T.MeshStandardMaterial({ color: '#333544', metalness: .5, roughness: .72 }),
  paint: new T.MeshStandardMaterial({ color: '#7f6652', roughness: .94 }),
};
const cyan = new T.MeshBasicMaterial({ color: '#53d7ff', toneMapped: false });
const rose = new T.MeshBasicMaterial({ color: '#fa4c8a', toneMapped: false });
const amber = new T.MeshBasicMaterial({ color: '#ffc06e', toneMapped: false });

function box(parent, [x,y,z], dimensions, material) {
  const mesh = new T.Mesh(new T.BoxGeometry(...dimensions), material);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}

function sign(text, color, width) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  c.fillStyle = '#11101d';
  c.fillRect(0,0,512,128);
  c.strokeStyle = color;
  c.lineWidth = 5;
  c.strokeRect(7,7,498,114);
  c.fillStyle = color;
  c.font = 'bold 52px monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text,256,66,460);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(width,width/4),new T.MeshBasicMaterial({ map, toneMapped:false }));
}

export function makeStreet(scene, shadowSize) {
  scene.background = new T.Color('#51425d');
  scene.fog = new T.FogExp2('#40344b', .059);
  scene.add(new T.HemisphereLight('#b9d3f4','#70536a',2.05));
  const key = new T.DirectionalLight('#ffd2a4', 3.15);
  key.position.set(-3,5,4);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(key.shadow.camera,{ left:-8.3,right:8.3,top:6.8,bottom:-6.8,near:.1,far:20 });
  key.shadow.normalBias = .023;
  key.shadow.bias = -.00025;
  key.shadow.radius = 3;
  scene.add(key);
  const rim = new T.DirectionalLight('#65aaff', 2.8);
  rim.position.set(2,3,-4);
  scene.add(rim);
  for (const [x,z,color] of [[-2,-2.8,'#ff3685'],[2.5,-2.6,'#40b7ff']]) {
    const lamp = new T.PointLight(color,23,9,2);
    lamp.position.set(x,2.4,z);
    scene.add(lamp);
  }

  box(scene,[0,-.1,0],[64,.2,46],MAT.road).receiveShadow=true;
  box(scene,[0,.075,-3.61],[60,.15,2.05],MAT.curb).receiveShadow=true;
  box(scene,[0,.073,-2.57],[60,.146,.13],MAT.trim);
  for (let i=-12;i<=12;i++) {
    box(scene,[i*1.15,.002,2.72],[.52,.004,.049],MAT.paint);
    box(scene,[i*.8,.006,-2.54],[.018,.004,.12],MAT.ink);
  }
  for (const x of [-3.7,3.7]) {
    for (let i=0;i<5;i++) box(scene,[x,.004,1.58-i*.32],[1.35,.006,.12],MAT.paint);
    box(scene,[x,1.55,-2.5],[.085,3.1,.085],MAT.ink);
    box(scene,[x,3.08,-2.18],[.085,.085,.68],MAT.ink);
    box(scene,[x,3.00,-1.87],[.22,.055,.23],amber);
  }

  const fronts = ['#342739','#3c2b44','#29303e','#392b39','#283343'];
  for (let i=-4;i<=4;i++) {
    const x=i*3.55;
    if (i===1 || i===-4) continue;
    const h=4.25+(Math.abs(i*7)%4)*.7;
    const wall=new T.MeshStandardMaterial({ color:fronts[(i+10)%fronts.length],roughness:.94 });
    box(scene,[x,.16+h/2,-5.18],[3.46,h,2.7],wall).receiveShadow=true;
    box(scene,[x,2.72,-3.83],[3.55,.16,.29],MAT.trim);
    box(scene,[x,1.42,-3.79],[2.9,2.45,.13],MAT.ink);
    box(scene,[x,1.43,-3.705],[2.59,2.18,.065],MAT.shutter);
    for(let s=0;s<12;s++) box(scene,[x,.46+s*.176,-3.66],[2.60,.019,.032],MAT.trim);
    for(const side of [-1,1]) {
      box(scene,[x+side*1.4,2,-3.65],[.13,3.6,.18],MAT.trim);
      box(scene,[x+side*.77,3.45,-3.79],[.74,.63,.064],MAT.ink);
      box(scene,[x+side*.77,3.44,-3.747],[.10,.35,.015],(i+side)%2 ? amber : cyan);
    }
    if (Math.abs(i)<=2) {
      const neon=i%2 ? rose : cyan;
      box(scene,[x,2.74,-3.63],[2.93,.036,.04],neon);
      box(scene,[x-1.37,1.51,-3.59],[.045,1.74,.045],neon);
      const label=sign(i===0?'LANTERN MARKET':i===-1?'NIGHT ARCADE':i<0?'OPEN LATE':'AFTER HOURS',i%2?'#ff6eaa':'#76ddff',2.57);
      label.position.set(x,2.42,-3.60);
      scene.add(label);
    }
  }
  for(let i=0;i<17;i++) {
    const x=(i-8)*2.35;
    const h=4.4+(i*13%9)*.78;
    const z=-9-(i%3)*4.5;
    box(scene,[x,h/2,z],[1.8,h,2.6],MAT.ink);
    for(let r=1;r<h-.45;r+=1.16) {
      if ((i+Math.floor(r))%3) box(scene,[x+.32,r,z+1.31],[.23,.26,.016],i%2 ? amber : cyan);
    }
  }

  // Dress the opposite pavement so the reverse angles in the orbit still show a street.
  box(scene,[0,.073,11.84],[60,.146,2.2],MAT.curb);
  const reverseWall=new T.MeshStandardMaterial({color:'#2b263c',roughness:.89});
  for(let i=-4;i<=4;i++) {
    const x=i*3.54+.62;
    const height=3.8+(i*i%7)*.54;
    box(scene,[x,.15+height/2,13.35],[3.42,height,1.85],reverseWall);
    box(scene,[x,2.76,12.36],[3.45,.17,.17],MAT.trim);
    box(scene,[x,1.39,12.34],[2.9,2.47,.16],MAT.ink);
    box(scene,[x,1.4,12.24],[2.59,2.17,.07],MAT.shutter);
    for(const windowX of [-.86,0,.86]) {
      box(scene,[x+windowX,3.34,12.36],[.53,.61,.09],MAT.ink);
      box(scene,[x+windowX,3.36,12.29],[.08,.31,.016],i%2===0 ? rose : amber);
    }
    if(Math.abs(i)<=2) {
      box(scene,[x,2.82,12.21],[2.76,.041,.042],i%2===0 ? rose : cyan);
      box(scene,[x+.98,1.83,12.18],[.042,.83,.039],i%2===0 ? rose : cyan);
    }
  }

  // Batch the static boxes while keeping receiving surfaces in their own group.
  const batches = new Map();
  for (const object of scene.children.slice()) {
    if (object.geometry?.type !== 'BoxGeometry') continue;
    const key = object.material.uuid + ':' + object.receiveShadow;
    const list = batches.get(key) || [];
    list.push(object);
    batches.set(key,list);
  }
  for (const objects of batches.values()) {
    if (objects.length < 2) continue;
    const geometry = mergeGeometries(objects.map((object) =>
      object.geometry.translate(object.position.x,object.position.y,object.position.z)
    ));
    const mesh = new T.Mesh(geometry,objects[0].material);
    mesh.receiveShadow = objects[0].receiveShadow;
    scene.add(mesh);
    for (const object of objects) {
      scene.remove(object);
      object.geometry.dispose();
    }
  }

  const puddleMap=document.createElement('canvas');
  puddleMap.width=puddleMap.height=128;
  const ctx=puddleMap.getContext('2d');
  const g=ctx.createRadialGradient(64,64,3,64,64,62);
  g.addColorStop(0,'rgba(255,255,255,.82)');
  g.addColorStop(.44,'rgba(255,255,255,.28)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(puddleMap);
  for(let i=0;i<20;i++){
    const x=(i*17%29-14)*.47;
    const z=(i*13%29-17)*.24;
    const mat=new T.MeshBasicMaterial({ map,color:i%3===0?'#e364ae':'#528ed6',transparent:true,opacity:.21,depthWrite:false });
    const pool=new T.Mesh(new T.PlaneGeometry(.28+i%4*.44,.49+i%5*.36),mat);
    pool.position.set(x,.009+i*.0001,z);
    pool.rotation.x=-Math.PI/2;
    scene.add(pool);
  }
}



