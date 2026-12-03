import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { clamp, formatTime, safeZoneRadius, distance2D } from "./game-logic.js";

const $ = (id) => document.getElementById(id);
const viewport = $("viewport");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071322);
scene.fog = new THREE.FogExp2(0x071322, 0.009);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 450);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
viewport.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9bdfff, 0x172238, 2.0));
const sun = new THREE.DirectionalLight(0xc7f7ff, 2.2);
sun.position.set(-35, 65, 24); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
const cyanLight = new THREE.PointLight(0x43e8db, 35, 90); cyanLight.position.set(0, 15, 0); scene.add(cyanLight);

const mat = (color, roughness=0.8, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const islandMat = mat(0x243e4c), topMat = mat(0x315a61), trimMat = new THREE.MeshStandardMaterial({color:0x4be4d5,emissive:0x087e79,emissiveIntensity:0.65,roughness:0.35});
const world = new THREE.Group(); scene.add(world);
function island(x,z,r,h=2.5) {
  const g = new THREE.Group(); g.position.set(x,0,z);
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(r*.78,r,h,7,1),islandMat);
  rock.position.y=-h/2; rock.castShadow=true; rock.receiveShadow=true; g.add(rock);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r,r*.78,.55,7),topMat); top.position.y=.1; top.receiveShadow=true; g.add(top);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(r*.91,.09,6,48),trimMat); edge.rotation.x=Math.PI/2; edge.position.y=.39; g.add(edge);
  for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.DodecahedronGeometry(.45+Math.random()*.7,0),mat(0x263b4b));b.position.set((Math.random()-.5)*r*1.4,-h*.55-Math.random()*1.4,(Math.random()-.5)*r*1.4);b.rotation.set(Math.random(),Math.random(),Math.random());g.add(b);}
  world.add(g); return g;
}
island(0,0,13,3.5);
[[22,5,7],[ -22,-8,8],[9,27,7],[-17,25,6],[34,-18,6],[-36,12,7],[3,-32,8],[43,18,5]].forEach(p=>island(p[0],p[1],p[2],2.6));
const starGeo = new THREE.BufferGeometry(), starPos=[];
for(let i=0;i<900;i++) starPos.push((Math.random()-.5)*260,Math.random()*100-8,(Math.random()-.5)*260);
starGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPos,3));
scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0x9cc9e4,size:.23,transparent:true,opacity:.8})));

const player = new THREE.Group(); scene.add(player);
const suit = new THREE.MeshStandardMaterial({color:0x22cfc1,roughness:.42,metalness:.2,emissive:0x064b50});
const body = new THREE.Mesh(new THREE.CapsuleGeometry(.55,.9,5,10),suit); body.position.y=1.12; body.castShadow=true; player.add(body);
const head = new THREE.Mesh(new THREE.SphereGeometry(.37,16,12),mat(0xe4c6a5)); head.position.y=2.02; head.castShadow=true; player.add(head);
const visor = new THREE.Mesh(new THREE.SphereGeometry(.25,16,10),new THREE.MeshStandardMaterial({color:0x102a43,metalness:.8,roughness:.18,emissive:0x164b65})); visor.scale.set(1,.55,.5); visor.position.set(0,2.05,.28); player.add(visor);
const ring = new THREE.Mesh(new THREE.TorusGeometry(.8,.035,6,32),trimMat); ring.rotation.x=Math.PI/2; ring.position.y=.18; player.add(ring);

const shards=[];
const shardMat=new THREE.MeshStandardMaterial({color:0x72fff0,emissive:0x1acbbb,emissiveIntensity:2,metalness:.4,roughness:.2});
for(let i=0;i<24;i++){const a=Math.random()*Math.PI*2,r=5+Math.random()*39;const s=new THREE.Mesh(new THREE.OctahedronGeometry(.48),shardMat);s.position.set(Math.cos(a)*r,.9+Math.random()*1.3,Math.sin(a)*r);s.userData.baseY=s.position.y;world.add(s);shards.push(s);}
const portals=[];
for(const [x,z] of [[10,2],[-18,-7],[9,26],[-32,10]]){const p=new THREE.Mesh(new THREE.TorusGeometry(1.5,.12,10,36),new THREE.MeshStandardMaterial({color:0xa88aff,emissive:0x7049ff,emissiveIntensity:1.8}));p.position.set(x,2,z);p.rotation.y=.4;world.add(p);portals.push(p);}
const zoneRing=new THREE.Mesh(new THREE.TorusGeometry(1,.12,8,128),new THREE.MeshBasicMaterial({color:0x61e9db,transparent:true,opacity:.8}));zoneRing.rotation.x=Math.PI/2;zoneRing.position.y=.55;scene.add(zoneRing);

