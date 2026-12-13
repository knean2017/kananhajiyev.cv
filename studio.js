(() => {
const $ = s => document.querySelector(s);
const home = !!$('.gallery');
const tabs = ['icrr','loom','vestofit'];
const page = tabs.find(t => document.body.classList.contains('story-'+t));
if (!page && !home) return;
if(page){
 const info={
  icrr:['ICRR · International reach','Where our authors are based','Our first issue featured authors from six countries. Authors from Lithuania, Pakistan and the United Kingdom have since brought that number to nine.'],
  loom:['Verification simulator','Would this update pass?','Change one worker’s update and watch the coordinator decide which updates to merge. The original records stay on site.'],
  vestofit:['Interactive concept','Build a look','Choose an occasion, then swap individual pieces. This sample wardrobe runs locally with illustrated garments.']
 }[page];
 $('.outcomes').insertAdjacentHTML('afterend','<section id="experiment"><div class="demo-copy"><small>'+info[0]+'</small><h2>'+info[1]+'</h2><p>'+info[2]+'</p><div class="choices"></div></div><div class="stage"></div></section>');

 const stage=$('.stage'), choices=$('.choices');
 function buttons(names,run) {
   names.forEach((name,i)=>{
     const b=document.createElement('button');b.textContent=name;
     b.onclick=()=>{for(const child of choices.children)child.setAttribute('aria-pressed',child===b);run(i)};
     choices.append(b);
   });
   choices.firstChild.click();
 }
 if(page==='icrr'){
  const panels=document.querySelectorAll('.office-switch button');
  for(const tab of panels)tab.onclick=()=>{
    for(const button of panels){
      const active=button===tab;
      button.setAttribute('aria-pressed',String(active));
      document.getElementById(button.getAttribute('aria-controls')).hidden=!active;
    }
  };
  stage.innerHTML='<canvas width="880" height="780" aria-label="Locations of ICRR authors"></canvas><output></output>';
  const canvas=stage.firstChild, ctx=canvas.getContext('2d');
  const authors=[['Azerbaijan',47.5,40.4],['Czech Republic',15.5,49.8],['India',79,22],['Lithuania',23.9,55.2],['Pakistan',69.3,30.4],['Spain',-3.7,40],['Türkiye',35,39],['United Kingdom',-2.8,54.5],['United States',-98,39]];
  // Team locations and headcounts from the public ICRR directory, December 2026.
  const team=[['Azerbaijan',47.5,40.4,30],['United States',-98,39,4],['Pakistan',69.3,30.4,2],['Türkiye',35,39,2],['Brazil',-51,-12,1],['Ghana',-1,7.9,1],['India',79,22,1],['Italy',12.6,42.6,1],['Kazakhstan',67,48,1],['Lithuania',23.9,55.2,1],['Netherlands',5.3,52.2,1],['Nigeria',8.6,9.1,1],['Russia',92,61,1],['Ukraine',31,49,1],['Vietnam',106,16,1]];
  let locations=authors;
  const groups=document.createElement('div');
  groups.className='map-groups';
  groups.setAttribute('role','group');
  groups.setAttribute('aria-label','Show countries by group');
  choices.before(groups);
  $('.demo-copy').insertAdjacentHTML('beforeend','<a class="under" href="https://icrrjournal.com/team" target="_blank" rel="noopener noreferrer">Explore the team directory ↗</a>');
  const rad=Math.PI/180;
  let land=[],angle=47.5,target=angle,id,selected=0,last;
  function draw(){
   ctx.clearRect(0,0,880,780);
   function project(lon,lat,r,color){
    const a=(lon-angle)*rad,b=lat*rad, z=Math.cos(a)*Math.cos(b);
    if(z*.866+Math.sin(b)*.5<0)return;
    const x=440+350*Math.sin(a)*Math.cos(b),y=390-350*(Math.sin(b)*.866-z*.5);
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   }
   ctx.strokeStyle='#eed6ba70';ctx.lineWidth=2;ctx.beginPath();ctx.arc(440,390,350,0,Math.PI*2);ctx.stroke();
   for(let lat=-75;lat<=75;lat+=15)for(let lon=0;lon<360;lon+=2)project(lon,lat,1.2,'#ffefe344');
   for(const [x,y] of land)project(x,y,3.6,'#efcfb6');
   locations.forEach(([,x,y],i)=>{project(x,y,i===selected?24:11,'#702b33');project(x,y,i===selected?16:7,i===selected?'#ffcb61':'white')});
  }
  function spin(now){
   angle+=(target-angle)*(1-Math.exp(-Math.min(50,now-last)/135));last=now;
   if(Math.abs(target-angle)<.05||reduced.matches)angle=target;
   else id=requestAnimationFrame(spin);
   draw();
  }
  function setGroup(isTeam){
    locations=isTeam?team:authors;
    for(const button of groups.children)button.setAttribute('aria-pressed',String(button===groups.children[Number(isTeam)]));
    $('.demo-copy h2').textContent=isTeam?'The team behind ICRR':info[1];
    $('.demo-copy p').textContent=isTeam?'49 people across 15 countries work on the journal. The team spans 29 affiliated institutions and includes 23 editors in nine countries.':info[2];
    canvas.setAttribute('aria-label',isTeam?'Locations of ICRR team members':'Locations of ICRR authors');
    choices.replaceChildren();
    buttons(locations.map(l=>l[0]),i=>{
      selected=i;
      const [name,lon,,count]=locations[i];
      target=angle+((lon-angle)%360+540)%360-180;
      stage.lastChild.textContent=count?name+' · '+count+(count===1?' member':' members'):name;
      cancelAnimationFrame(id);last=performance.now();id=requestAnimationFrame(spin);
    });
  }
  for(const [i,name] of ['Authors · 9 countries','Team · 15 countries'].entries()){
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>setGroup(i===1);
    groups.append(button);
  }
  setGroup(false);
  fetch('assets/land.json').then(r=>r.json()).then(points=>{land=points;draw()}).catch(()=>{stage.lastChild.textContent='Map unavailable'});
 }
 if(page==='loom'){
  stage.innerHTML='<div class="network"><small>LOCAL RECORDS · 196 KB</small><div class="coordinator">Coordinator · 5 KB task</div><div class="workers">'+[0.4,1.6,2.2].map((n,i)=>'<div>GPU 0'+(i+1)+'<b>'+n+'</b></div>').join('')+'</div><output></output><small>Update norm limit · 13.2</small></div>';
  buttons(['Normal update','Corrupt GPU 03'],i=>{
   stage.classList.toggle('invalid',!!i);
   $('.workers div:last-child b').textContent=i?'2,205':'2.2';
   $('.network output').textContent=i?'GPU 03 rejected · 2 updates accepted':'All 3 updates accepted';
  });
 }
 if(page==='vestofit'){
  const pieces=[
   [['Ivory knit','#f7f4ec'],['Navy knit','#263349'],['Sage knit','#929e84']],
   [['Indigo jeans','#465a76'],['Sand chinos','#d2bd9e'],['Black trousers','#37343b']],
   [['White trainers','#fafafa'],['Chestnut shoes','#965838'],['Black trainers','#38353a']]
  ];
  const paths=[
   'M74 14 Q100 44 126 14 L160 30 186 114 165 124 142 70 144 140 56 140 58 70 35 124 14 114 40 30Z M74 14Q100 62 126 14 M57 130H143 M55 50L58 70 M145 50L142 70',
   'M60 10H140L153 147H111L100 58 89 147H47Z M59 22H141 M100 22V58 M60 42Q78 40 78 22 M140 42Q122 40 122 22 M49 138H89 M112 138H151',
   'M16 60L40 39Q60 60 89 62L94 95Q60 104 10 89ZM110 62L135 40Q157 58 184 62L193 95Q159 106 104 90Z M12 81Q54 94 93 87 M106 81Q146 95 191 87 M38 56L50 67 M46 51L58 62 M132 56L144 67 M140 51L152 62'
  ];
  let pick=[];
  function dress(){
   stage.replaceChildren();
   pick.forEach((n,i)=>{
    const [name,color]=pieces[i][n], b=document.createElement('button');
    b.innerHTML='<svg viewBox="0 0 200 160" aria-hidden="true"><path fill="'+color+'" stroke="#33283377" stroke-width="1.5" stroke-linejoin="round" d="'+paths[i].split('Z ')[0]+'Z"/><path fill="none" stroke="#30253566" stroke-width="1.6" d="'+paths[i].split('Z ')[1]+'"/></svg><span>'+name+' ↻</span>';
    b.setAttribute('aria-label','Swap '+name);
    b.onclick=()=>{pick[i]=(n+1)%3;dress();stage.children[i].focus({preventScroll:true});for(const c of choices.children)c.setAttribute('aria-pressed','false')};
    stage.append(b);
   });
  }
  buttons(['Weekend','Office','Dinner'],i=>{pick=[[2,0,0],[1,1,1],[0,2,2]][i];dress()});
 }
}

})();
