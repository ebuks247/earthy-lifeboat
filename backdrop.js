// The moving blend of green, black, red, yellow and white that sits behind the page.
// It is one small WebGL drawing, stretched to fill the screen, and it stops when nothing shows it.
{
  const c = document.getElementById('backdrop'), opts = { antialias: false, alpha: false };
  // A computer without a working graphics chip gets one still picture, because redrawing it would freeze the page.
  const quick = c.getContext('webgl', { ...opts, failIfMajorPerformanceCaveat: true }), gl = quick || c.getContext('webgl', opts);
  const still = !quick || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (gl) {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, `precision mediump float;uniform vec2 r;uniform float t;
      float band(float x,float at,float w){return smoothstep(w,0.,abs(x-at));}
      void main(){
        vec2 u=gl_FragCoord.xy/r; float asp=r.x/r.y; vec2 q=vec2(u.x*asp,u.y);
        float w=.16*sin(q.x*1.5+t*.32)+.09*sin(q.x*3.1-t*.24+q.y*1.8)+.05*sin(q.y*6.+t*.4);
        float x=asp>1.?u.x*.95+u.y*.62+w:u.x*.75+(1.-u.y)*1.05+w*.7;   // on phones the colours run along the bottom
        vec3 black=vec3(.02,.045,.03),deep=vec3(.012,.20,.105),green=vec3(.02,.43,.21),red=vec3(.80,.08,.11),yellow=vec3(1.,.76,.08),white=vec3(.97,.98,.94);
        vec3 col=mix(black,deep,smoothstep(.05,.55,x));
        col=mix(col,green,smoothstep(.45,.95,x));
        col=mix(col,black,band(x,1.02,.11)*.92);
        col=mix(col,red,band(x,1.13,.095));
        col=mix(col,yellow,band(x,1.255,.085));
        col=mix(col,white,band(x,1.345,.05));
        col=mix(col,green,smoothstep(1.36,1.46,x));
        float fold=.5+.5*sin(x*34.+sin(q.y*3.+t*.3)*1.6); col*=.88+.16*fold;
        gl_FragColor=vec4(col,1.);
      }`));
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const R = gl.getUniformLocation(p, 'r'), T = gl.getUniformLocation(p, 't');
    let last = 0;
    const paint = ms => { gl.uniform2f(R, c.width, c.height); gl.uniform1f(T, ms / 1000 + 4); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const size = () => { c.width = Math.max(2, innerWidth * .6 | 0); c.height = Math.max(2, innerHeight * .6 | 0); gl.viewport(0, 0, c.width, c.height); paint(last); };
    const shown = () => [...document.querySelectorAll('.win')].some(e => { const b = e.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; });
    size(); addEventListener('resize', size);
    if (!still) requestAnimationFrame(function loop(ms) {
      if (ms - last > 32 && !document.hidden && shown()) { last = ms; paint(ms); }
      requestAnimationFrame(loop);
    });
  }
}
