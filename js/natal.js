/* Decoração de Natal. Ativa de 1º de dezembro a 6 de janeiro, pela data do dispositivo. */
(() => {
    'use strict';
    const now = new Date();
    const month = now.getMonth();
    if (month !== 11 && !(month === 0 && now.getDate() <= 6)) return;
    const season = month === 11 ? now.getFullYear() : now.getFullYear() - 1;
    const key = `financas-natal-${season}`;
    let enabled = true;
    try { enabled = localStorage.getItem(key) !== 'off'; } catch { /* preferências indisponíveis */ }
    const brand = document.querySelector('#sidebar .brand') || document.querySelector('.login-card .subtitle');
    if (!brand) return;
    const panel = document.createElement('div');
    panel.className = 'christmas-panel';
    const tree = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 6 10h3l-5 7h7v4h2v-4h7l-5-7h3L12 2Z"/></svg>';
    const lights = document.createElement('div'); lights.className = 'christmas-lights'; lights.setAttribute('aria-hidden','true');
    const colors = ['#83bce8','#d5ae69','#6fb4a8','#d78a91'];
    for (let i=0;i<8;i++) { const bulb=document.createElement('i'); bulb.style.setProperty('--bulb',colors[i%colors.length]); lights.append(bulb); }
    const greeting=document.createElement('p'); greeting.className='christmas-greeting'; greeting.innerHTML=tree+'Feliz Natal, casal!';
    const toggle=document.createElement('button'); toggle.type='button'; toggle.className='christmas-toggle'; toggle.setAttribute('aria-label','Efeitos de Natal');
    panel.append(lights,greeting,toggle); brand.after(panel);
    const snow=document.createElement('div'); snow.className='christmas-snow'; snow.setAttribute('aria-hidden','true');
    // Poucas partículas, sem canvas, sem requisições e sem capturar cliques.
    for(let i=0;i<18;i++){
        const flake=document.createElement('span'); flake.className='christmas-flake';
        flake.style.setProperty('--x',((i*37+7)%100)+'%');
        flake.style.setProperty('--size',(3+i%4)+'px');
        flake.style.setProperty('--duration',(14+(i*3)%11)+'s');
        flake.style.setProperty('--delay',(-i*1.7)+'s');
        flake.style.setProperty('--drift',((i%2?1:-1)*(15+i%5*9))+'px');
        snow.append(flake);
    }
    let wish=null;
    if(document.body.dataset.page==='dashboard'){
        const heading=document.querySelector('#main .page-head');
        if(heading){wish=document.createElement('div');wish.className='christmas-wish';wish.innerHTML=tree+'<div><strong>Que o Natal ilumine nossos sonhos!</strong><small>Mais amor, união e conquistas para o nosso futuro a dois.</small></div>';heading.after(wish);}
    }
    function apply(){
        document.body.classList.toggle('christmas-on',enabled);
        panel.classList.toggle('is-on',enabled);
        toggle.setAttribute('aria-pressed',String(enabled));
        toggle.textContent=enabled?'Desativar efeitos de Natal':'Ativar efeitos de Natal';
        if(wish) wish.hidden=!enabled;
        if(enabled){if(!snow.isConnected)document.body.append(snow);}else snow.remove();
    }
    toggle.addEventListener('click',()=>{enabled=!enabled;try{localStorage.setItem(key,enabled?'on':'off');}catch{} apply();});
    apply();
})();
