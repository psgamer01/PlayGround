import * as THREE from './vendor/three/three.module.js';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const WORLD=420, ROAD=14;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x91a8a1); scene.fog=new THREE.FogExp2(0x91a8a1,.004);
const camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,900);
const renderer=new THREE.WebGLRenderer({antialias:innerWidth>700,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.35:2)); renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
$('#world').appendChild(renderer.domElement);

const hemi=new THREE.HemisphereLight(0xd9edff,0x3d4a32,2.1); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe7bd,3.2); sun.position.set(-90,140,-80); sun.castShadow=true;
sun.shadow.mapSize.set(innerWidth>900?2048:1024,innerWidth>900?2048:1024); sun.shadow.camera.left=-120;sun.shadow.camera.right=120;sun.shadow.camera.top=120;sun.shadow.camera.bottom=-120;scene.add(sun);

const mat=(c,r=.35)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:.05});
const box=(w,h,d,m,x,y,z,cast=true)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;scene.add(o);return o};

// Coast and terrain
const ground=new THREE.Mesh(new THREE.PlaneGeometry(WORLD,WORLD,40,40),mat(0x55704b)); ground.rotation.x=-Math.PI/2; ground.position.y=-.08;ground.receiveShadow=true;scene.add(ground);
const ocean=new THREE.Mesh(new THREE.PlaneGeometry(210,420,1,1),new THREE.MeshPhysicalMaterial({color:0x2d7890,roughness:.18,metalness:.15,transparent:true,opacity:.92,clearcoat:.8}));ocean.rotation.x=-Math.PI/2;ocean.position.set(-205,.05,0);ocean.receiveShadow=true;scene.add(ocean);
const beach=new THREE.Mesh(new THREE.PlaneGeometry(45,420),mat(0xc3ad7a,.8));beach.rotation.x=-Math.PI/2;beach.position.set(-142,.02,0);scene.add(beach);

// Road grid
function road(w,d,x,z){const r=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat(0x242b29,.9));r.rotation.x=-Math.PI/2;r.position.set(x,.01,z);r.receiveShadow=true;scene.add(r);
const stripeMat=new THREE.MeshBasicMaterial({color:0xd1c9a2});
if(w>d){for(let i=-d/2;i<d/2;i+=8){const s=new THREE.Mesh(new THREE.PlaneGeometry(w*.95,.14),stripeMat);s.rotation.x=-Math.PI/2;s.position.set(x,.035,i+z);scene.add(s)}}else{for(let i=-w/2;i<w/2;i+=8){const s=new THREE.Mesh(new THREE.PlaneGeometry(.14,d*.95),stripeMat);s.rotation.x=-Math.PI/2;s.position.set(i+x,.035,z);scene.add(s)}}}
road(300,ROAD,-35,-70); road(300,ROAD,-35,10); road(300,ROAD,-35,90); road(300,ROAD,-35,-150);
road(ROAD,300,-120,-20); road(ROAD,300,-40,-20); road(ROAD,300,40,-20); road(ROAD,300,120,-20);

// Bridges / promenade
box(300,1,12,mat(0xaeb0a5,.7),-35,.1,-176); box(300,.8,7,mat(0x9a8f72,.8),-35,.15,-112);

