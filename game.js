(() => {
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  const mini = document.getElementById('minimap');
  const mctx = mini.getContext('2d');
  const $ = (s) => document.querySelector(s);
  const districts = [
    {name:'Sunset Harbor',short:'HARBOR',theme:'harbor',colors:['#173c3d','#287774','#d9a85d'],accent:'#f2b66f',blurb:'Salt air, old money, fast boats.'},
    {name:'Mirage Strip',short:'MIRAGE',theme:'strip',colors:['#574039','#9e6048','#f1be70'],accent:'#ff8d70',blurb:'Bright lights, long nights.'},
    {name:'Palm Heights',short:'HEIGHTS',theme:'heights',colors:['#284539','#56845b','#b6c778'],accent:'#bce77b',blurb:'Quiet streets above the noise.'},
    {name:'Old Quarter',short:'QUARTER',theme:'old',colors:['#46403a','#877157','#d1b386'],accent:'#e5c27c',blurb:'Every corner has a story.'},
    {name:'Neon Downtown',short:'DOWNTOWN',theme:'neon',colors:['#292f43','#52617b','#e07986'],accent:'#c9a8ff',blurb:'The city never clocks out.'},
    {name:'Cypress Bay',short:'CYPRESS',theme:'bay',colors:['#244b48','#3c7970','#b3c388'],accent:'#8de1c7',blurb:'Where the coast goes wild.'}
  ];
  const crew = [{name:'Rae Vega',role:'THE DRIVER',icon:'✦',color:'#ffb071'},{name:'Jules Park',role:'THE SCOUT',icon:'◈',color:'#89d4c2'}];
  const palettes = [
    {land:'#587b69',road:'#414b49',side:'#c6b995',building:['#c8ae87','#d8c59d','#a6a27d','#b7c8b3'],water:'#286e73'},
    {land:'#9e735b',road:'#4b4547',side:'#e0bd88',building:['#d49c6f','#c77c61','#c3ae8a','#8e6e64'],water:'#417983'},
    {land:'#628064',road:'#454e47',side:'#c7c193',building:['#cfc29a','#9eaf8c','#dcceab','#81997c'],water:'#4a827b'},
    {land:'#827762',road:'#484846',side:'#d1bea0',building:['#c5ad8c','#a79078','#d1c3a4','#9a9c84'],water:'#4a7776'},
    {land:'#535c70',road:'#343b48',side:'#a5a7a4',building:['#68758a','#a67678','#667b82','#c0a183'],water:'#3d6575'},
    {land:'#4d796c',road:'#414b49',side:'#c5c59b',building:['#b5bd91','#8cae9c','#cdbb8b','#92a77a'],water:'#287776'}
  ];
  const W=1800,H=1350, ROAD=146, GRID=360;
  const state={district:0,character:0,x:W/2,y:H/2,angle:0,vehicle:'foot',cash:2450,rep:12,heat:0,active:null,missionCount:0,completed:new Set(),paused:false,near:null,time:0,toastTimer:0,story:0};
  try { const saved=JSON.parse(localStorage.getItem('neon-coast-save')||'{}'); if(saved.cash)state.cash=saved.cash; if(saved.rep)state.rep=saved.rep; if(saved.completed)state.completed=new Set(saved.completed); } catch {}
  const keys=new Set(); let width=innerWidth,height=innerHeight,dpr=1;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const rand=(seed)=>{let x=Math.sin(seed*127.1+311.7)*43758.5453;return x-Math.floor(x)};
  const current=()=>districts[state.district];
  function resize(){dpr=Math.min(devicePixelRatio||1,2);width=innerWidth;height=innerHeight;canvas.width=Math.floor(width*dpr);canvas.height=Math.floor(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
  addEventListener('resize',resize);resize();
  function makeMission(id,d){
    const verbs=['Midnight run','The long way home','Loose ends','Golden hour','Coast to coast','One last favor','Fast friends','No questions asked','The scenic route','After the rain'];
    const types=['DELIVERY','TIME TRIAL','PICKUP','SCOUTING','STORY'];
    const type=id%13===0?'STORY':types[(id+d*2)%4];
    const num=id+1, reward=180+((id*67+d*43)%560);
    const targets=[{x:W*.19,y:H*.28},{x:W*.78,y:H*.25},{x:W*.28,y:H*.76},{x:W*.76,y:H*.75},{x:W*.51,y:H*.47},{x:W*.52,y:H*.17}];
    const target=targets[(id+d*3)%targets.length];
    return {id:`${d}-${id}`,number:num,title:`${verbs[(id+d)%verbs.length]} ${String(num).padStart(2,'0')}`,type,reward,rep:1+(id%3),target,description:['A package needs to cross town. Keep it clean and keep it moving.','Meet a contact at the marker. The clock is already running.','Someone left a thing somewhere. Bring it back in one piece.','Take the scenic route and check in at the glowing marker.'][((id+d)%4)]};
  }
  const allMissions=districts.map((_,d)=>Array.from({length:25},(_,i)=>makeMission(i,d))).flat();
  const npcs=[]; const vehicles=[]; const buildings=[];
  function buildDistrict(d){
    npcs.length=0;vehicles.length=0;buildings.length=0;
    for(let i=0;i<17;i++){
      const x=100+rand(i+9+d*91)*(W-200),y=100+rand(i+42+d*73)*(H-200);
      if(Math.abs((x%GRID)-GRID/2)<100||Math.abs((y%GRID)-GRID/2)<100)continue;
      npcs.push({x,y,phase:rand(i+17)*6.28,shirt:['#f0a278','#a7d6bf','#d3c47c','#b6a1df'][i%4],skin:['#d9aa87','#a76e54','#e7c39d'][i%3]});
    }
    const types=['MARKET','DINER','GARAGE','ARCADE','MARINA','STUDIO'];
    for(let i=0;i<11;i++){
      const col=1+Math.floor(rand(i+100+d*10)*3),row=1+Math.floor(rand(i+200+d*11)*2);
      buildings.push({x:col*GRID+35+rand(i+28)*115,y:row*GRID+35+rand(i+48)*115,type:types[(i+d)%types.length],name:types[(i+d)%types.length]});
    }
    for(let i=0;i<13;i++){
      const type=['car','car','bike','boat'][i%4];
      vehicles.push({x:100+rand(i+310+d*23)*(W-200),y:100+rand(i+511+d*13)*(H-200),type,color:['#e8755d','#d5d4bd','#66a8a0','#d3aa5e','#8b8fc1'][i%5],angle:rand(i+900)*6.28,occupied:false});
    }
  }
  buildDistrict(0);
  function save(){localStorage.setItem('neon-coast-save',JSON.stringify({cash:state.cash,rep:state.rep,completed:[...state.completed]}))}
  function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');state.toastTimer=2.2}
  function createDistrictUI(){
    $('#districts').innerHTML=districts.map((d,i)=>`<button class="district-btn ${i===state.district?'active':''}" data-district="${i}"><span class="district-swatch" style="background:${d.accent}"></span><strong>${d.name}</strong><small>${String(i+1).padStart(2,'0')} / COAST</small></button>`).join('');
    $('#crewSwitch').innerHTML=crew.map((c,i)=>`<button class="crew-btn ${i===state.character?'active':''}" data-crew="${i}"><span class="avatar" style="background:${c.color}">${c.icon}</span><span><b>${c.name}</b><small>${c.role}</small></span></button>`).join('');
  }
  function setDistrict(i){if(i===state.district)return;state.district=i;state.x=W/2;state.y=H/2;state.vehicle='foot';state.active=null;buildDistrict(i);updateUI();drawMissionCard();toast(`${current().name.toUpperCase()} • DISTRICT LOADED`)}
  function switchCrew(){state.character=(state.character+1)%crew.length;createDistrictUI();toast(`${crew[state.character].name.toUpperCase()} IS ON THE MOVE`)}
  function drawMissionCard(){const empty=$('#activeMission'),progress=$('#missionProgress');if(!state.active){empty.classList.remove('hidden');progress.classList.add('hidden');return}empty.classList.add('hidden');progress.classList.remove('hidden');$('#missionType').textContent=state.active.mission.type;$('#missionTitle').textContent=state.active.mission.title;$('#missionObjective').textContent=state.active.objective;updateMissionProgress()}
  function updateMissionProgress(){if(!state.active)return;const m=state.active;$('#missionTimer').textContent=m.mission.type==='TIME TRIAL'?formatTime(m.remaining):`${m.step+1} / ${m.points.length}`;$('#progressBar').style.width=`${Math.min(100,m.step/m.points.length*100)}%`}
  function formatTime(s){const n=Math.max(0,Math.ceil(s));return`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`}
  function updateUI(){$('#districtName').textContent=current().name.toUpperCase();$('#cash').textContent='$'+state.cash.toLocaleString();$('#rep').textContent=String(state.rep).padStart(3,'0');$('#speed').textContent=String(Math.round(Math.abs(state.speed||0)*22)).padStart(2,'0');document.querySelectorAll('.vehicle-btn').forEach(b=>b.classList.toggle('active',b.dataset.vehicle===state.vehicle));$('#hintText').textContent=state.near?state.near.label:(state.vehicle==='foot'?'Explore the city':'Cruise the coast');}
  function openMissions(tab='ALL'){
    const available=allMissions.filter(m=>m.id.startsWith(`${state.district}-`));
    const filtered=tab==='ALL'?available:available.filter(m=>m.type===tab);
    const tabs=['ALL','DELIVERY','TIME TRIAL','PICKUP','SCOUTING','STORY'];
    $('#modalContent').innerHTML=`<div class="modal-kicker">DISTRICT ${String(state.district+1).padStart(2,'0')} • ${current().name.toUpperCase()}</div><h1>Make a little noise.</h1><p class="modal-intro">25 jobs per district. 150 ways to become a local legend. Take the work you want — the city is yours either way.</p><div class="mission-tabs">${tabs.map(t=>`<button data-tab="${t}" class="${tab===t?'active':''}">${t}</button>`).join('')}</div><div class="job-list">${filtered.map(m=>`<article class="job-row"><div class="job-number">${String(m.number).padStart(2,'0')}</div><div><h3>${m.title}</h3><p>${m.type} · ${m.description}</p></div><div class="job-reward">$${m.reward}<button data-start="${m.id}">TAKE JOB</button></div></article>`).join('')}</div>`;
    $('#modal').classList.remove('hidden');
  }
  function startMission(id){const m=allMissions.find(x=>x.id===id);if(!m)return;if(state.active){toast('FINISH YOUR CURRENT JOB FIRST');return}const points=[m.target];if(m.type==='TIME TRIAL')points.unshift({x:W*.22,y:H*.76});state.active={mission:m,points,step:0,remaining:105,objective:m.type==='STORY'?'Meet your contact at the marker.':'Reach the glowing marker.'};$('#modal').classList.add('hidden');drawMissionCard();toast(`JOB ACCEPTED • ${m.title.toUpperCase()}`)}
  function completeMission(){const m=state.active.mission;state.cash+=m.reward;state.rep+=m.rep;state.completed.add(m.id);state.missionCount++;state.active=null;state.heat=Math.min(5,state.heat+1);save();drawMissionCard();updateUI();toast(`JOB COMPLETE • +$${m.reward} • +${m.rep} REP`)}
  function interaction(){if(state.near?.kind==='vehicle'){const v=state.near.item;state.vehicle=v.type;v.occupied=true;state.x=v.x;state.y=v.y;toast(`HOPPED IN THE ${v.type.toUpperCase()}`);return}if(state.vehicle!=='foot'){state.vehicle='foot';toast('PARKED UP — BACK ON FOOT');updateUI();return}if(state.near?.kind==='building'){const b=state.near.item;const actions={MARKET:['Quick snack','$35'],DINER:['House special','$24'],GARAGE:['Tune-up','$80'],ARCADE:['One more round','$10'],MARINA:['Rent a skiff','$120'],STUDIO:['Fresh look','$50']};const [name,cost]=actions[b.type]||['Take a breather','$0'];const amount=Number(cost.replace(/\D/g,''));if(state.cash>=amount){state.cash-=amount;if(b.type==='MARINA')state.vehicle='boat';if(b.type==='GARAGE')state.vehicle='car';if(b.type==='DINER'||b.type==='MARKET')state.heat=Math.max(0,state.heat-1);updateUI();save();toast(`${name.toUpperCase()} • ${cost}`)}else toast('NOT ENOUGH CASH FOR THAT')}else if(state.near?.kind==='mission')startMission(state.near.item.id);else toast('NOTHING TO INTERACT WITH HERE')}
  function nearestInteraction(){let best=null,dist=100;for(const v of vehicles){if(v.occupied)continue;const d=Math.hypot(v.x-state.x,v.y-state.y);if(d<dist){dist=d;best={kind:'vehicle',item:v,label:`F • Ride ${v.type}`}}}for(const b of buildings){const d=Math.hypot(b.x-state.x,b.y-state.y);if(d<dist){dist=d;best={kind:'building',item:b,label:`F • ${b.type.toLowerCase()}`}}}if(!state.active){const m=allMissions.find(x=>x.id.startsWith(`${state.district}-`)&&!state.completed.has(x.id));if(m){const d=Math.hypot(W*.5-state.x,H*.5-state.y);if(d<dist){dist=d;best={kind:'mission',item:m,label:'F • Browse local jobs'}}}}return best}
  function drawWorld(){
    const scale=Math.min(width/1050,height/650,1.3);const camX=clamp(state.x-width/(2*scale),0,W-width/scale),camY=clamp(state.y-height/(2*scale),0,H-height/scale);ctx.setTransform(dpr*scale,0,0,dpr*scale,-camX*dpr*scale,-camY*dpr*scale);const p=palettes[state.district];
    ctx.fillStyle=p.land;ctx.fillRect(0,0,W,H);
    // subtle ground texture
    for(let i=0;i<65;i++){const x=rand(i+77+state.district*100)*W,y=rand(i+41+state.district*113)*H;ctx.fillStyle=i%2?'rgba(234,221,174,.045)':'rgba(13,36,32,.08)';ctx.beginPath();ctx.ellipse(x,y,25+rand(i+2)*45,8+rand(i+4)*14,rand(i+5)*3,0,Math.PI*2);ctx.fill()}
    // coast water on the eastern edge / bayside
    ctx.fillStyle=p.water;ctx.fillRect(W-155,0,155,H);for(let y=18;y<H;y+=31){ctx.strokeStyle='rgba(200,237,221,.16)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(W-140,y);ctx.quadraticCurveTo(W-70,y+8,W-10,y-2);ctx.stroke()}
    // parks
    for(let y=0;y<H;y+=GRID)for(let x=0;x<W;x+=GRID){if(rand(x+y+state.district*22)>.78){ctx.fillStyle='rgba(150,190,115,.26)';ctx.beginPath();ctx.roundRect(x+ROAD+23,y+ROAD+23,GRID-ROAD-45,GRID-ROAD-45,16);ctx.fill();for(let t=0;t<5;t++){const tx=x+ROAD+45+rand(t+x)*135,ty=y+ROAD+43+rand(t+y)*135;tree(tx,ty,scale)}}}
    // grid roads
    for(let x=0;x<W;x+=GRID){ctx.fillStyle=p.side;ctx.fillRect(x-4,0,ROAD+8,H);ctx.fillStyle=p.road;ctx.fillRect(x,0,ROAD,H);ctx.strokeStyle='rgba(255,230,174,.48)';ctx.lineWidth=2;ctx.setLineDash([17,18]);ctx.beginPath();ctx.moveTo(x+ROAD/2,0);ctx.lineTo(x+ROAD/2,H);ctx.stroke();ctx.setLineDash([])}
    for(let y=0;y<H;y+=GRID){ctx.fillStyle=p.side;ctx.fillRect(0,y-4,W,ROAD+8);ctx.fillStyle=p.road;ctx.fillRect(0,y,W,ROAD);ctx.strokeStyle='rgba(255,230,174,.45)';ctx.lineWidth=2;ctx.setLineDash([17,18]);ctx.beginPath();ctx.moveTo(0,y+ROAD/2);ctx.lineTo(W,y+ROAD/2);ctx.stroke();ctx.setLineDash([])}
    // blocks/buildings, kept clear from streets
    let bidx=0;for(let y=0;y<H;y+=GRID)for(let x=0;x<W;x+=GRID){const bx=x+ROAD+19,by=y+ROAD+17,bw=GRID-ROAD-38,bh=GRID-ROAD-36;if(bx>W-190)continue;if(rand(x+y+state.district*49)>.76){bidx++;building(bx+12,by+10,bw*.82,bh*.79,p.building[bidx%p.building.length],bidx)}else{building(bx+6,by+8,bw*.47,bh*.76,p.building[bidx%p.building.length],bidx);building(bx+bw*.52,by+16,bw*.42,bh*.69,p.building[(bidx+2)%p.building.length],bidx+1);bidx+=2}}
    // distinct district landmarks
    drawLandmark(p);
    // street props
    for(let x=ROAD/2;x<W;x+=GRID)for(let y=ROAD/2;y<H;y+=GRID){ctx.fillStyle='#efe6c1';ctx.fillRect(x-2,y-2,4,4);ctx.fillStyle='rgba(240,232,193,.5)';ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fill()}
    // vehicles and people
    for(const v of vehicles)drawVehicle(v,false);
    for(const n of npcs)drawPerson(n.x+Math.sin(state.time+n.phase)*5,n.y+Math.cos(state.time+n.phase)*4,n.shirt,n.skin,false);
    // mission goal marker
    if(state.active){const g=state.active.points[state.active.step];marker(g.x,g.y,'JOB')}
    // player / ridden vehicle
    if(state.vehicle==='foot')drawPerson(state.x,state.y,crew[state.character].color,crew[state.character].color,true);else drawVehicle({x:state.x,y:state.y,type:state.vehicle,color:crew[state.character].color,angle:state.angle},true);
    state.near=nearestInteraction();updateUI();drawMini();
  }
  function building(x,y,w,h,color,id){ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(x+5,y+7,w,h);ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,7);ctx.fill();ctx.fillStyle='rgba(255,245,219,.21)';ctx.fillRect(x+5,y+5,w-10,5);ctx.fillStyle='rgba(33,45,43,.34)';for(let wx=x+12;wx<x+w-9;wx+=18)for(let wy=y+17;wy<y+h-7;wy+=19)ctx.fillRect(wx,wy,5,7);ctx.fillStyle='rgba(250,229,169,.9)';ctx.font='7px monospace';ctx.fillText(['MOTEL','PALM','CAFE','STUDIO','SHOP'][id%5],x+8,y+h-8)}
  function tree(x,y,s){ctx.fillStyle='rgba(17,35,28,.32)';ctx.beginPath();ctx.ellipse(x+3,y+7,11,6,0,0,6.3);ctx.fill();ctx.fillStyle=['#335e4b','#45735a','#6e8958'][Math.floor((x+y)%3)];ctx.beginPath();ctx.arc(x,y,8,0,7);ctx.fill();ctx.fillStyle='rgba(213,225,164,.23)';ctx.beginPath();ctx.arc(x-3,y-3,3,0,7);ctx.fill()}
  function drawLandmark(p){const x=W*.51,y=H*.49;ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(x,y+24,110,66,0,0,7);ctx.fill();if(state.district===0){ctx.fillStyle='#d5bc8e';ctx.fillRect(W-190,100,35,400);ctx.fillStyle='#f7d58d';ctx.beginPath();ctx.arc(W-174,180,48,0,7);ctx.fill();ctx.fillStyle='#315d56';ctx.fillRect(W-166,140,8,80);ctx.fillRect(W-190,176,40,8)}else if(state.district===1){ctx.fillStyle='#593d50';ctx.beginPath();ctx.roundRect(x-85,y-45,170,90,16);ctx.fill();for(let i=0;i<5;i++){ctx.fillStyle=['#ff7770','#ffc75e','#a88cff'][i%3];ctx.fillRect(x-65+i*29,y-18,15,28)}ctx.fillStyle='#fae1a1';ctx.font='bold 14px monospace';ctx.fillText('MIRAGE',x-39,y+6)}else if(state.district===2){ctx.fillStyle='#d7d1b4';ctx.beginPath();ctx.arc(x,y,55,0,7);ctx.fill();ctx.fillStyle='#42715e';ctx.fillRect(x-8,y-48,16,96);ctx.fillRect(x-48,y-8,96,16)}else if(state.district===3){ctx.fillStyle='#c9a578';ctx.beginPath();ctx.moveTo(x-72,y+42);ctx.lineTo(x-72,y-10);ctx.lineTo(x,y-62);ctx.lineTo(x+72,y-10);ctx.lineTo(x+72,y+42);ctx.closePath();ctx.fill();ctx.fillStyle='#684f41';ctx.fillRect(x-25,y+3,50,39)}else if(state.district===4){ctx.fillStyle='#d27b85';ctx.fillRect(x-45,y-105,90,210);ctx.fillStyle='#f4bf81';ctx.fillRect(x-36,y-84,72,8);ctx.fillStyle='#aec4d5';for(let yy=y-63;yy<y+91;yy+=19)ctx.fillRect(x-31,yy,62,7)}else{ctx.fillStyle='#7fa18b';ctx.beginPath();ctx.ellipse(x,y,99,42,0,0,7);ctx.fill();for(let i=0;i<5;i++)tree(x-55+i*27,y-5+(i%2)*18,1)}}
  function drawPerson(x,y,shirt,skin,isPlayer){ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(x,y+9,isPlayer?11:8,5,0,0,7);ctx.fill();ctx.fillStyle='#293331';ctx.beginPath();ctx.arc(x,y+3,isPlayer?8:6,0,7);ctx.fill();ctx.fillStyle=shirt;ctx.beginPath();ctx.roundRect(x-(isPlayer?7:5),y-6,isPlayer?14:10,14,4);ctx.fill();ctx.fillStyle=skin;ctx.beginPath();ctx.arc(x,y-9,isPlayer?5:4,0,7);ctx.fill();if(isPlayer){ctx.fillStyle='#f8f2d8';ctx.beginPath();ctx.arc(x,y-11,1.6,0,7);ctx.fill();ctx.strokeStyle='rgba(216,243,106,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,15+Math.sin(state.time*4)*1.5,0,7);ctx.stroke()}}
  function drawVehicle(v,player){ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.angle||0);const sx=v.type==='bike'?8:v.type==='boat'?21:18,sy=v.type==='bike'?14:v.type==='boat'?8:11;ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(3,5,sx+3,sy+4,0,0,7);ctx.fill();ctx.fillStyle='#252b2b';if(v.type==='boat'){ctx.fillStyle=v.color;ctx.beginPath();ctx.moveTo(-sx,-sy);ctx.lineTo(sx-3,-sy);ctx.lineTo(sx+5,0);ctx.lineTo(sx-3,sy);ctx.lineTo(-sx,sy);ctx.closePath();ctx.fill();ctx.fillStyle='#d9e3ce';ctx.fillRect(-3,-4,9,8)}else if(v.type==='bike'){ctx.strokeStyle='#202727';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-sy+2,4,0,7);ctx.arc(0,sy-2,4,0,7);ctx.stroke();ctx.strokeStyle=v.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-sy+2);ctx.lineTo(1,0);ctx.lineTo(0,sy-2);ctx.stroke()}else{ctx.fillStyle='#242b2a';ctx.fillRect(-sx,-sy,sx*2,sy*2);ctx.fillStyle=v.color;ctx.beginPath();ctx.roundRect(-sx+2,-sy+1,sx*2-4,sy*2-2,4);ctx.fill();ctx.fillStyle='rgba(208,236,226,.8)';ctx.fillRect(-sx+5,-sy+2,sx*2-10,4);ctx.fillRect(-sx+5,sy-6,sx*2-10,3);ctx.fillStyle='#fff0c1';ctx.fillRect(sx-3,-sy+2,3,3);ctx.fillRect(sx-3,sy-5,3,3)}if(player){ctx.strokeStyle='rgba(216,243,106,.45)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,25,0,7);ctx.stroke()}ctx.restore()}
  function marker(x,y,label){const pulse=1+Math.sin(state.time*4)*.13;ctx.strokeStyle='rgba(216,243,106,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,25*pulse,0,7);ctx.stroke();ctx.fillStyle='rgba(216,243,106,.13)';ctx.beginPath();ctx.arc(x,y,19,0,7);ctx.fill();ctx.fillStyle='#e3f67c';ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText(label,x,y-33);ctx.textAlign='left'}
  function drawMini(){const w=mini.width,h=mini.height;mctx.clearRect(0,0,w,h);mctx.fillStyle=palettes[state.district].land;mctx.fillRect(0,0,w,h);mctx.fillStyle=palettes[state.district].water;mctx.fillRect(w-16,0,16,h);mctx.fillStyle=palettes[state.district].road;for(let x=0;x<W;x+=GRID)mctx.fillRect(x/W*w,0,ROAD/W*w,h);for(let y=0;y<H;y+=GRID)mctx.fillRect(0,y/H*h,w,ROAD/H*h);for(const b of buildings){mctx.fillStyle='rgba(228,215,180,.55)';mctx.fillRect(b.x/W*w,b.y/H*h,3,3)}mctx.fillStyle='#e2f477';mctx.beginPath();mctx.arc(state.x/W*w,state.y/H*h,4,0,7);mctx.fill();mctx.strokeStyle='rgba(226,244,119,.75)';mctx.beginPath();mctx.arc(state.x/W*w,state.y/H*h,8,0,7);mctx.stroke();if(state.active){const g=state.active.points[state.active.step];mctx.fillStyle='#ff8d70';mctx.beginPath();mctx.arc(g.x/W*w,g.y/H*h,3,0,7);mctx.fill()}}
  function update(dt){state.time+=dt;if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)$('#toast').classList.remove('show')}const modalOpen=!$('#modal').classList.contains('hidden');if(state.paused||modalOpen)return;
    let dx=0,dy=0;if(keys.has('w')||keys.has('arrowup')||keys.has('up'))dy--;if(keys.has('s')||keys.has('arrowdown')||keys.has('down'))dy++;if(keys.has('a')||keys.has('arrowleft')||keys.has('left'))dx--;if(keys.has('d')||keys.has('arrowright')||keys.has('right'))dx++;
    const moving=dx||dy;let speed=state.vehicle==='foot'?165:state.vehicle==='bike'?300:state.vehicle==='boat'?235:255;if(keys.has('shift'))speed*=1.35;if(moving){const len=Math.hypot(dx,dy);dx/=len;dy/=len;state.angle=Math.atan2(dy,dx)+Math.PI/2;state.x=clamp(state.x+dx*speed*dt,25,W-25);state.y=clamp(state.y+dy*speed*dt,25,H-25)}state.speed=moving?speed/22:0;
    if(state.active){if(state.active.mission.type==='TIME TRIAL'){state.active.remaining-=dt;if(state.active.remaining<=0){state.active=null;drawMissionCard();toast('TIME IS UP • JOB FAILED')}}if(state.active){const g=state.active.points[state.active.step];if(Math.hypot(g.x-state.x,g.y-state.y)<48){state.active.step++;if(state.active.step>=state.active.points.length)completeMission();else{state.active.objective='Next stop: the marker across town.';toast('CHECKPOINT CLEARED');updateMissionProgress()}}}}
    state.near=nearestInteraction();updateUI();
  }
  let last=performance.now();function frame(now){const dt=Math.min(.04,(now-last)/1000);last=now;update(dt);drawWorld();requestAnimationFrame(frame)}requestAnimationFrame(frame);
  function showPause(){state.paused=true;$('#modalContent').innerHTML=`<div class="modal-kicker">NEON COAST • PAUSED</div><h1>Your city. Your call.</h1><p class="modal-intro">Six districts, two locals, a whole lot of coastline. Pick a thread and see where it leads.</p><div class="pause-actions"><button data-open="story">✦ &nbsp;Continue the story</button><button data-open="jobs">↗ &nbsp;Browse local jobs</button><button data-open="free">◉ &nbsp;Free roam</button></div><p class="modal-intro" style="margin-top:14px">WASD / arrows to move · Shift to sprint · F to interact · Tab to switch crew</p>`;$('#modal').classList.remove('hidden')}
  function showStory(){const chapter=state.story+1;$('#modalContent').innerHTML=`<div class="modal-kicker">A NEON COAST STORY • CHAPTER ${String(chapter).padStart(2,'0')}</div><h1>${['The city is listening','The quiet favor','A familiar face','The long weekend','High tide','Coastline forever'][state.story%6]}</h1><p class="modal-intro">${['Rae and Jules came back to a city that got bigger while they were gone. One small delivery might be a good place to start.','A friend needs a hand before sundown. Nothing complicated. Probably.','Old connections start to surface around the harbor. Find out who still remembers you.','The crew takes a breather. A little drive might clear the air.','A storm is rolling in and the docks are buzzing. Get across town before the rain.','Every road bends back toward the coast. Make this one count.'][state.story%6]}</p><div class="pause-actions"><button data-story-start="1">BEGIN CHAPTER →</button><button data-open="jobs">Free roam instead</button></div>`;$('#modal').classList.remove('hidden')}
  function storyStart(){const storyJobs=allMissions.filter(m=>m.type==='STORY');const m=storyJobs[state.story%storyJobs.length];state.story++;$('#modal').classList.add('hidden');state.paused=false;startMission(m.id)}
  createDistrictUI();drawMissionCard();updateUI();
  document.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();if(key==='escape'){if(!$('#modal').classList.contains('hidden')){$('#modal').classList.add('hidden');state.paused=false}else showPause();return}if(key==='tab'){e.preventDefault();switchCrew();return}if(key==='f'||key===' '){interaction();return}keys.add(key)});
  document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  document.querySelectorAll('.vehicle-btn').forEach(button=>button.addEventListener('click',()=>{const v=button.dataset.vehicle;if(v==='foot'&&state.vehicle!=='foot'){state.vehicle='foot';toast('BACK ON FOOT')}else if(v!=='foot'){state.vehicle=v;toast(`${v.toUpperCase()} READY — F TO PARK`)}updateUI()}));
  $('#districts').addEventListener('click',e=>{const b=e.target.closest('[data-district]');if(b)setDistrict(Number(b.dataset.district))});
  $('#crewSwitch').addEventListener('click',e=>{const b=e.target.closest('[data-crew]');if(b){state.character=Number(b.dataset.crew);createDistrictUI();toast(`${crew[state.character].name.toUpperCase()} IS ON THE MOVE`)}});
  $('#browseJobs').addEventListener('click',()=>openMissions());$('#missionToggle').addEventListener('click',()=>openMissions());$('#pauseBtn').addEventListener('click',showPause);$('#closeModal').addEventListener('click',()=>{$('#modal').classList.add('hidden');state.paused=false});
  $('#modalContent').addEventListener('click',e=>{const tab=e.target.closest('[data-tab]');if(tab){openMissions(tab.dataset.tab);return}const start=e.target.closest('[data-start]');if(start){startMission(start.dataset.start);state.paused=false;return}const open=e.target.closest('[data-open]');if(open){if(open.dataset.open==='story')showStory();else if(open.dataset.open==='jobs'){state.paused=false;openMissions()}else{$('#modal').classList.add('hidden');state.paused=false;toast('FREE ROAM • MAKE YOUR OWN WAY')}return}if(e.target.closest('[data-story-start]'))storyStart()});
  const touchKeys={};document.querySelectorAll('[data-dir]').forEach(button=>{const down=e=>{e.preventDefault();const d=button.dataset.dir;keys.add(d);touchKeys[d]=1};const up=e=>{e.preventDefault();const d=button.dataset.dir;keys.delete(d);delete touchKeys[d]};button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointerleave',up);button.addEventListener('pointercancel',up)});$('#touchAction').addEventListener('pointerdown',e=>{e.preventDefault();interaction()});
  // Keep the 150-job board useful: every district gets its own procedurally authored slate.
  window.neonCoast={districts,missions:allMissions,save};
})();
