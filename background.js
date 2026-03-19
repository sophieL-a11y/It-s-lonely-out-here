let myShader;
let fluidSolver, fluidGraphics;
let particles = [];
const numParticles = 1000;

function setup() {
  // 1. Main Canvas in WEBGL for the shader
  createCanvas(windowWidth, windowHeight, WEBGL);
  
  // 2. Offscreen buffer in 2D for the fluid math
  fluidGraphics = createGraphics(windowWidth, windowHeight);
  
  fluidSolver = new NavierStokesSolver();
  for (let i = 0; i < numParticles; i++) {
    particles.push(new Particle());
  }

  myShader = getShader(this._renderer);
}

function draw() {
  updateFluid(); 

  shader(myShader);
  myShader.setUniform('u_resolution', [width, height]);
  myShader.setUniform('u_time', millis() * 0.001);
  myShader.setUniform('u_fluid', fluidGraphics); 
  
  rect(-width/2, -height/2, width, height);
}

function updateFluid() {
  // Interaction logic
  let mDx = (mouseX - pmouseX) * 0.5;
  let mDy = (mouseY - pmouseY) * 0.5;
  let cellX = floor(mouseX / (width / 16));
  let cellY = floor(mouseY / (height / 16));
  
  fluidSolver.applyForce(cellX, cellY, mDx, mDy);
  fluidSolver.tick();

  // Draw to the 2D buffer
  fluidGraphics.background(0, 20); // Creates the trails
  for (let p of particles) {
    p.move(fluidSolver);
    p.display(fluidGraphics, fluidSolver);
  }
}

// --- CORE CLASSES ---

class Particle {
  constructor() {
    this.x = random(width);
    this.y = random(height);
    this.px = this.x;
    this.py = this.y;
  }

  move(solver) {
    this.px = this.x;
    this.py = this.y;
    let v = solver.getVelocity(this.x, this.y);
    this.x += v.x * 20.0; 
    this.y += v.y * 20.0;
    if (this.x < 0 || this.x > width || this.y < 0 || this.y > height) {
      this.x = random(width);
      this.y = random(height);
      this.px = this.x;
      this.py = this.y;
    }
  }

  display(pg, solver) {
    let cellX = floor(this.x / (width / 16));
    let cellY = floor(this.y / (height / 16));
    let vx = solver.getDx(cellX, cellY);
    let vy = solver.getDy(cellX, cellY);
    let speed = sqrt(vx * vx + vy * vy) * 100; 

    // --- WHITER COLOR PROFILE ---
    pg.stroke(200 + speed * 10, 220 + speed * 10, 255, 60);  
    pg.line(this.px, this.py, this.x, this.y);
  }
}

class NavierStokesSolver {
  constructor() {
    this.N = 16;
    this.size = (this.N + 2) * (this.N + 2);
    this.velocityX = new Float32Array(this.size);
    this.velocityY = new Float32Array(this.size);
    this.prevVelX = new Float32Array(this.size);
    this.prevVelY = new Float32Array(this.size);
  }

  index(i, j) { return i + (this.N + 2) * j; }

  applyForce(cellX, cellY, forceX, forceY) {
    let i = cellX + 1; let j = cellY + 1;
    if (i < 1 || i > this.N || j < 1 || j > this.N) return;
    let idx = this.index(i, j);
    this.velocityX[idx] = lerp(this.velocityX[idx], forceX, 0.15);
    this.velocityY[idx] = lerp(this.velocityY[idx], forceY, 0.15);
  }

  tick() {
    let dt = 0.05;    
    let visc = 0.01;  
    this.diffuse(1, this.prevVelX, this.velocityX, visc, dt);
    this.diffuse(2, this.prevVelY, this.velocityY, visc, dt);
    this.project(this.prevVelX, this.prevVelY, this.velocityX, this.velocityY);
    this.advect(1, this.velocityX, this.prevVelX, this.prevVelX, this.prevVelY, dt);
    this.advect(2, this.velocityY, this.prevVelY, this.prevVelX, this.prevVelY, dt);
    this.project(this.velocityX, this.velocityY, this.prevVelX, this.prevVelY);
  }