// Buildings and landmarks
const palette=[0x8c9a90,0xc9bda7,0xaeb9b1,0xd3d0c1,0x7e8d82,0xb9a887];
function windowBand(w,h,d,x,y,z,side){const cols=Math.max(2,Math.floor(w/5));const rows=Math.max(2,Math.floor(h/4));for(let yy=3;yy<h-1;yy+=4)for(let xx=-w/2+3;xx<w/2-1;xx+=5){const m=new THREE.MeshBasicMaterial({color:Math.random()>.7?0xffce78:0x7f9da2});const win=new THREE.Mesh(new THREE.PlaneGeometry(2,1.4),m);if(side==='z'){win.position.set(x+xx,y+yy,z+d/2+.02)}else{win.rotation.y=Math.PI/2;win.position.set(x+w/2+.02,y+yy,z+xx)}scene.add(win)}}
function building(x,z,w,d,h,kind=0){const base=box(w,h,d,mat(palette[kind%palette.length],.65),x,h/2,z);base.castShadow=true;const roof=box(w*.75,.8,d*.75,mat(kind%2?0x6c7770:0x9d9b8d,.5),x,h+.4,z);if(h>22){box(w*.12,3,d*.12,mat(0x4b5551),x+w*.28,h+1.5,z);}
windowBand(w,h,d,x,0,z,'z');windowBand(w,h,d,x,0,z,'x');return base}
for(let ix=-105;ix<145;ix+=28)for(let iz=-155;iz<145;iz+=30){if(Math.abs(ix+35)<12||Math.abs(iz-10)<12||Math.abs(iz+70)<12||iz<-112||ix<-125)continue;const w=14+Math.random()*8,d=14+Math.random()*7,h=8+Math.random()*28;if(Math.random()<.12)continue;building(ix+(Math.random()*5-2.5),iz+(Math.random()*5-2.5),w,d,h,Math.floor(Math.random()*palette.length));}
// Hotel and mall landmarks
building(-82,-42,26,18,34,3); building(70,58,38,24,42,4); building(95,-128,30,20,30,5);

// Palms and vegetation
const trunks=[],crowns=[];
function palm(x,z,s=1){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.25*s,.45*s,7*s,7),mat(0x6f5540,.8));trunk.position.set(x,3.5*s,z);trunk.castShadow=true;scene.add(trunk);for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.9*s,5*s,4),mat(0x3f7542,.7));leaf.position.set(x+Math.cos(i*Math.PI*2/7)*2*s,7.2*s,z+Math.sin(i*Math.PI*2/7)*2*s);leaf.rotation.z=Math.PI/2.8;leaf.rotation.y=i*Math.PI*2/7;leaf.castShadow=true;scene.add(leaf)}}
for(let i=0;i<34;i++){palm(-125+Math.random()*35,-195+Math.random()*390,.7+Math.random()*.45)}

// Human character
function makeHuman(color=0x263a32,shirt=0xd7e0bd){const g=new THREE.Group();const pants=mat(color,.75),top=mat(shirt,.7),skin=mat(0xb88968,.65),hair=mat(0x1d1815,.9);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.55,1.15,4,8),top);torso.position.y=2.35;torso.castShadow=true;g.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.42,12,8),skin);head.position.y=3.55;head.castShadow=true;g.add(head);
const hairTop=new THREE.Mesh(new THREE.SphereGeometry(.43,12,6,0,Math.PI*2,0,Math.PI/2),hair);hairTop.position.y=3.68;g.add(hairTop);
for(const s of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.19,1.15,4,6),pants);leg.position.set(s*.28,.95,0);leg.castShadow=true;g.add(leg);leg.name=s<0?'legL':'legR';const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.95,4,6),top);arm.position.set(s*.68,2.25,0);arm.rotation.z=s*.12;arm.castShadow=true;g.add(arm);arm.name=s<0?'armL':'armR'}g.userData.baseY=0;scene.add(g);return g}
const player=makeHuman(0x29352f,0xe3dfbd);player.position.set(-40,0,-62);

// Vehicle
function makeCar(color=0x9b2f32,type='car'){const g=new THREE.Group();const bodyMat=mat(color,.28),glass=mat(0x9eb1b1,.12),dark=mat(0x171a19,.7);
const body=new THREE.Mesh(new THREE.BoxGeometry(type==='truck'?3.2:2.8,1.1,type==='truck'?6.4:5),bodyMat);body.position.y=1.15;body.castShadow=true;g.add(body);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(type==='truck'?2.6:2.5,1.15,2.6),glass);cabin.position.set(0,2,.35);cabin.castShadow=true;g.add(cabin);
for(const x of [-1.45,1.45])for(const z of [-1.65,1.65]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.42,12),dark);w.rotation.z=Math.PI/2;w.position.set(x,.62,z);w.castShadow=true;g.add(w)}g.userData.speed=0;g.userData.occupied=false;scene.add(g);return g}
const playerCar=makeCar(0xa02c34);playerCar.position.set(-34,0,-68);playerCar.rotation.y=Math.PI/2;

