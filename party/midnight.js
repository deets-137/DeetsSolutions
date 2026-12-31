// Pin the room before paint without changing the visitor's saved look.
(() => {
  "use strict";
  const root=document.documentElement;
  root.dataset.skin="ocean";
  root.dataset.theme="moonlight";
  const art=new Image();
  art.src="/party/skyline.png";

  // The center buildings are Aditya's original 120px DeetsMusic skyline.
  // Draw the city once per viewport size. Only the weather canvas ticks.
  document.addEventListener("DOMContentLoaded",mountCity);
  function mountCity() {
    const main=document.getElementById("main");
    function layer() {
      const canvas=document.createElement("canvas");
      canvas.className="dp-night";
      canvas.setAttribute("aria-hidden","true");
      document.body.append(canvas);
      return canvas;
    }
    const city=layer(),weather=layer();
    const c=city.getContext("2d"),p=weather.getContext("2d");
    const calm=window.matchMedia("(prefers-reduced-motion: reduce)");
    const begin=performance.now();
    let W,H,seed,flakes,frame,last=0;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    function rect(g,x,y,w,h,color) {
      g.fillStyle=color;
      g.fillRect(Math.round(x),Math.round(y),w,h);
    }
    function paint(){
      if (!window.innerHeight || !window.innerWidth) return;
      seed=789;
      H=288;
      W=Math.round(H*window.innerWidth/window.innerHeight);
      for (const can of [city,weather]) {
        can.width=W;
        can.height=H;
      }
      c.imageSmoothingEnabled=false;
      const sky=c.createLinearGradient(0,0,0,213);
      ['#090e26','#171c46','#3a3165','#95537c'].forEach((a,i)=>sky.addColorStop(i/3,a));
      rect(c,0,0,W,H,sky);
      for(let i=0;i<W*.4;i++){
        let x=rand()*W,y=rand()*155;
        rect(c,x,y,1,1,'#fff9');
        if(i%16===0){
          rect(c,x-1,y,3,1,'#fee4bb99');
          rect(c,x,y-1,1,3,'#fee4bb99');
        }
      }
      for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++)if(x*x+y*y<140&&(x-5)**2+(y+4)**2>120)rect(c,W*.72+x,53+y,1,1,'#ffedc3');
      for(let row=0;row<2;row++)for(let x=-6;x<W;){
        let w=6+Math.floor(rand()*17),y=125+row*22+Math.floor(56*rand()),ink=row?'#222444':'#39365b';
        rect(c,x,y,w,240-y,ink);
        rect(c,x+3,y-4,w-6,5,ink);
        for(let i=x+2;i<x+w-1;i+=3)for(let j=y+3;j<218;j+=4)if(rand()<.32)rect(c,i,j,1,2,'#ffa78866');
        x+=w+1;
      }
      const base=222,mid=Math.round(W/2)-60;
      function tower(x,w,h,col,spire){
        let y=base-h;
        rect(c,x,y,w,h,col);
        rect(c,x+w-4,y,4,h,'#0d122899');
        rect(c,x+2,y-3,w-5,3,col);
        rect(c,x+2,y-4,w-5,1,'#dfeaff');
        rect(c,x,y,w,1,'#b3cfee');
        if(spire){
          rect(c,x+5,y-15,1,12,'#0f1635');
          rect(c,x+5,y-16,1,1,'#ff8589');
        }
        for(let a=x+2;a<x+w-5;a+=4)for(let b=y+4;b<base;b+=5)rect(c,a,b,2,3,rand()<.32?'#141837':rand()<.48?'#ffff54':'#fff0c6');
      }
      for(const side of [-1,1]){
        let x=side<0?mid:mid+120;
        while(x>-1&&x<W+1){
          const w=14+Math.floor(rand()*16);
          tower(side<0?x-w:x,w,Math.round(45+rand()*50+Math.abs(x-W/2)/W*52),['#44698f','#713882','#266c66','#353597','#ac435a','#252343'][Math.floor(rand()*6)],rand()<.42);
          x+=side*(w+2);
        }
      }
      // Clip just the buildings so the original square sky does not tile.
      const roof=[[0,44],[10,44],[10,37],[15,37],[15,17],[21,11],[30,11],[30,23],[35,18],[48,18],[48,21],[52,17],[67,17],[67,28],[78,28],[78,27],[86,19],[104,19],[104,33],[120,33]];
      c.save();
      c.translate(mid,base-81);
      c.beginPath();
      c.moveTo(0,81);
      for (const [x,y] of roof) c.lineTo(x,y);
      c.lineTo(120,81);
      c.closePath();
      c.clip();
      if (art.naturalWidth) c.drawImage(art,0,0);
      c.restore();
      for(let i=1;i<roof.length;i++){
        const [x,y]=roof[i-1],[a,b]=roof[i];
        if (y===b) rect(c,mid+x,base-82+y,a-x,1,'#e2edff');
      }
      rect(c,0,base,W,70,'#10172f');
      for(let x=0;x<W;x+=2){
        const h=Math.floor(rand()*6);
        rect(c,x,base-h,2,h+1,'#10172f');
        rect(c,x,base-h,2,1,'#acc6dc');
      }
      for(let x=-4;x<W;x+=13){
        rect(c,x,234,2,25,'#040d21');
        rect(c,x,233,2,1,'white');
      }
      rect(c,0,235,W,2,'#060b1e');
      rect(c,0,234,W,1,'#abbadb');
      rect(c,0,257,W,31,'#1b2843');
      flakes=Array.from({length:W*.74},()=>[rand()*W,rand()*H,4+rand()*11,rand()]);
    }
    function burst(x,y,r,t,colors){
      if(t>2.7)return;
      for(let a=0;a<38;a++){
        let angle=a*2.39996,dist=r*(.52+.48*Math.abs(Math.sin(a*17)));
        for(let k=0;k<7;k++){
          let f=Math.max(0,t-k*.048),d=dist*(1-Math.exp(-2.3*f));
          p.globalAlpha=Math.min(1,(2.7-t)*.68)*(1-k/8);
          rect(p,x+Math.cos(angle)*d,y+Math.sin(angle)*d+5*f*f,1,1,colors[k===0?0:1+(a%2)]);
        }
      }
      p.globalAlpha=1;
    }
    function animate(){
      const t=still()?0:(performance.now()-begin)/1000;
      p.clearRect(0,0,W,H);
      const stage=document.getElementById("stage")?.dataset.stage;
      if(!still() && ["lobby","ready","draw","rest","done"].includes(stage)){
        burst(.148*W,77,43,(t+.62)%5.4,['#fffbd8','#ffb246','#ff7462']);
        burst(.875*W,92,36,(t+1.05)%6.2,['#fffaff','#a892ff','#ff83bc']);
        burst(.61*W,62,28,(t+3.1)%6,['#fff','#76d9ff','#95fff3']);
      }
      for(const [x,y,v,z] of flakes){
        p.globalAlpha=.36+.62*z;let s=z>.92?2:1;
        rect(p,(x+Math.sin(t*.8+x)*3+t*v*.25+W)%W,(y+t*v)%H,s,s,'#eaf6ff');
      }
      p.globalAlpha=1;
    }
    function still() {
      return !main.classList.contains("dp-host") || calm.matches || root.dataset.bgMotion==="off";
    }
    function tick(now) {
      if (!city.isConnected || document.hidden) return;
      if (now-last>=1000/(root.dataset.bgMotion==="reduced"?15:20)) {
        animate();
        last=now;
      }
      if (!still()) frame=window.requestAnimationFrame(tick);
    }
    function refresh() {
      window.cancelAnimationFrame(frame);
      paint();
      if (!flakes) return;
      animate();
      if (!still()) frame=window.requestAnimationFrame(tick);
    }
    function start() {
      // Rooms and the simulator both assign roles after the page loads.
      new MutationObserver(refresh).observe(main,{attributeFilter:["class"]});
      window.addEventListener("resize",refresh);
      document.addEventListener("visibilitychange",refresh);
      calm.addEventListener("change",refresh);
      new MutationObserver(refresh).observe(root,{attributeFilter:["data-bg-motion"]});
      refresh();
    }
    art.decode().then(start,start);
  }
})();
