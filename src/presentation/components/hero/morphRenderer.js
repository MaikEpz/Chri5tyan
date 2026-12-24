// Funde una imagen en otra deformandolas despacio con ruido, como tinta en agua. WebGL directo, sin librerias.
const VERTEX = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const FRAGMENT = `precision highp float;
varying vec2 v;
uniform sampler2D a,b;
uniform float t,m,w,k;
uniform vec2 r,sa,sb;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float o(vec2 p){return n(p)*.6+n(p*2.1+7.)*.28+n(p*4.3+3.)*.12;}
vec2 fit(vec2 u,vec2 s,float z){float A=r.x/r.y,B=s.x/s.y;vec2 q=A>B?vec2(1.,B/A):vec2(A/B,1.);return (u-.5)*q/z+.5;}
void main(){
 vec2 u=v;vec2 q=vec2(u.x*r.x/r.y,u.y);
 float f=o(q*1.5+vec2(0.,t*.03));
 vec2 d=vec2(o(q*1.9+11.+t*.02),o(q*1.9+37.-t*.02))-.5;
 float e=smoothstep(0.,1.,clamp(m*1.7-f*.7,0.,1.));
 float z=1.03+.03*sin(t*.11)*w;
 vec3 A=texture2D(a,fit(u+d*m*.42*w,sa,z+m*.16*w)).rgb;
 vec3 B=texture2D(b,fit(u-d*(1.-m)*.42*w,sb,z+(1.-m)*.16*w)).rgb;
 vec3 c=mix(A,B,w>.5?e:m);
 c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.028*w;
 gl_FragColor=vec4(c*k,1.);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

export function createMorphRenderer(canvas) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const attribute = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const uniform = Object.fromEntries(["a", "b", "t", "m", "w", "k", "r", "sa", "sb"].map((name) => [name, gl.getUniformLocation(program, name)]));
  gl.uniform1i(uniform.a, 0);
  gl.uniform1i(uniform.b, 1);

  const makeTexture = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT ?? gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) {
      gl.texParameteri(gl.TEXTURE_2D, key, key === gl.TEXTURE_WRAP_S ? gl.CLAMP_TO_EDGE : value);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([23, 22, 26]));
    return { texture, size: [1, 1] };
  };
  let from = makeTexture();
  let to = makeTexture();

  return {
    // Prepara la siguiente imagen; la que se veia pasa a ser el origen.
    push(image) {
      [from, to] = [to, from];
      gl.bindTexture(gl.TEXTURE_2D, to.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      to.size = [image.naturalWidth || image.width, image.naturalHeight || image.height];
    },
    draw({ time, mix, warp, shade }) {
      const ratio = Math.min(globalThis.devicePixelRatio || 1, 1.25);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, to.texture);
      gl.uniform1f(uniform.t, time);
      gl.uniform1f(uniform.m, mix);
      gl.uniform1f(uniform.w, warp);
      gl.uniform1f(uniform.k, shade);
      gl.uniform2f(uniform.r, width, height);
      gl.uniform2f(uniform.sa, ...from.size);
      gl.uniform2f(uniform.sb, ...to.size);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