const traffic=[];
for(let i=0;i<24;i++){const axis=i%2?'x':'z';const c=makeCar([0x4a5d54,0x7c8c94,0xb5a66e,0x5a3d38][i%4]);const lane=(i%4-1.5)*ROAD/4;c.position.set(axis==='x'?-180+Math.random()*360:lane+.1,0,axis==='z'?-180+Math.random()*360:lane-70);c.rotation.y=axis==='x'?(Math.random()>.5?0:Math.PI):((Math.random()>.5?Math.PI/2:-Math.PI/2));traffic.push({mesh:c,axis,speed:3+Math.random()*5,dir:Math.random()>.5?1:-1})}

// Pedestrians
const pedestrians=[];
for(let i=0;i<30;i++){const p=makeHuman([0x343f38,0x4a3b32,0x2f4351][i%3],[0xc7b989,0xa7b6a9,0xc7c7c7][i%3]);p.position.set(-110+Math.random()*230,0,-170+Math.random()*330);p.scale.setScalar(.7+Math.random()*.15);pedestrians.push({mesh:p,angle:Math.random()*Math.PI*2,speed:.5+Math.random()*.7})}

// Rain / particles
let rain=null;
function setWeather(type){scene.fog.color.set(type==='storm'?0x26352f:type==='mist'?0x9baaa0:type==='rain'?0x65766f:0x91a8a1);scene.fog.density=type==='mist'?.012:type==='rain'||type==='storm'?.006:.004;if(rain){scene.remove(rain);rain=null}if(type==='rain'||type==='storm'){const count=type==='storm'?1400:700,arr=new Float32Array(count*3);for(let i=0;i<count;i++){arr[i*3]=(Math.random()-.5)*180;arr[i*3+1]=Math.random()*70;arr[i*3+2]=(Math.random()-.5)*180}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(arr,3));rain=new THREE.Points(geo,new THREE.PointsMaterial({color:0xdde5df,size:.13,transparent:true,opacity:.72}));scene.add(rain)}}

// Jobs and progress
const districts=[['Sunset Harbor','Coastal District','☀'],['Neon Arcade','Entertainment','◆'],['Palm Heights','Residential','⌂'],['Ironworks','Industrial','II'],['Azure Bay','Marina','≈'],['Old Quarter','Historic','◇']];
const jobTypes=['Courier Run','Street Race','Taxi Ride','Photo Job','Harbor Hustle'];
const jobs=[];districts.forEach((d,di)=>{for(let i=0;i<25;i++){jobs.push({district:di,title:i===24?'Chapter Finale':jobTypes[(i+di*2)%jobTypes.length]+' '+(i+1),desc:['Deliver the package before sundown.','Beat the clock across the coast.','Get the passenger to the lights.','Take a shot from the marked route.','Move cargo out of the harbor.'][(i+di*2)%5],reward:500+i*70+di*120})}});
let activeJob=null,cash=2450,rep=0;
try{const save=JSON.parse(localStorage.getItem('neonCoastSave')||'null');if(save){cash=save.cash??cash;rep=save.rep??rep;activeJob=save.activeJob??null}}catch{}
$('#cash').textContent='$ '+cash.toLocaleString();$('#rep').textContent=String(rep).padStart(2,'0');
function save(){localStorage.setItem('neonCoastSave',JSON.stringify({cash,rep,activeJob}))}

function buildJobList(di=0){$('#jobTabs').innerHTML=districts.map((d,i)=>`<button class="tab ${i===di?'active':''}" data-di="${i}">${d[0]}</button>`).join('');const filtered=jobs.filter(j=>j.district===di).slice(0,12);$('#jobList').innerHTML=filtered.map((j,k)=>{const index=di*25+k;return `<div class="row"><div><b>${j.title}</b><small>${j.desc}<br>${j.reward.toLocaleString()} credits</small></div><button data-job="${index}">${activeJob===index?'ACTIVE':'START'}</button></div>`}).join('')}
function buildDistrictList(){$('#districtList').innerHTML=districts.map((d,i)=>`<div class="row"><div><b>${d[0]}</b><small>${d[1]} · District ${i+1}</small></div><button data-district="${i}">TRAVEL</button></div>`).join('')}
buildJobList();buildDistrictList();