  diffuse(b, x, x0, diff, dt) {
    let a = dt * diff * this.N * this.N;
    for (let k = 0; k < 20; k++) {
      for (let i = 1; i <= this.N; i++) {
        for (let j = 1; j <= this.N; j++) {
          x[this.index(i, j)] = (x0[this.index(i, j)] + a * (x[this.index(i - 1, j)] + x[this.index(i + 1, j)] + x[this.index(i, j - 1)] + x[this.index(i, j + 1)])) / (1 + 4 * a);
        }
      }
      this.setBoundary(b, x);
    }
  }

  advect(b, d, d0, u, v, dt) {
    let dt0 = dt * this.N;
    for (let i = 1; i <= this.N; i++) {
      for (let j = 1; j <= this.N; j++) {
        let x = i - dt0 * u[this.index(i, j)];
        let y = j - dt0 * v[this.index(i, j)];
        x = constrain(x, 0.5, this.N + 0.5);
        y = constrain(y, 0.5, this.N + 0.5);
        let i0 = floor(x); let i1 = i0 + 1;
        let j0 = floor(y); let j1 = j0 + 1;
        let s1 = x - i0; let s0 = 1 - s1;
        let t1 = y - j0; let t0 = 1 - t1;
        d[this.index(i, j)] = s0 * (t0 * d0[this.index(i0, j0)] + t1 * d0[this.index(i0, j1)]) +
                             s1 * (t0 * d0[this.index(i1, j0)] + t1 * d0[this.index(i1, j1)]);
      }
    }
    this.setBoundary(b, d);
  }

  project(u, v, p, div) {
    for (let i = 1; i <= this.N; i++) {
      for (let j = 1; j <= this.N; j++) {
        div[this.index(i, j)] = -0.5 * (u[this.index(i + 1, j)] - u[this.index(i - 1, j)] + v[this.index(i, j + 1)] - v[this.index(i, j - 1)]) / this.N;
        p[this.index(i, j)] = 0;
      }
    }
    this.setBoundary(0, div); this.setBoundary(0, p);
    for (let k = 0; k < 20; k++) {
      for (let i = 1; i <= this.N; i++) {
        for (let j = 1; j <= this.N; j++) {
          p[this.index(i, j)] = (div[this.index(i, j)] + p[this.index(i - 1, j)] + p[this.index(i + 1, j)] + p[this.index(i, j - 1)] + p[this.index(i, j + 1)]) / 4;
        }
      }
      this.setBoundary(0, p);
    }
    for (let i = 1; i <= this.N; i++) {
      for (let j = 1; j <= this.N; j++) {
        u[this.index(i, j)] -= 0.5 * this.N * (p[this.index(i + 1, j)] - p[this.index(i - 1, j)]);
        v[this.index(i, j)] -= 0.5 * this.N * (p[this.index(i, j + 1)] - p[this.index(i, j - 1)]);
      }
    }
    this.setBoundary(1, u); this.setBoundary(2, v);
  }

  setBoundary(b, x) {
    for (let i = 1; i <= this.N; i++) {
      x[this.index(0, i)] = b == 1 ? -x[this.index(1, i)] : x[this.index(1, i)];
      x[this.index(this.N + 1, i)] = b == 1 ? -x[this.index(this.N, i)] : x[this.index(this.N, i)];
      x[this.index(i, 0)] = b == 2 ? -x[this.index(i, 1)] : x[this.index(i, 1)];
      x[this.index(i, this.N + 1)] = b == 2 ? -x[this.index(i, this.N)] : x[this.index(i, this.N)];
    }
  }

