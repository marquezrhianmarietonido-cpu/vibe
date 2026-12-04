const tracks=[
 {id:'elbimbo',title:'Ang Huling El Bimbo',artist:'Eraserheads',genre:'Alt Rock',tag:'Classic Pinoy',cover:'assets/eraserheads.jpg'},
 {id:'tadhana',title:'Tadhana',artist:'Up Dharma Down',genre:'Indie',tag:'OPM Pop',cover:'assets/capacities.jpg'},
 {id:'raining',title:'Raining in Manila',artist:'Lola Amour',genre:'OPM Pop',tag:'Indie',cover:'assets/raining-in-manila.jpg'},
 {id:'kisan',title:'Kisapmata',artist:'Rivermaya',genre:'Alt Rock',tag:'Classic Pinoy',cover:'assets/trip.jpg'},
 {id:'halukay',title:'Halukay Ube',artist:'Parokya ni Edgar',genre:'Alt Rock',tag:'Classic Pinoy',cover:'assets/halukay-ube.jpg'},
 {id:'jeepney',title:'Jeepney',artist:'Kala',genre:'Indie',tag:'OPM Pop',cover:'assets/capacities.jpg'},
 {id:'oo',title:'Oo',artist:'Up Dharma Down',genre:'Indie',tag:'OPM Pop',cover:'assets/raining-in-manila.jpg'},
 {id:'spoliarium',title:'Spoliarium',artist:'Eraserheads',genre:'Alt Rock',tag:'Classic Pinoy',cover:'assets/eraserheads.jpg'},
 {id:'araw',title:'Araw-Araw',artist:'Ben&Ben',genre:'Indie',tag:'OPM Pop',cover:'assets/capacities.jpg'},
 {id:'torete',title:'Torete',artist:'Moonstar88',genre:'Alt Rock',tag:'Classic Pinoy',cover:'assets/halukay-ube.jpg'}
];
const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];let currentFilter='All',currentTrack=-1,isPlaying=false,score=Number(localStorage.vibeScore||0),streak=0,question=0,answered=false,topFive=JSON.parse(localStorage.vibeFive||'[]'),likes=JSON.parse(localStorage.vibeLikes||'[]'),audioCtx=null,oscillators=[];