// UI and controls
const keys={},touchKeys={};let yaw=0,pitch=.18,driving=false,started=false,cameraDistance=7;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '&&started)jump();if(e.key.toLowerCase()==='e')toggleVehicle();if(e.key.toLowerCase()==='f')interact();if(e.key.toLowerCase()==='j')openModal('#jobsModal')});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvasOrKeys();
function canvasOrKeys(){let dragging=false,lastX=0,lastY=0;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!started)return;dragging=true;lastX=e.clientX;lastY=e.clientY});addEventListener('pointermove',e=>{if(!dragging)return;yaw-= (e.clientX-lastX)*.004;pitch=Math.max(.02,Math.min(.48,pitch+(e.clientY-lastY)*.002));lastX=e.clientX;lastY=e.clientY});addEventListener('pointerup',()=>dragging=false);}
$$('[data-key]').forEach(b=>{const k=b.dataset.key;const press=e=>{touchKeys[k]=true;e.preventDefault()};b.addEventListener('pointerdown',press);b.addEventListener('pointerup',()=>touchKeys[k]=false);b.addEventListener('pointercancel',()=>touchKeys[k]=false)})

function openModal(sel){$$( '.modal-wrap:not(.hidden)').forEach(m=>m.classList.add('hidden'));$(sel).classList.remove('hidden')}
function closeModals(){$$('.modal-wrap').forEach(m=>m.classList.add('hidden'))}
$('#start').onclick=()=>{closeModals();started=true;$('#loader').classList.add('off')};$('#jobsBtn').onclick=()=>openModal('#jobsModal');$('#mapBtn').onclick=()=>openModal('#mapModal');$('#characterBtn').onclick=()=>openModal('#charModal');$('#settingsBtn').onclick=()=>openModal('#settingsModal');
$$('[data-close]').forEach(b=>b.onclick=closeModals);
$('#jobTabs').onclick=e=>{if(e.target.dataset.di)buildJobList(+e.target.dataset.di)};
$('#jobList').onclick=e=>{if(!e.target.dataset.job)return;const i=+e.target.dataset.job;activeJob=i;const j=jobs[i];$('#missionState').textContent='ACTIVE JOB';$('#missionTitle').textContent=j.title;$('#missionDesc').textContent=j.desc;$('#objective').textContent='Reach the objective';$('#progress').style.width='8%';save();buildJobList(j.district);toast('JOB ACCEPTED · '+j.title);closeModals()};
$('#districtList').onclick=e=>{if(!e.target.dataset.district)return;const i=+e.target.dataset.district;fastTravel(i);closeModals()};
$$('[data-char]').forEach(el=>el.onclick=()=>{$$('[data-char]').forEach(x=>x.classList.remove('selected'));$$(`[data-char="${el.dataset.char}"]`).forEach(x=>x.classList.add('selected'));player.userData.character=el.dataset.char;player.visible=true;toast(el.dataset.char+' selected')});
$('#quality').onchange=e=>applyQuality(e.target.value);$('#timeSlider').oninput=e=>setTime(+e.target.value);$('#weather').onchange=e=>setWeather(e.target.value);$('#cameraSlider').oninput=e=>{cameraDistance=+e.target.value;$('#cameraLabel').textContent=cameraDistance+' m'};
$('#rideBtn').onclick=$('#touchRide').onclick=toggleVehicle;$('#interactBtn').onclick=$('#touchUse').onclick=interact;

function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),1800)}
function fastTravel(i){const pts=[[-40,-62],[20,-70],[70,20],[-40,-130],[90,-145],[5,90]];player.position.set(pts[i][0],0,pts[i][1]);driving=false;player.visible=true;playerCar.userData.occupied=false;$('#districtName').textContent=districts[i][0];$('#districtSub').textContent=districts[i][1].toUpperCase()+' · '+String(i+1).padStart(2,'0')+' / 06';$('#districtIcon').textContent=districts[i][2];toast('FAST TRAVEL · '+districts[i][0])}