  getVelocity(x, y) {
    let cellW = width / this.N;
    let cellH = height / this.N;
    let gx = constrain((x / cellW) - 0.5, 0, this.N);
    let gy = constrain((y / cellH) - 0.5, 0, this.N);
    let i0 = floor(gx); let j0 = floor(gy);
    let lerpX = gx - i0; let lerpY = gy - j0;
    
    let vx = lerp(this.velocityX[this.index(i0, j0)], this.velocityX[this.index(i0+1, j0)], lerpX);
    let vy = lerp(this.velocityY[this.index(i0, j0)], this.velocityY[this.index(i0+1, j0)], lerpX);
    return { x: vx, y: vy };
  }

  getDx(x, y) { return this.velocityX[this.index(x + 1, y + 1)] || 0; }
  getDy(x, y) { return this.velocityY[this.index(x + 1, y + 1)] || 0; }
}

// --- SHADER FUNCTION ---
function getShader(_renderer) {
  const vert = `
    attribute vec3 aPosition;
    attribute vec2 aTexCoord;
    varying vec2 vTexCoord;

    void main() {
      vTexCoord = aTexCoord; 
      vec4 positionVec4 = vec4(aPosition, 1.0);
      positionVec4.xy = positionVec4.xy * 2.0 - 1.0;
      gl_Position = positionVec4;
    }
  `;

  const frag = `
    precision highp float;

    varying vec2 vTexCoord;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform sampler2D u_fluid; // NEW: The fluid texture

    vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }

    float snoise(vec2 v){
      const vec4 C = vec4(0.211324865405187, 0.366025403784439,
               -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy) );
      vec2 x0 = v -   i + dot(i, C.xx);
      vec2 i1;
      i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod(i, 289.0);
      vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
      + i.x + vec3(0.0, i1.x, 1.0 ));
      vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
        dot(x12.zw,x12.zw)), 0.0);
      m = m*m ;
      m = m*m ;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    float random (vec2 st) {
        return fract(sin(dot(st.xy,
                             vec2(12.9898,78.233)))*
            43758.5453123);
    }

    float circle(in vec2 _st, in float _radius){
        vec2 dist = _st-vec2(0.5);
      return 1.-smoothstep(_radius-(_radius*0.01),
                     _radius+(_radius*0.01),
                     dot(dist,dist)*4.0);
    }

void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy; 
      float aspect = u_resolution.x / u_resolution.y;

      // 1. SAMPLE THE FLUID
      vec4 fluidData = texture2D(u_fluid, vTexCoord);
      float fluidIntensity = length(fluidData.rgb);

      // 2. DISTORT THE COORDINATES
      vec2 distortedUV = uv + (fluidData.rb * 0.15); 
      vec2 sceneCoord = distortedUV;
      sceneCoord.x *= aspect; 

      // --- 3. THE REBALANCED SWIRLS ---
      float swirlMask = pow(uv.y, 0.4); 
      float color = 0.0;
      color += 0.2 * (1.0 - uv.y); 

      float noiseWaves = snoise(vec2(sceneCoord.x * 0.4 + u_time * 0.1, sceneCoord.y * 0.8 + fluidIntensity));
      float swirlDetail = snoise(vec2(sceneCoord.x + noiseWaves * 0.3 + u_time * 0.2, sceneCoord.y * 2.5));
      
      color += swirlDetail * 0.12 * swirlMask;

      // --- 4. GRAIN & FLUID OVERLAY ---
      float grain = random(uv); 
      float sparkles = pow(grain, 12.0) * 0.5; 
      color += sparkles + (grain * 0.04);
      
      color += fluidIntensity * 0.8; 

      // --- 5. ATMOSPHERIC COLORS ---
      vec3 col = vec3(color);
      
      float redShift = (snoise(vec2(sceneCoord.x * 0.3, sceneCoord.y - u_time * 0.15))) * 0.1;
      float blueShift = (snoise(vec2(sceneCoord.x * 0.3, sceneCoord.y - u_time * 0.08))) * 0.45;
      
      col.x += redShift;
      col.z += blueShift + (fluidIntensity * 0.1); 

      col.z += 0.25; 
      col.x -= 0.12; 
      col.y -= 0.15; 
      
      col = smoothstep(0.0, 1.2, col);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  return new p5.Shader(_renderer, vert, frag);
}