// Daily visit streak: one check-in per local calendar day, stored in this browser.
function localDay(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function dayOffset(day,n){const d=new Date(`${day}T12:00:00`);d.setDate(d.getDate()+n);return localDay(d)}
function updateDailyStreak(){
 const today=localDay(),last=localStorage.vibeLastVisit||'',history=JSON.parse(localStorage.vibeVisitDays||'[]');
 let days=Number(localStorage.vibeDailyStreak||0);
 if(last!==today){
   days=last===dayOffset(today,-1)?days+1:1;
   history.push(today);
   localStorage.vibeLastVisit=today;
   localStorage.vibeDailyStreak=String(days);
   localStorage.vibeBestDailyStreak=String(Math.max(days,Number(localStorage.vibeBestDailyStreak||0)));
   localStorage.vibeVisitDays=JSON.stringify([...new Set(history)].slice(-30));
 }
 const current=Number(localStorage.vibeDailyStreak||1);
 ['dailyStreakTop','dailyStreakHome','micDailyStreak'].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=current});
 const dots=document.getElementById('weekDots');
 if(dots){dots.innerHTML=Array.from({length:7},(_,i)=>{const date=dayOffset(today,i-6),done=history.includes(date)||date===today;const label=new Date(`${date}T12:00:00`).toLocaleDateString('en',{weekday:'short'});return `<span class="week-day ${done?'checked':''}" title="${date}"><b>${done?'✓':'·'}</b><small>${label}</small></span>`}).join('')}
 const msg=document.getElementById('streakMessage');if(msg)msg.textContent=last===today?'TODAY’S CHECK-IN IS LOCKED IN. SEE YOU TOMORROW.':current>1?'STREAK SAVED. KEEP THE RUN ALIVE.':'FIRST CHECK-IN. COME BACK TOMORROW.';
}
updateDailyStreak();
const questions=[
 {prompt:'Kamukha mo si ______, nung tayo ay bata pa',credit:'Ang Huling El Bimbo — Eraserheads',answer:[' michael jackson','michael jackson'],hint:'A famous pop icon from the 80s.'},
 {prompt:'Hindi ko na ______ ang dating tayo',credit:'OPM lyric memory / demo round',answer:['maalala','makalimutan'],hint:'A word about remembering.'},
 {prompt:'Ikaw ang ______ sa buhay ko',credit:'OPM lyric memory / demo round',answer:['tahanan','liwanag'],hint:'A place that feels like home.'},
 {prompt:'Sa bawat ______, ikaw ang naaalala',credit:'OPM lyric memory / demo round',answer:['sandali','umaga'],hint:'A moment in time.'},
 {prompt:'At kung ______ man ang mundo',credit:'OPM lyric memory / demo round',answer:['gumuho','magbago'],hint:'When something falls apart.'}
];
function go(page){$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));$$('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.page===page));window.scrollTo({top:0,behavior:'smooth'});if(page==='wall')renderWall();if(page==='five')renderFive()}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));$$('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
function albumCard(t){let liked=likes.includes(t.id);return `<article class="album-card"><img class="album-art" src="${t.cover}" alt="${t.title} cover art"><div class="album-meta"><strong>${t.title}</strong><small>${t.artist} · ${t.genre}</small><div class="album-actions"><button data-play="${t.id}">PLAY TRACK ↗</button><button class="like-btn" data-like="${t.id}" aria-label="Favorite ${t.title}">${liked?'♥':'♡'}</button></div></div></article>`}
function renderHome(){$('#homeAlbums').innerHTML=tracks.slice(0,3).map(albumCard).join('');wireTrackButtons()}
function renderCrates(){let q=$('#crateSearch').value.toLowerCase();let visible=tracks.filter(t=>(currentFilter==='All'||t.genre===currentFilter||t.tag===currentFilter)&&(`${t.title} ${t.artist} ${t.genre} ${t.tag}`.toLowerCase().includes(q)));$('#crateAlbums').innerHTML=visible.length?visible.map(albumCard).join(''):'<p class="eyebrow">NO RECORDS FOUND. TRY ANOTHER CRATE.</p>';wireTrackButtons()}
function wireTrackButtons(){$$('[data-play]').forEach(b=>b.onclick=()=>playTrack(b.dataset.play));$$('[data-like]').forEach(b=>b.onclick=()=>{let id=b.dataset.like;likes=likes.includes(id)?likes.filter(x=>x!==id):[...likes,id];localStorage.vibeLikes=JSON.stringify(likes);$('#likeCount').textContent=likes.length;renderHome();renderCrates();renderFive()})}
$('#crateSearch').addEventListener('input',renderCrates);$$('.filter').forEach(b=>b.onclick=()=>{currentFilter=b.dataset.filter;$$('.filter').forEach(x=>x.classList.toggle('active',x===b));renderCrates()});$('#searchJump').onclick=()=>{go('crates');setTimeout(()=>$('#crateSearch').focus(),100)};
function playTrack(id){currentTrack=tracks.findIndex(t=>t.id===id);let t=tracks[currentTrack];if(!t)return;$('#playerTitle').textContent=t.title.toUpperCase();$('#playerArtist').textContent=t.artist;$('#playerCover').style.backgroundImage=`url('${t.cover}')`;$('#featureTitle').textContent=t.title;$('#featureArtist').textContent=t.artist;$('#featureCover').style.backgroundImage=`url('${t.cover}')`;isPlaying=true;$('#playPause').textContent='Ⅱ';$('#progressFill').style.width='28%';if($('#karaokeTitle')){$('#karaokeTitle').textContent=t.title;$('#karaokeArtist').textContent=t.artist}}
$('#featurePlay').onclick=()=>playTrack(tracks[2].id);$('#playPause').onclick=()=>{if(currentTrack<0){playTrack(tracks[0].id);return}isPlaying=!isPlaying;$('#playPause').textContent=isPlaying?'Ⅱ':'▶';$('#progressFill').style.width=isPlaying?'28%':'12%'};function stepTrack(d){let i=currentTrack<0?0:(currentTrack+d+tracks.length)%tracks.length;playTrack(tracks[i].id)}$('#nextTrack').onclick=()=>stepTrack(1);$('#prevTrack').onclick=()=>stepTrack(-1);
function renderFive(){let chosen=topFive.map(id=>tracks.find(t=>t.id===id)).filter(Boolean);$('#fiveSlots').innerHTML=Array.from({length:5},(_,i)=>{let t=chosen[i];return t?`<article class="five-slot"><span class="rank">0${i+1}</span><button class="slot-remove" data-remove="${t.id}">REMOVE ×</button><img class="album-art" src="${t.cover}" alt=""><div class="slot-title">${t.title}</div><p class="slot-artist">${t.artist}</p></article>`:`<article class="five-slot"><span class="rank">0${i+1}</span><div class="empty-slot"><div style="font:700 38px var(--display);color:#8c6781;text-align:center;padding:34px 0">＋</div><div class="slot-title">OPEN SLOT</div><p class="slot-artist">Add from the crates</p></div></article>`}).join('');$$('[data-remove]').forEach(b=>b.onclick=()=>{topFive=topFive.filter(x=>x!==b.dataset.remove);saveFive()});$('#quickPicks').innerHTML=tracks.filter(t=>!topFive.includes(t.id)).slice(0,6).map(t=>`<div class="quick-pick"><img src="${t.cover}" alt=""><div><strong>${t.title}</strong><small>${t.artist}</small></div><button data-add="${t.id}" title="Add ${t.title}">+</button></div>`).join('');$$('[data-add]').forEach(b=>b.onclick=()=>{if(topFive.length>=5){alert('Your Top Five is full. Remove a track to make room!');return}topFive.push(b.dataset.add);saveFive()});let favGenres=chosen.map(t=>t.genre);$('#vibeLabel').textContent=favGenres.length?(favGenres.filter(x=>x==='Alt Rock').length>=2?'ALT ROCK REBEL':favGenres.filter(x=>x==='Indie').length>=2?'INDIE DAYDREAM':'ALT-OPM NOSTALGIA'):'STILL DISCOVERING'}
function saveFive(){localStorage.vibeFive=JSON.stringify(topFive);renderFive()}$('#likeCount').textContent=likes.length;
function loadQuestion(){let q=questions[question%questions.length];$('#questionCount').textContent=String(question+1).padStart(2,'0')+' / 05';$('#lyricPrompt').textContent=q.prompt;$('#lyricCredit').textContent=q.credit;$('#lyricAnswer').value='';$('#lyricAnswer').disabled=false;$('#lyricForm button').disabled=false;$('#gameFeedback').textContent='NEED A HINT? →';$('#nextQuestion').hidden=true;answered=false}
$('#lyricForm').onsubmit=e=>{e.preventDefault();if(answered)return;let val=$('#lyricAnswer').value.trim().toLowerCase();let q=questions[question%questions.length];if(!val)return;answered=true;if(q.answer.includes(val)){score+=10;streak++;$('#gameFeedback').textContent='THAT’S THE ONE! +10 POINTS ✦';$('#gameFeedback').style.color='var(--lime)'}else{streak=0;$('#gameFeedback').textContent='NOT QUITE — KEEP THE MUSIC IN YOUR HEAD.';$('#gameFeedback').style.color='#ff9cbb'}localStorage.vibeScore=score;$('#score').textContent=score;$('#streak').textContent=streak;$('#wallScore').textContent=score+' PTS';$('#lyricAnswer').disabled=true;$('#lyricForm button').disabled=true;$('#nextQuestion').hidden=false};$('#hintBtn').onclick=()=>{$('#gameFeedback').textContent='HINT: '+questions[question%questions.length].hint};$('#nextQuestion').onclick=()=>{question=(question+1)%questions.length;loadQuestion()};$('#score').textContent=score;$('#wallScore').textContent=score+' PTS';
function renderWall(){let names=[['ROCKY99',180],['PUNK_KID',150],['JAMMER',120],['VINYL_V',95],['LOUDMOUTH',80],['SIDE_A',65],['TAPEHEAD',50],['NEONKID',40],['B-SIDE',35],['YOU',score]];names.sort((a,b)=>b[1]-a[1]);$('#leaderboard').innerHTML=names.slice(0,10).map((n,i)=>`<div class="leader-row ${n[0]==='YOU'?'you':''}"><span>${String(i+1).padStart(2,'0')}.</span><strong>${n[0]==='YOU'?'[ YOU ]':n[0]}</strong><span class="pts">${n[1]} PTS</span></div>`).join('')}
const karaoke=tracks.slice(0,6);
$('#karaokeSongs').innerHTML=karaoke.map(t=>`<button class="song-choice" data-song="${t.id}"><strong>${t.title}</strong><small>${t.artist}</small><span>ADD TO STAGE ↗</span></button>`).join('');
$$('[data-song]').forEach(b=>b.onclick=()=>{
 $$('.song-choice').forEach(x=>x.classList.toggle('selected',x===b));
 let t=tracks.find(x=>x.id===b.dataset.song);
 $('#karaokeTitle').textContent=t.title;$('#karaokeArtist').textContent=t.artist;
 $('#micSelectedTrack').textContent=t.title.toUpperCase()+' / '+t.artist.toUpperCase();
 playTrack(t.id);
});
let micStream=null,micContext=null,micAnalyser=null,micFrame=0;
async function startMicTest(){
 if(!navigator.mediaDevices?.getUserMedia){$('#micStatus').textContent='MIC ACCESS NEEDS HTTPS OR LOCALHOST.';return}
 try{
  micStream=await navigator.mediaDevices.getUserMedia({audio:true});
  micContext=new (window.AudioContext||window.webkitAudioContext)();
  const source=micContext.createMediaStreamSource(micStream);
  micAnalyser=micContext.createAnalyser();micAnalyser.fftSize=64;source.connect(micAnalyser);
  $('#micStatus').textContent='✳ LIVE MIC CHECK / YOU’RE COMING THROUGH!';
  $('#micStatus').style.color='var(--lime)';$('#micLevelLabel').textContent='MIC LEVEL / LIVE';
  $('#startMic').disabled=true;$('#stopMic').disabled=false;
  const data=new Uint8Array(micAnalyser.frequencyBinCount),bars=$$('#soundBars i');
  const draw=()=>{micAnalyser.getByteFrequencyData(data);bars.forEach((bar,i)=>{let v=data[i%data.length]/255;bar.style.setProperty('--level',Math.max(.12,v));bar.style.height=(8+v*64)+'px'});micFrame=requestAnimationFrame(draw)};
  draw();
 }catch(err){$('#micStatus').textContent=err.name==='NotAllowedError'?'MIC PERMISSION BLOCKED / ALLOW ACCESS IN YOUR BROWSER.':'MIC NOT AVAILABLE / CHECK YOUR DEVICE.'}
}
function stopMicTest(){
 if(micFrame)cancelAnimationFrame(micFrame);if(micStream)micStream.getTracks().forEach(t=>t.stop());
 if(micContext)micContext.close();micStream=null;micContext=null;micAnalyser=null;
 $$('#soundBars i').forEach(b=>b.style.height='8px');
 $('#micStatus').textContent='MIC STANDBY / TEST ENDED';$('#micStatus').style.color='';
 $('#micLevelLabel').textContent='MIC LEVEL / IDLE';$('#startMic').disabled=false;$('#stopMic').disabled=true;
}
$('#startMic').onclick=startMicTest;$('#stopMic').onclick=stopMicTest;
let warmupTimer=null,warmupLeft=30;
$('#warmupStart').onclick=()=>{
 if(warmupTimer){clearInterval(warmupTimer);warmupTimer=null;$('#warmupStart').textContent='START AGAIN ↗';$('#warmupStatus').textContent='WARM-UP PAUSED.';return}
 warmupLeft=30;$('#warmupStart').textContent='PAUSE WARM-UP';$('#warmupStatus').textContent='BREATHE IN... HUM GENTLY...';
 $('#warmupCount').innerHTML=warmupLeft+'<span>SEC</span>';
 warmupTimer=setInterval(()=>{warmupLeft--;$('#warmupCount').innerHTML=warmupLeft+'<span>SEC</span>';if(warmupLeft<=0){clearInterval(warmupTimer);warmupTimer=null;$('#warmupStart').textContent='DO IT AGAIN ↗';$('#warmupStatus').textContent='SOUND CHECK READY. YOU GOT THIS! ✦'}},1000);
};
$$('[data-theme]').forEach(b=>b.onclick=()=>{let theme=b.dataset.theme;document.body.classList.remove('theme-blue','theme-orange');if(theme!=='pink')document.body.classList.add('theme-'+theme);localStorage.vibeTheme=theme;$$('.theme-card').forEach(x=>x.classList.toggle('selected',x===b))});let savedTheme=localStorage.vibeTheme||'pink';if(savedTheme!=='pink')document.body.classList.add('theme-'+savedTheme);$$('.theme-card').forEach(x=>x.classList.toggle('selected',x.dataset.theme===savedTheme));
let beatOn=false;$('#instrumental').onclick=()=>{beatOn=!beatOn;$('#instrumental').style.borderColor=beatOn?'var(--lime)':'#9a6388';$('#instrumental').firstChild.textContent=beatOn?'INSTRUMENTAL ON ':'INSTANT INSTRUMENTAL ';if(beatOn)startBeat();else stopBeat()};function startBeat(){try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();stopBeat();[55,82.4,110].forEach((f,i)=>{let o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=i===0?'sine':'triangle';o.frequency.value=f;g.gain.value=i===0?.035:.012;o.connect(g);g.connect(audioCtx.destination);o.start();oscillators.push({o,g})})}catch(e){$('#instrumental').title='Audio is not supported in this browser'}}function stopBeat(){oscillators.forEach(x=>{try{x.o.stop()}catch(e){}});oscillators=[]}
renderHome();renderCrates();renderFive();renderWall();loadQuestion();$('#featureCover').style.backgroundImage=`url('${tracks[2].cover}')`;