let vertical=0,jumping=false;
function jump(){if(!jumping&&!driving){jumping=true;vertical=8}}
function toggleVehicle(){if(!started)return;if(driving){const exit=new THREE.Vector3(playerCar.position.x+1.8,0,playerCar.position.z);player.position.copy(exit);player.visible=true;driving=false;playerCar.userData.occupied=false;toast('EXITED VEHICLE')}else if(player.position.distanceTo(playerCar.position)<7){driving=true;player.visible=false;playerCar.userData.occupied=true;toast('VEHICLE ONLINE')}}
function interact(){if(activeJob){const j=jobs[activeJob];cash+=j.reward;rep+=5;$('#progress').style.width='100%';toast('JOB COMPLETE · +$'+j.reward);activeJob=null;$('#cash').textContent='$ '+cash.toLocaleString();$('#rep').textContent=String(rep).padStart(2,'0');$('#missionState').textContent='FREE ROAM';$('#missionTitle').textContent='A city with no curfew.';save();setTimeout(()=>{$('#progress').style.width='0%'},250)}else toast('No active objective')}

function applyQuality(q){const vals={Low:[.75,512,false],Medium:[1,1024,true],High:[1.5,2048,true],Ultra:[2,2048,true]};const v=vals[q];renderer.setPixelRatio(Math.min(v[0],devicePixelRatio));sun.castShadow=v[2];sun.shadow.mapSize.set(v[1],v[1]);renderer.shadowMap.enabled=v[2];$('#qualityInfo').textContent={Low:'Maximum frame rate',Medium:'Balanced quality',High:'Detailed shadows',Ultra:'Maximum fidelity'}[q]}
function setTime(v){const angle=v/100*Math.PI*2;sun.position.set(Math.cos(angle)*140,Math.max(15,Math.sin(angle)*150),Math.sin(angle)*90);const night=v<18||v>82;scene.background.set(night?0x101e26:(v>45&&v<72?0xb3b7a2:0x91a8a1));hemi.intensity=night?.55:2.1;sun.intensity=night?.35:3.2;const hour=Math.floor(v*.24);const min=Math.floor((v*.24-hour)*60);$('#timeLabel').textContent=(v>35&&v<65?'Golden hour':night?'Night':'Day');$('#clock').textContent=(v>35&&v<65?'GOLDEN HOUR':'CITY TIME')+' · '+String(hour).padStart(2,'0')+':'+String(min).padStart(2,'0')}
setTime(70);

// Radar
const radar=$('#minimap'),rctx=radar.getContext('2d');function drawRadar(){const dpr=Math.min(devicePixelRatio,2);const w=radar.clientWidth,h=radar.clientHeight;if(radar.width!==w*dpr){radar.width=w*dpr;radar.height=h*dpr}rctx.setTransform(dpr,0,0,dpr,0,0);rctx.clearRect(0,0,w,h);rctx.fillStyle='#15231b';rctx.fillRect(0,0,w,h);rctx.strokeStyle='#71827755';rctx.lineWidth=1;for(let x=0;x<w;x+=18){rctx.beginPath();rctx.moveTo(x,0);rctx.lineTo(x,h);rctx.stroke()}for(let y=0;y<h;y+=18){rctx.beginPath();rctx.moveTo(0,y);rctx.lineTo(w,y);rctx.stroke()}const cx=w/2,cy=h/2,scale=.34;traffic.forEach(t=>{rctx.fillStyle='#d9a79b';rctx.fillRect(cx+(t.mesh.position.x-player.position.x)*scale,cy+(t.mesh.position.z-player.position.z)*scale,2,2)});rctx.save();rctx.translate(cx,cy);rctx.rotate(-yaw);rctx.fillStyle='#d8f489';rctx.beginPath();rctx.moveTo(0,-5);rctx.lineTo(4,5);rctx.lineTo(-4,5);rctx.closePath();rctx.fill();rctx.restore()}

