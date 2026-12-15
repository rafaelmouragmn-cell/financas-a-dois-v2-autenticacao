/* Preferências de aparência e decoração sazonal. Nenhum dado financeiro é armazenado aqui. */
(() => {
    'use strict';
    const root = document.documentElement;
    const themeKey = 'financas-aparencia';
    const holidayKey = 'financas-decoracao-natal';
    const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
    const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* mantém na sessão da página */ } };
    const now = new Date();
    const season = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
    const seasonYear = now.getMonth() === 11 ? now.getFullYear() : now.getFullYear() - 1;
    let dark = read(themeKey) === 'dark';
    let enabled = (read(holidayKey) ?? (season ? read(`financas-natal-${seasonYear}`) : null)) !== 'off';
    const sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/></svg>';
    const moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M20.9 13.4A9 9 0 0 1 10.6 3.1 9 9 0 1 0 20.9 13.4Z"/></svg>';
    const sidebar = document.querySelector('#sidebar');
    const loginCard = document.querySelector('.login-card');
    const theme = sidebar ? document.createElement('button') : null;
    if (theme) {
        theme.type = 'button'; theme.className = 'appearance-theme'; theme.setAttribute('aria-label','Modo escuro');
        const profile = sidebar.querySelector('.profile');
        if (profile) sidebar.insertBefore(theme, profile); else sidebar.append(theme);
        theme.addEventListener('click', () => { dark = !dark; write(themeKey,dark?'dark':'light'); applyTheme(); });
    }
    const toggle = document.getElementById('christmas-enabled');
    if (toggle) toggle.addEventListener('change', () => { enabled = toggle.checked; write(holidayKey,enabled?'on':'off'); applyHoliday(); });
    function applyTheme() {
        root.dataset.theme = dark ? 'dark' : 'light';
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#101d30':'#246eaf');
        if (theme) {
            theme.innerHTML = (dark ? moon : sun) + '<span>' + (dark?'Modo escuro':'Modo claro') + '</span><span class="theme-switch" aria-hidden="true"></span>';
            theme.setAttribute('aria-pressed',String(dark));
            theme.title = dark?'Alternar para modo claro':'Alternar para modo escuro';
        }
    }
    let decorations = [];
    const colors = ['#60b9ff','#f6c86c','#70d8b3','#ff879b','#b8a3ff'];
    function makeGarland(count, cls) {
        const garland = document.createElement('div'); garland.className = 'festive-garland '+cls; garland.setAttribute('aria-hidden','true');
        for(let i=0;i<count;i++) {
            const light=document.createElement('i'); light.style.setProperty('--light',colors[i%colors.length]);light.style.setProperty('--delay',(-i*.47)+'s');light.style.setProperty('--hang',(i%3===1?6:0)+'px');garland.append(light);
        }
        return garland;
    }
    function makeSnow() {
        const snow=document.createElement('div');snow.className='festive-snow';snow.setAttribute('aria-hidden','true');
        const count=matchMedia('(prefers-reduced-motion: reduce)').matches?0:matchMedia('(max-width:760px)').matches?14:28;
        for(let i=0;i<count;i++) {
            const f=document.createElement('span');f.className='festive-flake'+(i%3===0?' crystal':'');if(i%3===0)f.textContent='❄';
            f.style.setProperty('--x',((i*37+7)%100)+'%');f.style.setProperty('--size',(i%3===0?10+i%9:3+i%5)+'px');f.style.setProperty('--duration',(12+(i*3)%15)+'s');f.style.setProperty('--delay',(-i*2.13)+'s');f.style.setProperty('--drift',((i%2?1:-1)*(24+i%6*13))+'px');snow.append(f);
        }
        return snow;
    }
    // Desenhos vetoriais decorativos, sem imagens ou dependências externas.
    const scene = `<svg viewBox="0 0 240 245" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g fill="none" stroke="#dba95b" stroke-width="1.5"><path d="M30 0v64M82 0v37M136 0v90"/></g>
    <g stroke="#f4d28a" stroke-width="2"><circle cx="30" cy="81" r="15" fill="#4988ba"/><path d="M18 77q12 12 24 0" fill="none"/><circle cx="82" cy="49" r="10" fill="#ca6478"/><circle cx="136" cy="104" r="13" fill="#dba95b"/><path d="M126 104h20" stroke="#fff1c6"/></g>
    <g fill="#f0c46f"><path d="M184 17l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/><path d="M54 135l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><path d="M213 83l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/></g>
    <g transform="translate(20 123)"><path fill="#467c7e" d="M57 0 27 42h14L15 74h21L0 111h113L78 74h20L72 42h15Z"/><path fill="#75a5a0" d="M57 0 42 42h14L35 74h17L21 111h36Z"/><path fill="#f0c46f" d="M57-10l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z"/><g fill="#f6cf7c"><circle cx="45" cy="49" r="3"/><circle cx="65" cy="67" r="3"/><circle cx="38" cy="88" r="4"/><circle cx="81" cy="94" r="3"/></g></g>
    <g transform="translate(146 191)"><rect x="0" y="9" width="43" height="35" rx="3" fill="#6d9fc7"/><rect x="18" y="9" width="7" height="35" fill="#f5cc7d"/><rect x="-2" y="5" width="47" height="9" rx="2" fill="#86b5da"/><path d="M21 5c-18-2-17-15-7-10l7 10c17-2 17-15 7-10Z" fill="none" stroke="#f5cc7d" stroke-width="3"/></g></svg>`;
    function addHoliday() {
        if (decorations.length) return;
        const snow=makeSnow();document.body.append(snow);decorations.push(snow);
        const top=document.querySelector('.top');
        if(top){const g=makeGarland(24,'festive-top');top.append(g);decorations.push(g);}
        const brand=sidebar?.querySelector('.brand');
        if(brand){const g=makeGarland(9,'festive-brand');brand.append(g);decorations.push(g);}
        if(loginCard){
            const g=makeGarland(15,'festive-login');loginCard.append(g);decorations.push(g);
            for(const side of ['left','right']){const art=document.createElement('div');art.className='festive-scene '+side;art.setAttribute('aria-hidden','true');art.innerHTML=scene;document.body.append(art);decorations.push(art);}
            const header=makeGarland(32,'festive-ceiling');document.body.append(header);decorations.push(header);
        }
    }
    function applyHoliday(){
        if(toggle)toggle.checked=enabled;
        const active=season&&enabled;
        document.body.classList.toggle('christmas-on',active);
        if(active)addHoliday();else{decorations.forEach(e=>e.remove());decorations=[];}
    }
    window.addEventListener('storage',e=>{if(e.key===themeKey||e.key===null){dark=read(themeKey)==='dark';applyTheme();}if(e.key===holidayKey||e.key===null){enabled=(read(holidayKey)??(season?read(`financas-natal-${seasonYear}`):null))!=='off';applyHoliday();}});
    // Reaplica a preferência em navegação pelo histórico, inclusive cache de páginas.
    window.addEventListener('pageshow',e=>{if(e.persisted){dark=read(themeKey)==='dark';enabled=(read(holidayKey)??(season?read(`financas-natal-${seasonYear}`):null))!=='off';applyTheme();applyHoliday();}});
    const pause=()=>root.classList.toggle('animations-paused',document.hidden);
    document.addEventListener('visibilitychange',pause);pause();
    applyTheme();applyHoliday();
})();
