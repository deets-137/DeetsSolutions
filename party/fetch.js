// Original DeetsMusic Windows Happy skin strips. Side frames face left.
// The challenge clock drives the scene, including across the ready → recall seam.
window.partyFetch = (() => {
  const strips={};
  for (const name of ["throw_side","watch_side","run_ball_side","drop_ball_side",
                      "sit_down","grass_tile","ball_small","walk_side","idle_down","deets_walk"]) {
    const img=new Image();
    img.src=name==="deets_walk" ? "/assets/sprites/deets/walk_side.png" :
      name==="walk_side" ? "../assets/sprites/happy/walk_side.png" :
      name==="idle_down" ? "/assets/sprites/deets/idle_down.png" : "/party/fetch/"+name+".png";
    strips[name]=img;
  }

  return function play(canvas, start, seconds=23, scene=null) {
    const ctx=canvas.getContext("2d");
    if (!ctx) return ()=>{};
    const calm=matchMedia("(prefers-reduced-motion: reduce)");
    let frame, last=-1,person=-16,pup=-16;
    const floor=92;
    // Deets' 64px strips have six transparent rows below the shoes.
    // Set the soles two pixels into the sparse top of the grass.
    const deetsOffset=8;
    canvas.height=108;
    function sprite(name,index,x,right=false) {
      const image=strips[name];
      if (image.naturalHeight===64) person=x;
      else pup=x;
      if (!image.naturalWidth) return;
      const h=image.naturalHeight;
      ctx.save();
      ctx.translate(Math.round(x),floor+(h===64 ? deetsOffset : 0));
      if (right) ctx.scale(-1,1);
      ctx.drawImage(image,index*32,0,32,h,-16,-h,32,h);
      ctx.restore();
    }
    function ball(x,height) {
      if (strips.ball_small.naturalWidth) ctx.drawImage(strips.ball_small,Math.round(x)-2,floor-Math.round(height)-4);
    }
    function grass() {
      const w=canvas.width;
      ctx.clearRect(0,0,w,canvas.height);
      if (strips.grass_tile.naturalWidth) {
        for (let x=0;x<w;x+=128) ctx.drawImage(strips.grass_tile,x,floor-1);
      }
    }
    function walk(name,from,to,fraction) {
      const distance=(to-from)*fraction;
      sprite(name,Math.floor(Math.abs(distance)/6)%4,from+distance,to>from);
    }
    function leave(x,y,t) {
      // Keep their spacing until Deets has cleared the left edge.
      const distance=(Math.max(x,y)+18)*Math.min(1,t);
      walk("deets_walk",x,x-distance,1);
      walk("walk_side",y,y-distance,1);
    }
    function paint(elapsed,manual) {
      grass();
      const w=canvas.width;
      const deets=Math.max(18,Math.round(w*.09)), home=deets+32;
      if (scene?.stage==="quiz") {
        const end=w-24, reverse=scene.reverse;
        const progress=calm.matches || manual ? 0 : Math.min(1,elapsed/seconds);
        const from=reverse ? end : home, to=reverse ? home : end;
        const still=calm.matches || manual || scene.paused || progress===1;
        if (!still && !reverse && elapsed<.5) sprite("throw_side",Math.floor(elapsed*8),deets,true);
        else sprite("idle_down",0,deets);
        if (still) sprite("sit_down",0,from+(to-from)*progress);
        else walk("walk_side",from,to,progress);
        const flight=still || reverse ? 1 : Math.min(1,Math.max(0,elapsed-.25));
        if (elapsed>=.25 || flight===1)
          ball(deets+10+(to-deets-10)*flight,37*(1-flight)+172*flight*(1-flight));
        return;
      }
      let playTime=seconds;
      if (scene && !calm.matches) {
        const {stage,entrance=1}=scene;
        if (stage!=="draw") {
          const progress=Math.max(0,Math.min(1,(elapsed-(stage==="ready" ? 2 : .5))/1.8));
          canvas.entrance=progress;
          if (stage==="rest" && !manual && elapsed>=3.25) {
            leave(deets,home,(elapsed-3.25)/1.65);
          } else {
            sprite("sit_down",0,home);
            if (progress<1) walk("deets_walk",-16,deets,progress);
            else sprite("idle_down",0,deets);
          }
          return;
        }
        // A manual Start drawing may interrupt the entrance.
        const intro=(1-entrance)*1.8;
        if (elapsed<intro) {
          walk("deets_walk",-16,deets,entrance+elapsed/1.8);
          sprite("sit_down",0,home);
          return;
        }
        if (!manual && elapsed>=seconds-2) {
          leave(deets,home,(elapsed-seconds+2)/1.9);
          return;
        }
        elapsed-=intro;
        playTime-=intro+2;
      }
      const cycle=playTime/Math.max(1,Math.round(playTime/7.5)), pass=Math.floor(elapsed/cycle)%3;
      const t=elapsed%cycle;
      const target=home+(w-home-28)*[.84,1,.72][pass];
      const distance=target-12-home;
      const travel=Math.min(2.85,Math.max(1.35,distance/70));
      const run=t-.25, back=run-travel-.16;
      if (calm.matches || back>=travel+.375) {
        sprite("idle_down",0,deets);
        sprite("sit_down",0,home);
        ball(home-14,0);
        return;
      }
      if (t<.5) sprite("throw_side",Math.floor(t*8),deets,true);
      else sprite("watch_side",Math.floor(t*2)%2,deets,true);
      if (run<0) {
        sprite("sit_down",0,home);
        return;
      }
      if (back<0) {
        const flight=Math.min(1,run/.95);
        const bounce=Math.max(0,(run-.95)/.3);
        const height=(45-deetsOffset)*(1-flight)+172*flight*(1-flight)+32*bounce*Math.max(0,1-bounce);
        ball(deets+10+(target-deets-10)*flight,height);
        const progress=Math.min(1,run/travel);
        sprite("walk_side",Math.floor(distance*progress/7)%4,home+distance*progress,true);
      } else if (back<travel) {
        const progress=back/travel;
        sprite("run_ball_side",Math.floor(distance*progress/7)%4,home+distance*(1-progress));
      } else {
        sprite("drop_ball_side",Math.floor((back-travel)*8),home);
      }
    }
    let manualStart=start;
    function draw() {
      if (!canvas.isConnected) return;
      const now=performance.now(),left=scene?.clock();
      if (left!=null) manualStart=now-(seconds*1000-left);
      const elapsed=Math.max(0,(now-manualStart)/1000);
      const step=Math.floor(elapsed*30);
      if (step!==last && canvas.clientHeight) {
        last=step;
        const width=Math.max(132,Math.round(108*canvas.clientWidth/canvas.clientHeight));
        if (canvas.width!==width) canvas.width=width;
        paint(elapsed,left===null);
      }
      if (!calm.matches && (scene || elapsed<seconds)) frame=requestAnimationFrame(draw);
    }
    function redraw() {
      cancelAnimationFrame(frame);
      last=-1;
      draw();
    }
    const resize=new ResizeObserver(redraw);
    resize.observe(canvas);
    calm.addEventListener("change",redraw);
    redraw();
    return (earlyVote=false)=>{
      resize.disconnect();
      calm.removeEventListener("change",redraw);
      cancelAnimationFrame(frame);
      // A host skip or the last submission can end fetch mid-stride. Let
      // the sprites leave over the incoming ballot without holding up voting.
      if (!earlyVote || !scene || calm.matches || Math.max(person,pup)<=-14) return;
      const doc=canvas.ownerDocument,rect=canvas.getBoundingClientRect();
      const x=person,y=pup,since=performance.now();
      canvas.removeAttribute("id");
      canvas.className="dp-walk-off";
      Object.assign(canvas.style,{left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px"});
      doc.body.append(canvas);
      function exit() {
        const t=(performance.now()-since)/850;
        if (t>=1 || !canvas.isConnected) return canvas.remove();
        grass();
        leave(x,y,t);
        canvas.style.opacity=Math.min(1,(1-t)*4);
        requestAnimationFrame(exit);
      }
      exit();
    };
  };
})();
