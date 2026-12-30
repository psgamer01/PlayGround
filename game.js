import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(() => {
  const canvas = document.getElementById('world');
  const mini = document.getElementById('minimap');
  const mctx = mini.getContext('2d');
  const $ = s => document.querySelector(s);

  const districts = [
    {name:'Sunset Harbor',short:'HARBOR',accent:'#f2b66f',colors:['#173c3d','#287774','#d9a85d']},
    {name:'Mirage Strip',short:'MIRAGE',accent:'#ff8d70',colors:['#574039','#9e6048','#f1be70']},
    {name:'Palm Heights',short:'HEIGHTS',accent:'#bce77b',colors:['#284539','#56845b','#b6c778']},
    {name:'Old Quarter',short:'QUARTER',accent:'#e5c27c',colors:['#46403a','#877157','#d1b386']},
    {name:'Neon Downtown',short:'DOWNTOWN',accent:'#c9a8ff',colors:['#292f43','#52617b','#e07986']},
    {name:'Cypress Bay',short:'CYPRESS',accent:'#8de1c7',colors:['#244b48','#3c7970','#b3c388']}
  ];
  const crew = [{name:'Rae Vega',role:'THE DRIVER',icon:'✦',color:'#ffb071'},{name:'Jules Park',role:'THE SCOUT',icon:'◈',color:'#89d4c2'}];
  const state={district:0,character:0,x:0,z:0,angle:0,yaw:Math.PI,vehicle:'foot',cash:2450,rep:12,heat:0,active:null,completed:new Set(),paused:false,near:null,time:41,story:0,speed:0,quality:'High',weather:'CLEAR'};
  try{const saved=JSON.parse(localStorage.getItem('neon-coast-save')||'{}');if(saved.cash)state.cash=saved.cash;if(saved.rep)state.rep=saved.rep;if(saved.completed)state.completed=new Set(saved.completed)}catch{}
  const keys=new Set();
  let scene, camera, renderer, sun, hemi, worldGroup, player, vehicleVisual, marker, rain, water;
  const vehicles=[], pedestrians=[], buildings=[], traffic=[];
  const W=1800,H=1350,GRID=300,ROAD=84;

  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const rand=(seed)=>{const x=Math.sin(seed*127.1+311.7)*43758.5453;return x-Math.floor(x)};
  const current=()=>districts[state.district];

  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0xa8bdba,.00048);
  camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,2400);

  function mat(color,rough=.75,metal=.05){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal})}
  function box(parent,size,pos,material,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(...size),material);m.position.set(...pos);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}

  hemi=new THREE.HemisphereLight(0xc8e4ef,0x52614d,1.35);scene.add(hemi);
  sun=new THREE.DirectionalLight(0xfff1cb,3.2);sun.position.set(-500,800,350);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-700;sun.shadow.camera.right=700;sun.shadow.camera.top=700;sun.shadow.camera.bottom=-700;sun.shadow.camera.far=1800;scene.add(sun);

  function makeVehicle(type,x,z,color,trafficMode=false){
    const g=new THREE.Group();
    const bodyMat=mat(color,.28,.35);
    if(type==='bike'){
      box(g,[1.1,.8,3], [0,.8,0],bodyMat);box(g,[1.1,.18,1.1],[0,1.45,.3],mat('#20282a',.5));
      for(const zz of [-1.15,1.15]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.22,16),mat('#111313',.7,.1));wheel.rotation.z=Math.PI/2;wheel.position.set(0,.55,zz);g.add(wheel)}
    }else if(type==='boat'){
      box(g,[5,.7,9],[0,.5,0],bodyMat);box(g,[3.6,.9,3.2],[0,1.15,-.8],mat('#d7e1de',.25));
      box(g,[3.2,.15,2.7],[0,1.75,-.8],mat('#4d7e88',.2,.2));
    }else{
      box(g,[4.2,1,7.5],[0,1,0],bodyMat);box(g,[3.5,1.1,3.8],[0,2,-.3],mat('#5d7477',.15,.45));
      box(g,[3.7,.8,.5],[0,.7,3.75],bodyMat);box(g,[3.7,.8,.5],[0,.7,-3.75],bodyMat);
      for(const xx of [-1.8,1.8])for(const zz of [-2.5,2.5]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,.55,18),mat('#151817',.8,.1));wheel.rotation.z=Math.PI/2;wheel.position.set(xx,.75,zz);g.add(wheel)}
      for(const xx of [-1.35,1.35]){const head=new THREE.Mesh(new THREE.BoxGeometry(.45,.25,.12),mat('#fff1b5',.2));head.position.set(xx,1.15,3.78);g.add(head)}
    }
    g.position.set(x,.1,z);g.userData={type,color,trafficMode,speed:5+rand(x+z*31)*5,dir:rand(x-z)>.5?1:-1};
    scene.add(g);trafficMode?traffic.push(g):vehicles.push(g);return g;
  }

  function createPerson(shirt,skin,isPlayer=false){
    const g=new THREE.Group();
    const legs=new THREE.Group();
    box(legs,[.48,1.25,.48],[-.38,.65,0],mat('#263137'),true);box(legs,[.48,1.25,.48],[.38,.65,0],mat('#263137'),true);g.add(legs);
    box(g,[1.25,1.55,.65],[0,2.15,0],mat(shirt,.7),true);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.48,20,14),mat(skin,.65));head.position.set(0,3.35,0);head.castShadow=true;g.add(head);
    box(g,[.38,1.35,.38],[-.82,2.05,0],mat(skin,.65),true);box(g,[.38,1.35,.38],[.82,2.05,0],mat(skin,.65),true);
    g.userData.legs=legs;g.userData.isPlayer=isPlayer;return g;
  }

  function buildWorld(){
    if(worldGroup)scene.remove(worldGroup);worldGroup=new THREE.Group();scene.add(worldGroup);
    buildings.length=0;pedestrians.length=0;
    const groundMat=mat(districts[state.district].colors[0]);const ground=new THREE.Mesh(new THREE.PlaneGeometry(W,H),groundMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;worldGroup.add(ground);

    const roadMat=mat('#30383a',.9);const sidewalkMat=mat('#bbb59e',.85);
    for(let x=-W/2;x<=W/2;x+=GRID){
      box(worldGroup,[ROAD,.08,H],[x,.05,0],roadMat,true);box(worldGroup,[ROAD+8,.12,H],[x,.09,0],sidewalkMat,false);
    }
    for(let z=-H/2;z<=H/2;z+=GRID){
      box(worldGroup,[W,.08,ROAD],[0,.05,z],roadMat,true);box(worldGroup,[W,.12,ROAD+8],[0,.09,z],sidewalkMat,false);
    }

    const oceanMat=new THREE.MeshPhysicalMaterial({color:0x2a7d88,roughness:.16,metalness:.12,clearcoat:.7,transparent:true,opacity:.92});
    water=new THREE.Mesh(new THREE.PlaneGeometry(520,H+300),oceanMat);water.rotation.x=-Math.PI/2;water.position.set(W/2+130,.12,0);worldGroup.add(water);

    const palette=districts[state.district].colors;
    let id=0;
    for(let gx=-2;gx<=2;gx++)for(let gz=-2;gz<=2;gz++){
      if(rand(gx*19+gz*43+state.district*71)>.18){
        const cx=gx*GRID+(rand(id+4)-.5)*70,cz=gz*GRID+(rand(id+9)-.5)*60;
        const bw=150+rand(id+12)*55,bh=35+rand(id+23)*110,bd=150+rand(id+31)*45;
        const matB=mat(palette[id%palette.length],.72,.08);
        const b=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),matB);b.position.set(cx,bh/2,cz);b.castShadow=true;b.receiveShadow=true;worldGroup.add(b);buildings.push({mesh:b,type:['MARKET','DINER','GARAGE','ARCADE','MARINA','STUDIO'][id%6],name:['MARKET','DINER','GARAGE','ARCADE','MARINA','STUDIO'][id%6]});
        for(let y=12;y<bh-5;y+=18)for(let x=-bw/2+10;x<bw/2-8;x+=22){
          const win=box(worldGroup,[7,7,.15],[cx+x,y,cz+bd/2+.08],mat(id%3?'#9bc3c7':'#f3d89d',.25,.15),false);win.material.emissive.set(id%4?'#4b5d62':'#d6b96e');win.material.emissiveIntensity=.12;
        }
        if(id%4===0){const roof=box(worldGroup,[bw*.72,5,bd*.72],[cx,bh+3,cz],mat('#56645f',.8),true);if(id%2===0)box(worldGroup,[18,18,18],[cx,bh+12,cz],mat('#b9b294',.7),true)}
        id++;
      }
    }

    for(let i=0;i<48;i++){const x=-800+rand(i+101)*1600,z=-600+rand(i+203)*1200;if(Math.abs(x)>770||Math.abs(z)>620)continue;const trunk=box(worldGroup,[2,12,2],[x,6,z],mat('#5a4938',.9),true);const crown=new THREE.Mesh(new THREE.SphereGeometry(9+rand(i)*4,10,8),mat(['#527956','#66885d','#3f664d'][i%3],.9));crown.position.set(x,17,z);crown.castShadow=true;worldGroup.add(crown)}

    while(traffic.length){scene.remove(traffic.pop())}
    for(let i=0;i<14;i++){const horizontal=i%2===0;const x=horizontal?-800+rand(i+300)*1600:(-W/2+GRID*(1+Math.floor(rand(i+400)*5)));const z=horizontal?-H/2+GRID*(1+Math.floor(rand(i+500)*4)): -600+rand(i+600)*1200;const v=makeVehicle(['car','car','bike','suv'][i%4],x,z,['#c85d50','#d7d2b5','#4f9c93','#b58a49','#777fa7'][i%5],true);v.rotation.y=horizontal?(v.userData.dir>0?Math.PI/2:-Math.PI/2):(v.userData.dir>0?0:Math.PI)}

    while(pedestrians.length)pedestrians.pop();
    for(let i=0;i<24;i++){const p=createPerson(['#d99b73','#88bda9','#d8c27e','#9f92cb'][i%4],['#d9aa87','#a76e54','#e7c39d'][i%3]);p.position.set(-760+rand(i+90)*1520,0,-600+rand(i+120)*1200);p.userData.phase=rand(i)*6.28;scene.add(p);pedestrians.push(p)}
  }

  function makePlayer(){if(player)scene.remove(player);player=createPerson(crew[state.character].color, '#d9b18d', true);player.position.set(state.x,.05,state.z);scene.add(player)}
  function makeMarker(){if(marker)scene.remove(marker);marker=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(9,1.2,8,32),new THREE.MeshBasicMaterial({color:0xd8f36a}));ring.rotation.x=Math.PI/2;marker.add(ring);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,35,12),new THREE.MeshBasicMaterial({color:0xd8f36a,transparent:true,opacity:.35}));beam.position.y=17.5;marker.add(beam);marker.visible=false;scene.add(marker)}

  function setDistrict(i){if(i===state.district)return;state.district=i;state.x=0;state.z=0;state.vehicle='foot';state.active=null;buildWorld();makePlayer();updateUI();drawMissionCard();toast(`${current().name.toUpperCase()} • DISTRICT LOADED`)}

  const verbs=['Midnight run','The long way home','Loose ends','Golden hour','Coast to coast','One last favor','Fast friends','No questions asked','The scenic route','After the rain'];
  const types=['DELIVERY','TIME TRIAL','PICKUP','SCOUTING','STORY'];
  const targets=[[-620,-430],[620,-380],[-420,430],[620,430],[120,-100],[80,-520]];
  const allMissions=districts.map((_,d)=>Array.from({length:25},(_,id)=>{const type=id%13===0?'STORY':types[(id+d*2)%4];const n=id+1;const t=targets[(id+d*3)%targets.length];return{id:`${d}-${id}`,number:n,title:`${verbs[(id+d)%verbs.length]} ${String(n).padStart(2,'0')}`,type,reward:180+((id*67+d*43)%560),rep:1+(id%3),target:{x:t[0],z:t[1]},description:['A package needs to cross town. Keep it clean and keep it moving.','Meet a contact at the marker. The clock is already running.','Someone left a thing somewhere. Bring it back in one piece.','Take the scenic route and check in at the glowing marker.'][(id+d)%4]}})).flat();

  function save(){localStorage.setItem('neon-coast-save',JSON.stringify({cash:state.cash,rep:state.rep,completed:[...state.completed]}))}
  function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(el._timer);el._timer=setTimeout(()=>el.classList.remove('show'),2200)}
  function createDistrictUI(){$('#districts').innerHTML=districts.map((d,i)=>`<button class="district-btn ${i===state.district?'active':''}" data-district="${i}"><span class="district-swatch" style="background:${d.accent}"></span><strong>${d.name}</strong><small>${String(i+1).padStart(2,'0')} / COAST</small></button>`).join('');$('#crewSwitch').innerHTML=crew.map((c,i)=>`<button class="crew-btn ${i===state.character?'active':''}" data-crew="${i}"><span class="avatar" style="background:${c.color}">${c.icon}</span><span><b>${c.name}</b><small>${c.role}</small></span></button>`).join('')}
  function updateUI(){ $('#districtName').textContent=current().name.toUpperCase();$('#cash').textContent='$'+state.cash.toLocaleString();$('#rep').textContent=String(state.rep).padStart(3,'0');$('#speed').textContent=String(Math.round(state.speed*20)).padStart(2,'0');document.querySelectorAll('.vehicle-btn').forEach(b=>b.classList.toggle('active',b.dataset.vehicle===state.vehicle));$('#hintText').textContent=state.near?state.near.label:(state.vehicle==='foot'?'Explore the city':'Cruise the coast')}
  function drawMissionCard(){const empty=$('#activeMission'),progress=$('#missionProgress');if(!state.active){empty.classList.remove('hidden');progress.classList.add('hidden');return}empty.classList.add('hidden');progress.classList.remove('hidden');$('#missionType').textContent=state.active.mission.type;$('#missionTitle').textContent=state.active.mission.title;$('#missionObjective').textContent=state.active.objective;updateMissionProgress()}
  function updateMissionProgress(){if(!state.active)return;const m=state.active;$('#missionTimer').textContent=m.remaining?`${String(Math.floor(m.remaining/60)).padStart(2,'0')}:${String(Math.ceil(m.remaining%60)).padStart(2,'0')}`:'ON FOOT';$('#progressBar').style.width='35%'}

  function openMissions(tab='ALL'){const available=allMissions.filter(m=>m.id.startsWith(`${state.district}-`));const filtered=tab==='ALL'?available:available.filter(m=>m.type===tab);const tabs=['ALL','DELIVERY','TIME TRIAL','PICKUP','SCOUTING','STORY'];$('#modalContent').innerHTML=`<div class="modal-kicker">DISTRICT ${String(state.district+1).padStart(2,'0')} • ${current().name.toUpperCase()}</div><h1>Make a little noise.</h1><p class="modal-intro">25 jobs per district. 150 ways to become a local legend.</p><div class="mission-tabs">${tabs.map(t=>`<button data-tab="${t}" class="${tab===t?'active':''}">${t}</button>`).join('')}</div><div class="job-list">${filtered.map(m=>`<article class="job-row"><div class="job-number">${String(m.number).padStart(2,'0')}</div><div><h3>${m.title}</h3><p>${m.type} · ${m.description}</p></div><div class="job-reward">$${m.reward}<button data-start="${m.id}">TAKE JOB</button></div></article>`).join('')}</div>`;$('#modal').classList.remove('hidden')}
  function startMission(id){const m=allMissions.find(x=>x.id===id);if(!m)return;if(state.active){toast('FINISH YOUR CURRENT JOB FIRST');return}state.active={mission:m,points:[m.target],step:0,remaining:m.type==='TIME TRIAL'?105:0,objective:'Reach the glowing route marker.'};$('#modal').classList.add('hidden');state.paused=false;if(marker)scene.remove(marker);makeMarker();if(marker)marker.visible=true;drawMissionCard();toast(`JOB ACCEPTED • ${m.title.toUpperCase()}`)}
  function completeMission(){const m=state.active.mission;state.cash+=m.reward;state.rep+=m.rep;state.completed.add(m.id);state.active=null;if(marker)marker.visible=false;save();drawMissionCard();updateUI();toast(`JOB COMPLETE • +$${m.reward} • +${m.rep} REP`)}

  function nearestInteraction(){let best=null,dist=34;for(const v of vehicles){if(!v.userData.trafficMode)continue;const d=Math.hypot(v.position.x-state.x,v.position.z-state.z);if(d<dist&&state.vehicle==='foot')best={kind:'vehicle',item:v,label:'F • Enter vehicle'}}for(const b of buildings){const d=Math.hypot(b.mesh.position.x-state.x,b.mesh.position.z-state.z);if(d<dist){const bx=b.mesh.position.x,bz=b.mesh.position.z;if(d<dist){dist=d;best={kind:'building',item:b,label:`F • Enter ${b.name.toLowerCase()}`}}}}return best}
  function interaction(){if(state.near?.kind==='vehicle'){const v=state.near.item;const old=state.vehicle;state.vehicle=v.userData.type;v.visible=false;vehicleVisual=makeVehicle(state.vehicle,state.x,state.z,crew[state.character].color,false);vehicleVisual.position.set(state.x,.1,state.z);toast(`DRIVING ${state.vehicle.toUpperCase()}`);updateUI();return}if(state.vehicle!=='foot'){scene.remove(vehicleVisual);vehicleVisual=null;state.vehicle='foot';toast('VEHICLE PARKED');updateUI();return}if(state.near?.kind==='building'){toast(`${state.near.item.name} INTERIOR • CITY SPACE UNLOCKED`);return}toast('NOTHING TO INTERACT WITH HERE')}

  function switchCrew(){state.character=(state.character+1)%crew.length;makePlayer();createDistrictUI();toast(`${crew[state.character].name.toUpperCase()} IS ON THE MOVE`)}

  function updateMovement(dt){let dx=0,dz=0;if(keys.has('w')||keys.has('arrowup')||keys.has('up'))dz-=1;if(keys.has('s')||keys.has('arrowdown')||keys.has('down'))dz+=1;if(keys.has('a')||keys.has('arrowleft')||keys.has('left'))dx-=1;if(keys.has('d')||keys.has('arrowright')||keys.has('right'))dx+=1;const moving=dx||dz;if(moving){const len=Math.hypot(dx,dz);dx/=len;dz/=len;const sin=Math.sin(state.yaw),cos=Math.cos(state.yaw);const wx=dx*cos-dz*sin,wz=dx*sin+dz*cos;let speed=state.vehicle==='foot'?70:state.vehicle==='bike'?125:state.vehicle==='boat'?85:110;if(keys.has('shift'))speed*=1.45;state.x=clamp(state.x+wx*speed*dt,-W/2+20,W/2-20);state.z=clamp(state.z+wz*speed*dt,-H/2+20,H/2-20);state.angle=Math.atan2(wx,wz);state.speed=moving?speed/22:0}else state.speed*=.88;if(state.vehicle==='foot')player.position.set(state.x,.05,state.z);else if(vehicleVisual)vehicleVisual.position.set(state.x,.1,state.z);if(player)player.rotation.y=state.angle;if(vehicleVisual)vehicleVisual.rotation.y=state.angle;
    if(moving&&state.vehicle==='foot')player.userData.legs.rotation.x=Math.sin(state.time*8)*.25;
  }

  function updateWeather(dt){const cycle=(state.time*.012)%1;const night=cycle>.7||cycle<.14;sun.intensity=night?0.25:3.2;hemi.intensity=night?.45:1.35;scene.background=new THREE.Color(night?0x071421:0x9fc4c2);scene.fog.color.set(night?0x071421:0xa8bdba);sun.color.set(night?0x7ea1ce:0xfff1cb);$('#districtName').nextElementSibling?.removeAttribute('title');}

  function updateTraffic(dt){for(const v of traffic){if(v.userData.dir>0)v.position.x+=v.userData.speed*dt;else v.position.x-=v.userData.speed*dt;if(v.position.x>W/2)v.position.x=-W/2;if(v.position.x<-W/2)v.position.x=W/2}}
  function updateCamera(dt){const distance=state.vehicle==='foot'?13:22,height=state.vehicle==='foot'?8:10;const target=new THREE.Vector3(state.x,2.5,state.z);const desired=new THREE.Vector3(state.x-Math.sin(state.yaw)*distance, height, state.z-Math.cos(state.yaw)*distance);camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target);}

  function drawMini(){const w=mini.width,h=mini.height;mctx.clearRect(0,0,w,h);mctx.fillStyle='#4d6658';mctx.fillRect(0,0,w,h);mctx.fillStyle='#30383a';for(let x=0;x<W;x+=GRID)mctx.fillRect((x+W/2)/W*w,0,ROAD/W*w,h);for(let z=0;z<H;z+=GRID)mctx.fillRect(0,(z+H/2)/H*h,w,ROAD/H*h);mctx.fillStyle='#2a7d88';mctx.fillRect(w-16,0,16,h);for(const b of buildings)mctx.fillStyle='rgba(238,220,180,.7)',mctx.fillRect((b.mesh.position.x+W/2)/W*w,(b.mesh.position.z+H/2)/H*h,3,3);if(state.active){const g=state.active.points[state.active.step];mctx.fillStyle='#ff875e';mctx.beginPath();mctx.arc((g.x+W/2)/W*w,(g.z+H/2)/H*h,4,0,7);mctx.fill()}mctx.fillStyle='#e2f477';mctx.beginPath();mctx.arc((state.x+W/2)/W*w,(state.z+H/2)/H*h,5,0,7);mctx.fill()}

  let last=performance.now();
  function frame(now){const dt=Math.min(.04,(now-last)/1000);last=now;state.time+=dt;if(!state.paused&&$('#modal').classList.contains('hidden')){updateMovement(dt);updateTraffic(dt);if(state.active){const g=state.active.points[state.active.step];if(marker){marker.position.set(g.x,0,g.z);marker.rotation.y+=dt;ringPulse(marker)}if(Math.hypot(g.x-state.x,g.z-state.z)<16)completeMission();if(state.active?.remaining){state.active.remaining-=dt;if(state.active.remaining<=0){state.active=null;drawMissionCard();toast('TIME IS UP • JOB FAILED')}}}}
    for(let i=0;i<pedestrians.length;i++){const p=pedestrians[i];p.position.x+=Math.sin(state.time*.35+p.userData.phase)*dt*2;p.position.z+=Math.cos(state.time*.28+p.userData.phase)*dt*2;p.rotation.y=Math.atan2(Math.cos(state.time*.28+p.userData.phase),Math.sin(state.time*.35+p.userData.phase))}
    updateWeather(dt);updateCamera(dt);state.near=nearestInteraction();updateUI();drawMini();renderer.render(scene,camera);requestAnimationFrame(frame)}
  function ringPulse(m){m.children[0].scale.setScalar(1+Math.sin(state.time*4)*.12)}

  function showPause(){state.paused=true;$('#modalContent').innerHTML=`<div class="modal-kicker">NEON COAST • PAUSED</div><h1>Your city. Your call.</h1><p class="modal-intro">Six districts, two locals, a living 3D coastline.</p><div class="pause-actions"><button data-open="story">✦ &nbsp;Continue the story</button><button data-open="jobs">↗ &nbsp;Browse local jobs</button><button data-open="free">◉ &nbsp;Free roam</button></div><div class="mission-tabs" style="margin-top:14px"><button data-quality="Low">LOW</button><button data-quality="Medium">MEDIUM</button><button data-quality="High" class="active">HIGH</button><button data-quality="Ultra">ULTRA</button></div>`;$('#modal').classList.remove('hidden')}
  function showStory(){$('#modalContent').innerHTML=`<div class="modal-kicker">A NEON COAST STORY • CHAPTER ${state.story+1}</div><h1>${['The city is listening','The quiet favor','A familiar face','The long weekend','High tide','Coastline forever'][state.story%6]}</h1><p class="modal-intro">Old roads are reopening and the coast is changing. Make this chapter count.</p><div class="pause-actions"><button data-story-start="1">BEGIN CHAPTER →</button><button data-open="jobs">Free roam instead</button></div>`;$('#modal').classList.remove('hidden')}
  function setQuality(q){state.quality=q;const ratios={Low:.7,Medium:1,High:1.5,Ultra:2};renderer.setPixelRatio(Math.min(ratios[q]*(devicePixelRatio||1),2));renderer.shadowMap.enabled=q!=='Low';sun.shadow.mapSize.set(q==='Ultra'?2048:q==='High'?1024:512,q==='Ultra'?2048:q==='High'?1024:512);toast(`GRAPHICS • ${q.toUpperCase()}`)}

  buildWorld();makePlayer();makeMarker();createDistrictUI();drawMissionCard();updateUI();

  document.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();if(key==='escape'){if(!$('#modal').classList.contains('hidden')){$('#modal').classList.add('hidden');state.paused=false}else showPause();return}if(key==='tab'){e.preventDefault();switchCrew();return}if(key==='f'||key===' '){interaction();return}keys.add(key)});
  document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
  $('#districts').addEventListener('click',e=>{const b=e.target.closest('[data-district]');if(b)setDistrict(Number(b.dataset.district))});
  $('#crewSwitch').addEventListener('click',e=>{const b=e.target.closest('[data-crew]');if(b){state.character=Number(b.dataset.crew);makePlayer();createDistrictUI();toast(`${crew[state.character].name.toUpperCase()} IS ON THE MOVE`)}});
  $('#browseJobs').addEventListener('click',()=>openMissions());$('#missionToggle').addEventListener('click',()=>openMissions());$('#pauseBtn').addEventListener('click',showPause);$('#closeModal')?.addEventListener('click',()=>{$('#modal').classList.add('hidden');state.paused=false});
  $('#modalContent').addEventListener('click',e=>{const tab=e.target.closest('[data-tab]');if(tab){openMissions(tab.dataset.tab);return}const start=e.target.closest('[data-start]');if(start){startMission(start.dataset.start);return}const open=e.target.closest('[data-open]');if(open){if(open.dataset.open==='story')showStory();else if(open.dataset.open==='jobs'){state.paused=false;openMissions()}else{$('#modal').classList.add('hidden');state.paused=false;toast('FREE ROAM • MAKE YOUR OWN WAY')}return}const quality=e.target.closest('[data-quality]');if(quality)setQuality(quality.dataset.quality);if(e.target.closest('[data-story-start]')){const storyJobs=allMissions.filter(m=>m.type==='STORY');const m=storyJobs[state.story%storyJobs.length];state.story++;startMission(m.id)}});
  document.querySelectorAll('.vehicle-btn').forEach(b=>b.addEventListener('click',()=>{const v=b.dataset.vehicle;if(v==='foot'){if(state.vehicle!=='foot'){state.vehicle='foot';if(vehicleVisual){scene.remove(vehicleVisual);vehicleVisual=null}}}else{state.vehicle=v;if(!vehicleVisual)vehicleVisual=makeVehicle(v,state.x,state.z,crew[state.character].color,false)}updateUI();toast(v==='foot'?'BACK ON FOOT':`${v.toUpperCase()} READY`) }));
  document.querySelectorAll('[data-dir]').forEach(button=>{const d=button.dataset.dir;const down=e=>{e.preventDefault();keys.add(d)};const up=e=>{e.preventDefault();keys.delete(d)};button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('pointerleave',up)});$('#touchAction').addEventListener('pointerdown',e=>{e.preventDefault();interaction()});

  let drag=false,lastX=0;canvas.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX});canvas.addEventListener('pointermove',e=>{if(drag&&e.pointerType==='touch'){const dx=e.clientX-lastX;state.yaw-=dx*.008;lastX=e.clientX}});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
  canvas.addEventListener('mousemove',e=>{if(e.buttons===2){const dx=e.movementX||0;state.yaw-=dx*.006}});canvas.addEventListener('contextmenu',e=>e.preventDefault());

  window.neonCoast={districts,missions:allMissions,save,setQuality};
  requestAnimationFrame(frame);
})();
