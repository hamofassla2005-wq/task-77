(function(){
  "use strict";

  var NASA_API_KEY = "DEMO_KEY"; // swap for your own key at api.nasa.gov for higher rate limits


  (function buildStarfield(){
    var field = document.getElementById('starfield');
    var count = window.innerWidth < 640 ? 70 : 140;
    for(var i=0;i<count;i++){
      var s = document.createElement('div');
      s.className = 'star';
      var size = (Math.random()*2 + 0.5).toFixed(1);
      s.style.width = size + 'px';
      s.style.height = size + 'px';
      s.style.top = (Math.random()*100) + '%';
      s.style.left = (Math.random()*100) + '%';
      s.style.animationDuration = (Math.random()*3 + 2).toFixed(2) + 's';
      s.style.animationDelay = (Math.random()*3).toFixed(2) + 's';
      field.appendChild(s);
    }
  })();

  
  var tabbtns = document.querySelectorAll('.tabbtn');
  tabbtns.forEach(function(btn){
    btn.addEventListener('click', function(){
      tabbtns.forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      document.querySelectorAll('.panel').forEach(function(p){ p.classList.remove('active'); });
      document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
    });
  });

  
  var toastTimer;
  function showToast(msg){
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ t.classList.remove('show'); }, 2400);
  }

   
  var apodDateInput = document.getElementById('apodDate');
  var apodMedia = document.getElementById('apodMedia');
  var apodTitle = document.getElementById('apodTitle');
  var apodDesc = document.getElementById('apodDesc');
  var apodDetDate = document.getElementById('apodDetDate');
  var apodDetType = document.getElementById('apodDetType');
  var apodFullRes = document.getElementById('apodFullRes');
  var apodCopyrightRow = document.getElementById('apodCopyrightRow');
  var apodDetCopyright = document.getElementById('apodDetCopyright');

  function todayStr(){
    var d = new Date();
    var m = String(d.getMonth()+1).padStart(2,'0');
    var day = String(d.getDate()).padStart(2,'0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  apodDateInput.max = todayStr();
  apodDateInput.value = todayStr();

  function loadApod(dateStr){
    apodMedia.innerHTML = '<div class="loader"></div>';
    apodTitle.textContent = 'Loading…';
    apodDesc.textContent = 'Loading description…';
    apodDetDate.textContent = 'Loading…';
    apodDetType.textContent = '—';
    apodCopyrightRow.style.display = 'none';

    var url = 'https://api.nasa.gov/planetary/apod?api_key=' + NASA_API_KEY + '&date=' + dateStr;

    fetch(url)
      .then(function(res){
        if(!res.ok) throw new Error('NASA APOD request failed (' + res.status + ')');
        return res.json();
      })
      .then(function(data){
        apodTitle.textContent = data.title || 'Untitled';
        apodDesc.textContent = data.explanation || 'No description available.';
        apodDetDate.textContent = data.date || dateStr;
        apodDetType.textContent = data.media_type === 'video' ? 'Video' : 'Image';

        if(data.copyright){
          apodCopyrightRow.style.display = 'flex';
          apodDetCopyright.textContent = data.copyright.replace(/\n/g,' ').trim();
        }

        var hres = data.hdurl || data.url;
        apodFullRes.href = hres || '#';

        apodMedia.innerHTML = '';
        if(data.media_type === 'video'){
          var iframe = document.createElement('iframe');
          iframe.src = data.url;
          iframe.setAttribute('allowfullscreen','');
          apodMedia.appendChild(iframe);
        } else {
          var img = document.createElement('img');
          img.src = data.url;
          img.alt = data.title || 'Astronomy picture of the day';
          apodMedia.appendChild(img);
        }
      })
      .catch(function(err){
        apodMedia.innerHTML = '<div class="launch-error">Couldn\'t load today\'s image.<br>' + err.message + '</div>';
        apodTitle.textContent = 'Unable to load';
        apodDesc.textContent = 'Please try a different date or reload.';
        apodDetDate.textContent = dateStr;
        showToast('APOD request failed');
      });
  }

  document.getElementById('apodLoadBtn').addEventListener('click', function(){
    loadApod(apodDateInput.value || todayStr());
  });
  document.getElementById('apodTodayBtn').addEventListener('click', function(){
    apodDateInput.value = todayStr();
    loadApod(todayStr());
  });

  loadApod(todayStr());

  // ---------------- Launches (SpaceX) ----------------
  var launchList = document.getElementById('launchList');
  var statLaunches = document.getElementById('statLaunches');
  var statNextLaunch = document.getElementById('statNextLaunch');

  function formatCountdown(dateStr){
    var diff = new Date(dateStr).getTime() - Date.now();
    if(diff <= 0) return 'Launching now';
    var days = Math.floor(diff / 86400000);
    var hours = Math.floor((diff % 86400000) / 3600000);
    if(days > 0) return days + 'd ' + hours + 'h';
    var mins = Math.floor((diff % 3600000) / 60000);
    return hours + 'h ' + mins + 'm';
  }

  function loadLaunches(){
    fetch('https://api.spacexdata.com/v4/launches/upcoming')
      .then(function(res){
        if(!res.ok) throw new Error('SpaceX request failed (' + res.status + ')');
        return res.json();
      })
      .then(function(launches){
        launches = (launches || [])
          .filter(function(l){ return l.date_utc; })
          .sort(function(a,b){ return new Date(a.date_utc) - new Date(b.date_utc); })
          .slice(0, 8);

        statLaunches.textContent = launches.length;
        statNextLaunch.textContent = launches.length ? formatCountdown(launches[0].date_utc) : '—';

        if(launches.length === 0){
          launchList.innerHTML = '<div class="launch-empty">No upcoming launches scheduled right now.</div>';
          return;
        }

        launchList.innerHTML = '';
        launches.forEach(function(l){
          var card = document.createElement('div');
          card.className = 'launch-card';

          var patch = document.createElement('div');
          patch.className = 'launch-patch';
          var patchUrl = l.links && l.links.patch && (l.links.patch.small || l.links.patch.large);
          if(patchUrl){
            var img = document.createElement('img');
            img.src = patchUrl;
            img.alt = l.name;
            patch.appendChild(img);
          } else {
            patch.innerHTML = '<span class="ph">No patch</span>';
          }
          card.appendChild(patch);

          var main = document.createElement('div');
          main.className = 'launch-main';
          var h3 = document.createElement('h3');
          h3.textContent = l.name;
          main.appendChild(h3);

          var meta = document.createElement('div');
          meta.className = 'launch-meta';
          meta.innerHTML =
            '<span>Flight <b>#' + (l.flight_number || '—') + '</b></span>' +
            '<span>' + (l.upcoming ? 'Status <b>Scheduled</b>' : '') + '</span>';
          main.appendChild(meta);
          card.appendChild(main);

          var when = document.createElement('div');
          when.className = 'launch-when';
          var d = new Date(l.date_utc);
          when.innerHTML =
            '<div class="launch-date">' + d.toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}) + '</div>' +
            '<div class="launch-countdown">' + formatCountdown(l.date_utc) + '</div>';
          card.appendChild(when);

          if(l.links && l.links.webcast){
            card.style.cursor = 'pointer';
            card.title = 'Open webcast';
            card.addEventListener('click', function(){ window.open(l.links.webcast, '_blank', 'noopener'); });
          }

          launchList.appendChild(card);
        });
      })
      .catch(function(err){
        launchList.innerHTML = '<div class="launch-error">Couldn\'t load launch data.<br>' + err.message + '</div>';
        statLaunches.textContent = '—';
        statNextLaunch.textContent = '—';
        showToast('Launch data request failed');
      });
  }
  loadLaunches();

  
  var PLANETS = [
    {name:"Mercury", order:1, color:"#b3a89a", diameter:"4,879 km", distance:"57.9M km", orbit:"88 days", day:"59 days", moons:0,
      desc:"The smallest and innermost planet, Mercury has almost no atmosphere and the most extreme temperature swings in the solar system."},
    {name:"Venus", order:2, color:"#e8c07d", diameter:"12,104 km", distance:"108.2M km", orbit:"225 days", day:"243 days", moons:0,
      desc:"Venus is shrouded in a thick, toxic atmosphere that traps heat, making it the hottest planet despite not being closest to the Sun."},
    {name:"Earth", order:3, color:"#5ee7ff", diameter:"12,742 km", distance:"149.6M km", orbit:"365.25 days", day:"24 hours", moons:1,
      desc:"Our home — the only known world with liquid water on its surface and life as we know it."},
    {name:"Mars", order:4, color:"#e2795a", diameter:"6,779 km", distance:"227.9M km", orbit:"687 days", day:"24.6 hours", moons:2,
      desc:"The Red Planet has the largest volcano and canyon in the solar system, and is the focus of ongoing exploration for past life."},
    {name:"Jupiter", order:5, color:"#e0b98f", diameter:"139,820 km", distance:"778.5M km", orbit:"12 years", day:"9.9 hours", moons:95,
      desc:"The largest planet, a gas giant with a Great Red Spot storm that has raged for centuries and a huge system of moons."},
    {name:"Saturn", order:6, color:"#f0dcae", diameter:"116,460 km", distance:"1.43B km", orbit:"29.5 years", day:"10.7 hours", moons:146,
      desc:"Famous for its spectacular ring system made of ice and rock, Saturn is the least dense planet in the solar system."},
    {name:"Uranus", order:7, color:"#9de0e0", diameter:"50,724 km", distance:"2.87B km", orbit:"84 years", day:"17.2 hours", moons:28,
      desc:"An ice giant that spins almost on its side, giving it extreme seasons that each last more than 20 years."},
    {name:"Neptune", order:8, color:"#5b7cf0", diameter:"49,244 km", distance:"4.5B km", orbit:"165 years", day:"16.1 hours", moons:16,
      desc:"The most distant planet, a deep-blue ice giant with the fastest winds in the solar system, reaching over 2,000 km/h."}
  ];

  var planetGrid = document.getElementById('planetGrid');
  PLANETS.forEach(function(p){
    var card = document.createElement('div');
    card.className = 'planet-card';
    card.innerHTML =
      '<div class="planet-sphere" style="background:' + p.color + '; color:' + p.color + ';"></div>' +
      '<div class="order">Planet ' + p.order + '</div>' +
      '<h3>' + p.name + '</h3>' +
      '<div class="quick">' + p.moons + ' moon' + (p.moons === 1 ? '' : 's') + '</div>';
    card.addEventListener('click', function(){ openPlanetModal(p); });
    planetGrid.appendChild(card);
  });

  document.getElementById('statPlanets').textContent = PLANETS.length;

  var planetOverlay = document.getElementById('planetOverlay');
  var planetModal = document.getElementById('planetModal');

  function openPlanetModal(p){
    planetModal.innerHTML =
      '<button class="close-x" id="planetClose">&times;</button>' +
      '<div class="m-sphere" style="background:' + p.color + '; color:' + p.color + ';"></div>' +
      '<h2>' + p.name + '</h2>' +
      '<div class="m-order">Planet ' + p.order + ' from the Sun</div>' +
      '<p class="desc">' + p.desc + '</p>' +
      '<div class="m-facts">' +
        '<div class="m-fact"><span>Diameter</span><b>' + p.diameter + '</b></div>' +
        '<div class="m-fact"><span>Distance from Sun</span><b>' + p.distance + '</b></div>' +
        '<div class="m-fact"><span>Orbital period</span><b>' + p.orbit + '</b></div>' +
        '<div class="m-fact"><span>Day length</span><b>' + p.day + '</b></div>' +
        '<div class="m-fact"><span>Moons</span><b>' + p.moons + '</b></div>' +
      '</div>';
    planetOverlay.classList.add('open');
    document.getElementById('planetClose').addEventListener('click', closePlanetModal);
  }
  function closePlanetModal(){
    planetOverlay.classList.remove('open');
  }
  planetOverlay.addEventListener('click', function(e){
    if(e.target === planetOverlay) closePlanetModal();
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape') closePlanetModal();
  });

})();