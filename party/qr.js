// QR Model 2, version 5-L, byte mode. One data block, fixed mask 0.
// Keep join URLs on the device. A four-module quiet zone surrounds the symbol.
(function(root) {
  function matrix(link) {
    const bytes=new TextEncoder().encode(link);
    if (bytes.length>106) throw RangeError("QR length");
    const bits=[];
    function write(value,count) {
      for (let i=count-1;i>=0;i--) bits.push(value>>i&1);
    }
    write(4,4);
    write(bytes.length,8);
    bytes.forEach(b=>write(b,8));
    write(0,4);
    for (let i=0;bits.length<864;i++) write(i%2 ? 17 : 236,8);
    function mul(x,y) {
      let product=0;
      while (y) {
        if (y&1) product^=x;
        y>>=1;
        x=x&128 ? (x<<1)^0x11d : x<<1;
      }
      return product;
    }
    // Reed-Solomon parity over the QR field.
    let generator=[1], power=1;
    for (let i=0;i<26;i++) {
      const next=[...generator,0];
      generator.forEach((n,j)=>{ next[j+1]^=mul(n,power); });
      generator=next;
      power=mul(power,2);
    }
    const parity=Array(26).fill(0);
    for (let i=0;i<864;i+=8) {
      const factor=bits.slice(i,i+8).reduce((n,b)=>n*2+b,0)^parity.shift();
      parity.push(0);
      for (let j=0;j<26;j++) parity[j]^=mul(generator[j+1],factor);
    }
    parity.forEach(n=>write(n,8));

    const size=37, rows=Array.from({length:size},()=>Array(size).fill(null));
    const put=(x,y,v)=>{ rows[y][x]=!!v; };
    for (let i=0;i<size;i++) {
      put(6,i,i%2===0); put(i,6,i%2===0);
    }
    for (const [x,y] of [[3,3],[33,3],[3,33],[30,30]]) {
      const radius=x===30 ? 2 : 4;
      for (let dy=-radius;dy<=radius;dy++) for (let dx=-radius;dx<=radius;dx++) {
        if (x+dx<0 || y+dy<0 || x+dx>=size || y+dy>=size) continue;
        const d=Math.max(Math.abs(dx),Math.abs(dy));
        put(x+dx,y+dy,radius===2 ? d!==1 : d!==2 && d!==4);
      }
    }
    const format=i=>(0x77c4>>i)&1;
    for (let i=0;i<15;i++) {
      if (i<8) put(8,i<6 ? i : i+1,format(i));
      else put(i===8 ? 7 : 14-i,8,format(i));
      if (i<8) put(36-i,8,format(i));
      else put(8,22+i,format(i));
    }
    put(8,29,true);
    let offset=0, up=true;
    for (let right=36;right>0;right-=2) {
      if (right===6) right--;
      for (let i=0;i<size;i++) {
        const y=up ? 36-i : i;
        for (const x of [right,right-1]) if (rows[y][x]===null) {
          put(x,y,(bits[offset++] || 0)^Number((x+y)%2===0));
        }
      }
      up=!up;
    }
    return rows;
  }
  function paint(canvas,url) {
    const rows=matrix(url),ctx=canvas.getContext("2d");
    canvas.width=canvas.height=(rows.length+8)*8;
    ctx.fillStyle="white";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="black";
    rows.forEach((row,y)=>row.forEach((on,x)=>{ if (on) ctx.fillRect((x+4)*8,(y+4)*8,8,8); }));
  }
  if (typeof module==="object") module.exports=matrix;
  else root.paintPartyQR=paint;
})(globalThis);
