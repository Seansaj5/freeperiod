// A two-colour wood type lockup, with chipped ink at poster resolution.
export async function drawLogo(canvas){
  await document.fonts.load('400 300px Rye');
  const c=canvas.getContext('2d');
  c.lineJoin='round';
  c.textAlign='center';
  c.font='400 300px Rye';
  function print(word,x,y,w,h){
    c.save();
    const m=c.measureText(word);
    c.translate(x,y);
    c.scale(w/m.width,h/m.actualBoundingBoxAscent);
    const stamp=(dy,stroke,fill,thickness)=>{
      c.strokeStyle=stroke;
      c.lineWidth=thickness;
      c.strokeText(word,0,dy);
      c.fillStyle=fill;
      c.fillText(word,0,dy);
    };
    const gradient=c.createLinearGradient(0,-m.actualBoundingBoxAscent,0,0);
    gradient.addColorStop(0,'#fffee0');
    gradient.addColorStop(.49,'#ffeaaf');
    gradient.addColorStop(.5,'#ffdf90');
    gradient.addColorStop(1,'#ffb348');
    stamp(22,'#451405','#451405',36);
    stamp(10,'#451405','#451405',40);
    stamp(17,'#b44019','#ac3715',24);
    stamp(2,'#451405','#451405',25);
    stamp(0,'#ffefa8',gradient,5);
    c.restore();
  }
  print('DUST',660,328,1218,288);
  print('RUN',660,686,919,299);
  for(const x of [111,1209]){
    c.beginPath();
    for(let j=0;j<10;j++){
      let a=j*Math.PI/5, r=j%2?39:85;
      c.lineTo(x+r*Math.sin(a),545-r*Math.cos(a));
    }
    c.closePath();
    c.strokeStyle='#4b1808';
    c.lineWidth=32;
    c.stroke();
    c.fillStyle='#ffbc45';
    c.fill();
  }
  let seed=40228;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  c.globalCompositeOperation='source-atop';
  for(let i=0;i<7300;i++){
    c.fillStyle=random()<.65?'#59230b60':'#fff3ba52';
    c.fillRect(random()*1320,random()*765,random()**6*7+1,random()**5*4+1);
  }
}