let last=performance.now(),time=0;
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;time+=dt;
const forward=(keys.w||keys.arrowup||touchKeys.w?1:0)-(keys.s||keys.arrowdown||touchKeys.s?1:0);const side=(keys.d||keys.arrowright||touchKeys.d?1:0)-(keys.a||keys.arrowleft||touchKeys.a?1:0);
if(started){if(driving){const steer=(keys.a||touchKeys.a?-1:0)+(keys.d||touchKeys.d?1:0);const accel=(keys.w||touchKeys.w?1:0)-(keys.s||touchKeys.s?1:0);playerCar.userData.speed+=(accel*18-playerCar.userData.speed*1.7)*dt;playerCar.userData.speed*=1-((keys[' ']?1:0)*.8*dt);playerCar.rotation.y-=steer*Math.sign(playerCar.userData.speed)*dt*1.15;playerCar.position.x-=Math.sin(playerCar.rotation.y)*playerCar.userData.speed*dt;playerCar.position.z-=Math.cos(playerCar.rotation.y)*playerCar.userData.speed*dt;playerCar.position.x=THREE.MathUtils.clamp(playerCar.position.x,-190,190);playerCar.position.z=THREE.MathUtils.clamp(playerCar.position.z,-195,195);player.position.copy(playerCar.position)}else{const moving=forward||side;if(moving){const a=yaw-Math.PI/2;const speed=(keys.shift?9:5)*dt;player.position.x+=(Math.sin(a)*forward+Math.cos(a)*side)*speed;player.position.z+=(-Math.cos(a)*forward+Math.sin(a)*side)*speed;player.rotation.y=yaw-Math.PI/2}player.position.x=THREE.MathUtils.clamp(player.position.x,-190,190);player.position.z=THREE.MathUtils.clamp(player.position.z,-195,195);if(jumping){vertical-=18*dt;player.position.y+=vertical*dt;if(player.position.y<=0){player.position.y=0;jumping=false;vertical=0}}for(const limb of player.children){if(limb.name?.includes('leg')&&moving){limb.rotation.x=Math.sin(time*10)*.35}else if(limb.name?.includes('arm')&&moving){limb.rotation.x=Math.sin(time*10)*.28}}}}
// Traffic
traffic.forEach(t=>{if(t.axis==='x'){t.mesh.position.x+=t.dir*t.speed*dt;if(t.mesh.position.x>190)t.mesh.position.x=-190;if(t.mesh.position.x<-190)t.mesh.position.x=190}else{t.mesh.position.z+=t.dir*t.speed*dt;if(t.mesh.position.z>195)t.mesh.position.z=-195;if(t.mesh.position.z<-195)t.mesh.position.z=195}});
pedestrians.forEach((p,i)=>{p.angle+=Math.sin(time*.2+i)*dt*.03;p.mesh.position.x+=Math.cos(p.angle)*p.speed*dt;p.mesh.position.z+=Math.sin(p.angle)*p.speed*dt;p.mesh.rotation.y=-p.angle;if(Math.abs(p.mesh.position.x)>190||Math.abs(p.mesh.position.z)>195)p.angle+=Math.PI});
if(rain){rain.position.copy(camera.position);const pos=rain.geometry.attributes.position;for(let i=1;i<pos.count;i++){let y=pos.getY(i)-dt*35;if(y<0)y=70;pos.setY(i,y)}pos.needsUpdate=true}
// Third-person camera
const target=driving?playerCar.position:player.position;const carDir=driving?-playerCar.rotation.y:0;const camYaw=driving?yaw+carDir:yaw;const off=new THREE.Vector3(Math.sin(camYaw)*cameraDistance,3.2+pitch*6,Math.cos(camYaw)*cameraDistance);camera.position.lerp(target.clone().add(off),1-Math.pow(.001,dt));camera.lookAt(target.x,target.y+(driving?1.5:2),target.z);
// Prompt and district
const near=player.position.distanceTo(playerCar.position);$('#prompt').classList.toggle('show',near<7&&!driving);$('#prompt').textContent=driving?'E · EXIT VEHICLE':'E · ENTER VEHICLE';
let district=0;if(target.z>30)district=4;else if(target.x>50)district=1;else if(target.x<-70)district=2;else if(target.z<-100)district=3;else if(target.z<30&&target.z>-100)district=0;if(!driving||district!==window._district){window._district=district;$('#districtName').textContent=districts[district][0];$('#districtSub').textContent=districts[district][1].toUpperCase()+' · '+String(district+1).padStart(2,'0')+' / 06';$('#districtIcon').textContent=districts[district][2]}drawRadar();
renderer.render(scene,camera)}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
setTimeout(()=>{if(!started){$('#loader').textContent='CITY READY — CHOOSE YOUR RIDER'}},700);