const keys=new Set();let started=false,elapsed=0,score=0,velocityY=0,onGround=true,dashReady=true,dashUntil=0,lastToast=0,lookYaw=0,lookPitch=.22,mouseDown=false,lastPointerX=0,lastPointerY=0;
let peer=null,connections=[],remotePlayers=new Map(),roomMode="solo";
const clock=new THREE.Clock();
function toast(message){$("toast").textContent=message;$("toast").classList.add("show");lastToast=performance.now();}
function updateScore(){ $("score").textContent=String(score).padStart(3,"0"); }
function startGame(){started=true;$("lobby").classList.add("hidden");toast("EXPEDITION STARTED — FIND THE SHARDS");}
$("play-button").addEventListener("click",startGame);
$("sound-toggle").addEventListener("click",()=>toast("AMBIENT AUDIO COMING IN A FUTURE UPDATE"));

function setRoomStatus(text){$("connection-status").textContent="● "+text;}
function attachConnection(conn){
  if(connections.some(c=>c.peer===conn.peer))return;
  connections.push(conn); conn.on("data",data=>{if(!data||data.type!=="state"||data.id===peer.id)return;remotePlayers.set(data.id,{x:data.x,z:data.z,rotation:data.rotation,score:data.score,seen:performance.now()});});
  conn.on("close",()=>{connections=connections.filter(c=>c!==conn);remotePlayers.delete(conn.peer);$("players-count").textContent=String(1+remotePlayers.size);});
  conn.on("open",()=>{setRoomStatus("ONLINE · "+(connections.length+1)+" PLAYERS");toast("EXPLORER CONNECTED");});
}
$("host-button").addEventListener("click",()=>{
  if(!window.Peer){$("room-info").textContent="Online connection library did not load. Check your internet connection.";return;}
  if(peer)peer.destroy(); peer=new Peer();
  peer.on("open",id=>{$("room-info").textContent="ROOM ID: "+id+" — share this with a friend."; $("room-info").dataset.id=id;roomMode="host";setRoomStatus("ROOM READY");startGame();});
  peer.on("connection",attachConnection);
  peer.on("error",e=>{$("room-info").textContent="Connection error: "+e.type;setRoomStatus("CONNECTION ISSUE");});
});
$("join-button").addEventListener("click",()=>{
  const id=$("room-code").value.trim();if(!id){$("room-info").textContent="Enter the host's room ID first.";return;}
  if(!window.Peer){$("room-info").textContent="Online connection library did not load.";return;}
  if(peer)peer.destroy();peer=new Peer();
  peer.on("open",()=>{const conn=peer.connect(id,{reliable:true});attachConnection(conn);roomMode="guest";conn.on("open",()=>{setRoomStatus("ONLINE");$("room-info").textContent="Connected to room "+id;startGame();});});
  peer.on("error",e=>{$("room-info").textContent="Could not join room: "+e.type;});
});

addEventListener("keydown",e=>{keys.add(e.code);if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(e.code==="Space"&&onGround&&started){velocityY=10;onGround=false;}if((e.code==="ShiftLeft"||e.code==="ShiftRight")&&dashReady&&started){dashReady=false;dashUntil=performance.now()+230;setTimeout(()=>{dashReady=true;$("dash-state").textContent="READY · SHIFT";},1700);$("dash-state").textContent="RECHARGING";}});
addEventListener("keyup",e=>keys.delete(e.code));
renderer.domElement.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"){mouseDown=true;lastPointerX=e.clientX;lastPointerY=e.clientY;}});
addEventListener("pointerup",()=>mouseDown=false);
addEventListener("pointermove",e=>{if(mouseDown){lookYaw-=(e.clientX-lastPointerX)*.004;lookPitch=clamp(lookPitch+(e.clientY-lastPointerY)*.003,-.05,.8);lastPointerX=e.clientX;lastPointerY=e.clientY;}});
document.querySelectorAll(".touch-key").forEach(btn=>{const code=btn.dataset.key;btn.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(code);if(code==="Space"&&onGround){velocityY=10;onGround=false;}if(code==="ShiftLeft"&&dashReady){dashReady=false;dashUntil=performance.now()+230;setTimeout(()=>dashReady=true,1700);}});["pointerup","pointerleave","pointercancel"].forEach(ev=>btn.addEventListener(ev,()=>keys.delete(code)));});

