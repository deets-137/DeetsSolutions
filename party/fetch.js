// Original DeetsMusic Windows Happy skin strips. Side frames face left.
// The challenge clock drives the scene, including across the ready → recall seam.
window.partyFetch = (() => {
  const strips={};
  for (const name of ["throw_side","watch_side","run_ball_side","drop_ball_side",
                      "sit_down","grass_tile","ball_small","walk_side","idle_down"]) {
    const img=new Image();
    img.src=name==="walk_side" ? "../assets/sprites/happy/walk_side.png" :
      name==="idle_down" ? "/assets/sprites/deets/idle_down.png" : "/party/fetch/"+name+".png";
    strips[name]=img;
  }

  return function play(canvas, start, seconds=23) {
    const ctx=canvas.getContext("2d");
    if (!ctx) return ()=>{};
    const calm=matchMedia("(prefers-reduced-motion: reduce)");
    let frame, last=-1;
    const floor=92;
    // Deets' 64px strips have six transparent rows below the shoes.
    // Set the soles two pixels into the sparse top of the grass.
    const deetsOffset=8;
    canvas.height=108;
    function sprite(name,index,x,right=false) {
      const image=strips[name];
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
    function paint(elapsed) {
      const w=canvas.width;
      ctx.clearRect(0,0,w,canvas.height);
      if (strips.grass_tile.naturalWidth) {
        for (let x=0;x<w;x+=128) ctx.drawImage(strips.grass_tile,x,floor-1);
      }
      const deets=Math.max(18,Math.round(w*.09)), home=deets+32;
      const cycle=seconds/Math.round(seconds/7.5), pass=Math.floor(elapsed/cycle)%3;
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
    function draw() {
      if (!canvas.isConnected) return;
      const elapsed=Math.max(0,(performance.now()-start)/1000);
      const step=Math.floor(elapsed*30);
      if (step!==last && canvas.clientHeight) {
        last=step;
        const width=Math.max(132,Math.round(108*canvas.clientWidth/canvas.clientHeight));
        if (canvas.width!==width) canvas.width=width;
        paint(elapsed);
      }
      if (!calm.matches && elapsed<seconds) frame=requestAnimationFrame(draw);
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
    return ()=>{
      resize.disconnect();
      calm.removeEventListener("change",redraw);
      cancelAnimationFrame(frame);
    };
  };
})();
