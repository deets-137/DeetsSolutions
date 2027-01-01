// Shared audience and controller screens. Only the controller sees a private view.
window.PartyQuiz=(()=>{
  "use strict";
  const {S}=PartyLobby,Q=S.quiz,D=S.drawing;
  const team=t=>t===null ? Q.none : S.team+" "+(t+1);
  const list=(xs,fn)=>xs.map(fn).join("");
  const color=t=>"var(--gseat-"+t+")";
  const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const category=(q,i)=>esc(q.categories[i]);
  const label=(q,id)=>esc(q.categories[Math.floor(id/5)])+" · "+q.values[id%5];
  const award=(q,h)=>team(h.team)+(h.team===null ? "" : " +"+(h.points ?? q.values[h.tile%5]));
  function scores(q) {
    const sorted=q.phase==="results";
    const ranked=q.final ? [0,1,2,3].filter(t=>q.teams.includes(t) || q.scores[t]) : q.teams;
    const teams=sorted ? [...ranked].sort((a,b)=>q.scores[b]-q.scores[a]) : q.teams;
    const active=q.phase==="ask" ? q.order[q.attempt] : q.phase==="board" ? q.picker : q.history.at(-1)?.team;
    return `<div class="pq-scores">${list(teams,t=>`<div style="--team:${color(t)}" class="${t===active && !sorted ? "pq-active":""}">
      <span>${sorted ? "#"+(1+teams.findIndex(i=>q.scores[i]===q.scores[t]))+" · " : ""}${team(t)}</span>
      <b>${q.scores[t]}</b></div>`)}</div>`;
  }
  function clock(root,q,end=performance.now()+q.remaining) {
    const left=()=>!q.timed ? null : q.paused ? q.remaining : Math.max(0,end-performance.now());
    const node=root.querySelector("[role=timer]");
    function tick() {
      const sec=Math.ceil(left()/1000);
      const text=!q.timed ? D.manual : !sec ? Q.time :
        (q.paused ? D.paused+" · " : "")+Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
      if (node.textContent!==text) node.textContent=text;
    }
    if (node) tick();
    const interval=node && q.timed && !q.paused ? setInterval(tick,100) : null;
    const canvas=root.querySelector("canvas.pq-scene");
    const stop=canvas && (q.phase==="ask" || q.phase==="board" || q.phase==="setup"
      ? partyFetch(canvas,performance.now(),q.duration/1000 || 45,
        {stage:"quiz",clock:left,reverse:!!node && q.attempt%2,paused:q.paused || !node})
      : partyFetch(canvas,performance.now(),q.phase==="results" ? 600 : 8));
    return ()=>{clearInterval(interval);stop?.();};
  }
  function tv(host,q) {
    host.dataset.stage="quiz";
    let body="",heading="",top="";
    if (q.phase==="setup") {
      body=`<strong>${Q.ready}</strong><p>${Q.waiting}</p>`;
    } else if (q.phase==="results") {
      body=`<strong>${q.final ? S.finalScores : Q.results}</strong>${scores(q)}`;
    } else {
      top=scores(q);
      if (q.phase==="board") {
        heading=Q.picks+" · "+team(q.picker)+" · "+q.history.length+"/25";
        body=`<div class="pq-grid">${list(q.categories,(_,i)=>`<div>
          <b>${category(q,i)}</b>${list(q.values,(v,j)=>{
            const h=q.history.find(h=>h.tile===5*i+j);
            return h ? `<span class="pq-used">${h.team===null ? "—" : team(h.team)}</span>` : `<strong>${v}</strong>`;
          })}</div>`)}</div>`;
      } else {
        heading=category(q,Math.floor(q.tile/5))+" · "+q.values[q.tile%5];
        if (q.phase==="ask") {
          body=`<strong>${esc(q.clue)}</strong><p>${q.attempt ? Q.steal : Q.answering} · ${team(q.order[q.attempt])}</p>
            <b role="timer"></b>`;
        } else {
          const h=q.history.at(-1);
          body=`<small>${esc(q.clue)}</small><strong>${esc(q.answer)}</strong><p>${award(q,h)}</p>`;
          if (h.team!==null) body+=`<div class="dp-confetti" aria-hidden="true">${list(Array.from({length:28}),(_,i)=>
            `<i style="--x:${i*31%100}%;--fall:${i%7};--team:${color(h.team)}"></i>`)}</div>`;
        }
      }
    }
    host.innerHTML=`<div class="pq-tv"><div>${top}<h3>${heading}</h3></div>
      <div class="pq-center">${body}</div><canvas class="pq-scene" aria-hidden="true"></canvas></div>`;
    return clock(host,q);
  }

  function phone(root,q,dispatch) {
    const end=performance.now()+q.remaining;
    let stop,selected=new Set(q.teams);
    const go=(action,data={})=>dispatch({action,revision:q.revision,...data});
    function screen(page="",id) {
      stop?.();
      const handlers=[];
      const btn=(text,fn,primary=false,disabled=false)=>
        `<button data-choice="${handlers.push(fn)-1}"${primary?' class="primary"':""}${disabled?" disabled":""}>${text}</button>`;
      const back=()=>btn("‹ "+Q.back,()=>screen());
      const history=()=>q.history.length ? btn(Q.history+" · "+q.history.length+"/25",()=>screen("history")) : "";
      const choices=(action,tile)=>list([...q.teams,null],t=>
        btn(team(t)+(t===null?"":" +"+q.values[tile%5]),()=>go(action,{tile,team:t})));
      const custom=tile=>q.maxPoints ? btn(Q.custom,()=>screen("points",tile)) : "";
      let body="";
      if (page==="points") {
        const previous=q.history.find(h=>h.tile===id);
        const recipient=previous?.team ?? q.order[q.attempt] ?? q.picker;
        body=btn("‹ "+Q.back,()=>previous ? screen("correct",id) : screen())+
          `<h3>${Q.custom} · ${label(q,id)}</h3>
           <label>${S.team}<select>${list(q.teams,t=>
             `<option value="${t}" ${recipient===t?"selected":""}>${team(t)}</option>`)}</select></label>
           <label>${Q.amount}<input inputmode="numeric" pattern="[0-9]+" required size="8"
             value="${previous?.points ?? ""}" placeholder="${q.values[id%5]}"></label>`+
          btn(Q.award,()=>go(previous?"correct":"award",{tile:id,
            team:Number(root.querySelector("select").value),points:Number(root.querySelector("input").value)}),true,true);
      } else if (page==="history") {
        body=back()+`<h3>${Q.history}</h3>`+list([...q.history].reverse(),h=>
          btn(label(q,h.tile)+" · "+award(q,h),()=>screen("correct",h.tile)));
      } else if (page==="correct") {
        body=back()+`<h3>${Q.correct} · ${label(q,id)}</h3>`+custom(id)+choices("correct",id);
      } else if (q.phase==="setup") {
        body=`<h3>${Q.teams}</h3>`+list([0,1,2,3],t=>
          `<label><input type="checkbox" value="${t}" ${selected.has(t)?"checked":""}> ${team(t)}</label>`)
          +btn(Q.begin,()=>go("begin",{teams:[...selected].sort()}),true,selected.size<2);
      } else if (page==="category") {
        body=btn("‹ "+Q.categories,()=>screen())+`<h3>${category(q,id)}</h3>`+list(q.values,(value,j)=>{
          const tile=id*5+j,h=q.history.find(h=>h.tile===tile);
          return btn(value+"<span>"+(h ? team(h.team) : "›")+"</span>",()=>go("pick",{tile}),false,!!h);
        });
      } else if (q.phase==="board") {
        body=`<label>${Q.picks} <select>${list(q.teams,t=>
          `<option value="${t}" ${q.picker===t?"selected":""}>${team(t)}</option>`)}</select></label>`
          +list(q.categories,(_,i)=>{
            const count=5-q.history.filter(h=>Math.floor(h.tile/5)===i).length;
            return btn(category(q,i)+`<span>${count}/5 ›</span>`,()=>screen("category",i),false,!count);
          })+history();
      } else if (q.phase==="ask") {
        const t=q.order[q.attempt],next=q.order[q.attempt+1];
        body=`<h3>${label(q,q.tile)}</h3><p>${esc(q.clue)}</p>
          <div class="pq-answer"><small>${Q.answer}</small><b>${esc(q.answer)}</b></div>
          <div class="dp-row">${q.attempt ? Q.steal : Q.answering} · ${team(t)} <b role="timer"></b></div>
          <small>${list(q.order,(id,i)=>(i?" → ":"")+(i===q.attempt ? "<b>"+team(id)+"</b>" : team(id)))}</small>`;
        if (page==="other") body+=back()+choices("award",q.tile);
        else body+=btn(Q.award+" "+team(t)+" +"+q.values[q.tile%5],()=>go("award",{team:t}),true)
          +(next!==undefined ? btn(Q.pass+" "+team(next),()=>go("pass")) : "")
          +custom(q.tile)+btn(Q.other,()=>screen("other"))+btn(Q.none,()=>go("award",{team:null}))
          +`<div class="dp-actions">${q.timed ? btn(q.paused?D.resume:D.pause,()=>go("timer",{timed:true,paused:!q.paused})) : ""}
            ${btn(q.timed?D.off:D.on,()=>go("timer",{timed:!q.timed,paused:false}))}</div>`
          +btn(q.attempt ? Q.undo : Q.cancel,()=>go("undo"));
      } else if (q.phase==="reveal") {
        body=`<h3>${esc(q.answer)}</h3><strong>${award(q,q.history.at(-1))}</strong>`
          +btn(q.history.length===25 ? Q.finish : Q.board,()=>go("next"),true)
          +btn(Q.correct,()=>screen("correct",q.tile));
      } else body=`<h3>${q.final ? S.finalScores : Q.results}</h3>`+
        (q.final===false ? btn(Q.drawing,()=>go("drawing"),true) : "")+history();
      root.innerHTML=`<div class="pq-phone">${q.phase==="setup"?"":scores(q)}${body}</div>`;
      root.querySelectorAll("[data-choice]").forEach(b=>b.onclick=handlers[b.dataset.choice]);
      const select=root.querySelector("select");
      if (page==="points") {
        const input=root.querySelector("input"),submit=root.querySelector(".primary");
        function update() {
          const n=Number(input.value);
          submit.disabled=!input.validity.valid || !Number.isSafeInteger(n) || n<1 || n>q.maxPoints;
          submit.textContent=Q.award+" "+team(Number(select.value))+(submit.disabled?"":" +"+n);
        }
        input.oninput=select.onchange=update;
        update();
        input.focus();
        input.select();
      } else if (select) select.onchange=()=>go("picker",{team:Number(select.value)});
      root.querySelectorAll("input[type=checkbox]").forEach(el=>el.onchange=()=>{
        if (el.checked) selected.add(+el.value);
        else selected.delete(+el.value);
        root.querySelector("button").disabled=selected.size<2;
      });
      root.ownerDocument.defaultView.scrollTo(0,0);
      stop=clock(root,q,end);
    }
    screen();
    return ()=>stop?.();
  }
  return {tv,phone};
})();