function createRemote(){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.CapsuleGeometry(.5,.85,5,8),new THREE.MeshStandardMaterial({color:0xb58aff,emissive:0x29105c}));m.position.y=1.05;g.add(m);const h=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),mat(0xe4c6a5));h.position.y=1.95;g.add(h);scene.add(g);return g;}
const remoteMeshes=new Map();
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),now=performance.now();
 if(started){
  elapsed+=dt;const remaining=Math.max(0,180-elapsed);$("timer").textContent=formatTime(remaining);
  const radius=safeZoneRadius(elapsed);zoneRing.scale.set(radius,radius,1);zoneRing.material.color.setHex(remaining<45?0xffb36b:0x61e9db);
  $("zone-label").textContent=remaining===0?"FINAL ISLAND":remaining<45?"ISLANDS COLLAPSING":"SAFE ZONE STABLE";
  const forward=new THREE.Vector3(-Math.sin(lookYaw),0,-Math.cos(lookYaw));const right=new THREE.Vector3(Math.cos(lookYaw),0,-Math.sin(lookYaw));const move=new THREE.Vector3();
  if(keys.has("KeyW")||keys.has("ArrowUp"))move.add(forward);if(keys.has("KeyS")||keys.has("ArrowDown"))move.sub(forward);if(keys.has("KeyD")||keys.has("ArrowRight"))move.add(right);if(keys.has("KeyA")||keys.has("ArrowLeft"))move.sub(right);
  if(move.lengthSq()>0){move.normalize();const dashing=now<dashUntil;player.position.addScaledVector(move,(dashing?23:keys.has("ControlLeft")?11:8)*dt);player.rotation.y=Math.atan2(move.x,move.z);}
  velocityY-=24*dt;player.position.y+=velocityY*dt;
  const dist=Math.hypot(player.position.x,player.position.z);const groundY=dist<12.2?0:(dist<29?0:-2);
  if(player.position.y<=groundY){player.position.y=groundY;velocityY=0;onGround=true;}
  if(dist>radius){player.position.x*=.985;player.position.z*=.985;if(Math.floor(elapsed*2)%5===0&&now-lastToast>3500)toast("RETURN TO THE SAFE ISLAND");}
  for(const s of shards){if(!s.visible)continue;s.rotation.y+=dt*1.5;s.position.y=s.userData.baseY+Math.sin(now*.002+s.position.x)*.18;if(distance2D(player.position,s.position)<1.4&&Math.abs(player.position.y)<2.8){s.visible=false;score+=10;updateScore();toast("+10 ENERGY SHARDS");}}
  for(const p of portals){p.rotation.z+=dt*.7;if(p.position.distanceTo(player.position.clone().add(new THREE.Vector3(0,1,0)))<2.1){const next=portals[(portals.indexOf(p)+1)%portals.length];player.position.set(next.position.x+2,0,next.position.z+2);toast("PORTAL JUMP — NEW ISLAND");break;}}
  camera.position.set(player.position.x+Math.sin(lookYaw)*9,player.position.y+5+lookPitch*4,player.position.z+Math.cos(lookYaw)*9);camera.lookAt(player.position.x,player.position.y+1.1,player.position.z);
  if(peer&&connections.length){const packet={type:"state",id:peer.id,x:player.position.x,z:player.position.z,rotation:player.rotation.y,score};connections.forEach(c=>{if(c.open)c.send(packet);});}
  for(const [id,data] of remotePlayers){if(now-data.seen>7000){remotePlayers.delete(id);const mesh=remoteMeshes.get(id);if(mesh){scene.remove(mesh);remoteMeshes.delete(id);}continue;}let mesh=remoteMeshes.get(id);if(!mesh){mesh=createRemote();remoteMeshes.set(id,mesh);}mesh.position.x+=(data.x-mesh.position.x)*.25;mesh.position.z+=(data.z-mesh.position.z)*.25;mesh.rotation.y=data.rotation;}
  $("players-count").textContent=String(1+remotePlayers.size);
 }
 renderer.render(scene,camera);
}
camera.position.set(0,8,12);camera.lookAt(0,0,0);animate();
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));});
