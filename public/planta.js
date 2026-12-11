// ===== BASE AURORA — PLANTA NAVAL DEFINITIVA =====
// Vista cenital de un destructor: proa afilada, popa redonda, pasillo en anillo,
// sala circular de Reuniones en el centro y camarotes/máquinas/hangar a los lados.
// Mantiene EXACTAMENTE la API pública de base.js para no tocar la lógica de misiones.

import { pintarAvatar } from "./avatares.js";

const W = 1200;   // lienzo lógico
const H = 760;
const CX = 600, CY = 380;

// ---------- salas (planta) ----------
// Coordenadas en el lienzo lógico, ya en vista cenital.
export const SALAS = {
  puente:        { id:"puente",        nombre:"PUENTE DE MANDO",       corto:"PUENTE",         x:420, y:78,  w:360, h:92,  color:"#ffc857", forma:"rect",   tipo:"puente" },
  torre:         { id:"torre",         nombre:"TORRE DE VIGILANCIA",   corto:"TORRES",         x:860, y:132, w:160, h:102, color:"#ff8f6b", forma:"rect",   tipo:"torre" },
  boveda:        { id:"boveda",        nombre:"BÓVEDA DE DATOS",       corto:"BÓVEDA",         x:860, y:244, w:160, h:94,  color:"#5cf5a0", forma:"rect",   tipo:"boveda" },
  dormitorio:    { id:"dormitorio",    nombre:"CAMAROTES",             corto:"CAMAROTES",      x:860, y:348, w:160, h:112, color:"#a5b4fc", forma:"rect",   tipo:"dormitorio" },
  almacen:       { id:"almacen",       nombre:"ALMACÉN / MUNICIÓN",    corto:"ALMACÉN",        x:860, y:470, w:160, h:110, color:"#ff9d5c", forma:"rect",   tipo:"almacen" },
  comedor:       { id:"comedor",       nombre:"COCINA Y COMEDOR",      corto:"COCINA",         x:520, y:588, w:160, h:90,  color:"#ffe08a", forma:"rect",   tipo:"comedor" },
  maquinas:      { id:"maquinas",      nombre:"SALA DE MÁQUINAS",      corto:"MÁQUINAS",       x:300, y:520, w:210, h:160, color:"#ff7a45", forma:"rect",   tipo:"maquinas" },
  radio:         { id:"radio",         nombre:"COMUNICACIONES",        corto:"COMUNICACIONES", x:175, y:190, w:175, h:140, color:"#e879f9", forma:"rect",   tipo:"radio" },
  angar:         { id:"angar",         nombre:"HANGAR",                corto:"HANGAR",         x:95,  y:350, w:205, h:190, color:"#6cb8ff", forma:"rect",   tipo:"angar" },
  reunion:       { id:"reunion",       nombre:"SALA DE REUNIONES",     corto:"REUNIONES",      x:CX,  y:CY,  r:150,      color:"#f5b942", forma:"circulo", tipo:"reunion" },
};

export const DESCRIPCION = {
  puente:"Consolas, timón y ventanales al mar. Aquí se dan las órdenes.",
  torre:"Vigilancia y sensores del buque.",
  boveda:"Datos, claves y registro de la flota.",
  dormitorio:"Literas en fila para la tripulación.",
  almacen:"Cajas, barriles y estiba de munición.",
  comedor:"Cocina y mesa caliente para la tripulación.",
  maquinas:"Tuberías, válvulas y motores principales.",
  radio:"Antenas, operadores y tráfico de communications.",
  angar:"Cubierta de vuelo con lancha de desembarco.",
  reunion:"Mesa redonda para ocho. El núcleo protegido del buque.",
};

export const PUESTOS = {
  almirante:      { x:600, y:120, sala:"puente",     cama:{ x:880, y:400 } },
  hacker:         { x:900, y:290, sala:"boveda",     cama:{ x:910, y:400 } },
  ingeniero:      { x:380, y:600, sala:"maquinas",   cama:{ x:880, y:440 } },
  comunicaciones: { x:250, y:260, sala:"radio",      cama:{ x:880, y:480 } },
  navegante:      { x:190, y:430, sala:"angar",      cama:{ x:880, y:415 } },
  intendencia:    { x:900, y:540, sala:"almacen",    cama:{ x:910, y:460 } },
  vigia:          { x:900, y:180, sala:"torre",      cama:{ x:880, y:380 } },
};

export const ASIENTOS = [
  { x:600, y:318 }, { x:680, y:340 }, { x:700, y:400 },
  { x:680, y:462 }, { x:600, y:482 }, { x:524, y:462 },
  { x:504, y:400 }, { x:524, y:340 },
];

export const PUNTOS = {
  comedor: ASIENTOS.slice(0,4),
  almorzar: ASIENTOS.slice(0,4),
  dormir: Object.values(PUESTOS).map((p) => ({ x:p.cama.x, y:p.cama.y })),
  cubierta: [{x:640,y:95},{x:700,y:95},{x:760,y:95},{x:520,y:95},{x:580,y:95}],
  patronaje: [{x:600,y:230},{x:600,y:520}],
  proa: [{x:70,y:CY-20},{x:70,y:CY+20}],
  fumar: [{x:70,y:CY-24},{x:70,y:CY},{x:70,y:CY+24}],
  popa: [{x:1110,y:110},{x:1110,y:CY},{x:1090,y:650}],
};

export const GX = W, GY = H;
export const W_MUNDO = W, H_MUNDO = H;

const col = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;
};
const dentro = (x,y,s) => s.forma === "circulo"
  ? Math.hypot(x-s.x, y-s.y) <= s.r
  : x>=s.x && x<=s.x+s.w && y>=s.y && y<=s.y+s.h;

function curvaHull(ctx) {
  // casco visto desde arriba: proa a la izquierda, popa a la derecha
  ctx.beginPath();
  ctx.moveTo(18, CY);
  ctx.bezierCurveTo(80, 150, 240, 66, 480, 62);
  ctx.lineTo(920, 62);
  ctx.bezierCurveTo(1080, 70, 1160, 210, 1178, CY);
  ctx.bezierCurveTo(1160, 550, 1080, 690, 920, 698);
  ctx.lineTo(480, 698);
  ctx.bezierCurveTo(240, 694, 80, 610, 18, CY);
  ctx.closePath();
}

export class Base {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.zoom = 1; this.zoomMin = 0.18;
    this.camX = 0; this.camY = 0; this.camTX = 0; this.camTY = 0; this.zoomT = 1;
    this.t = 0; this.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.velocidad = 1; this.panelAbierto = false; this.noche = false; this.lluvia = false;
    this.hover = null; this.salaSel = null;
    this.entidades = []; this.enlaces = []; this.efectos = []; this.particulas = []; this.chispas = [];
    this.radar = 0; this.entrega = null; this.salaAlarma = null; this._enfocoHasta = 0;
    this._etiquetas = [];
    this.estatico = document.createElement("canvas");
    this.estatico.width = W; this.estatico.height = H;
    this.est = this.estatico.getContext("2d");
    this.redimensionar();
    window.addEventListener("resize", () => this.redimensionar());
    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => this.redimensionar());
      this._ro.observe(this.cv);
    }
    this.renderEstatico();
    this.encajar();
    this.camTX = this.camX; this.camTY = this.camY; this.zoomT = this.zoom;
    this._ultimo = performance.now();
    this._loop = (now) => {
      const dt = Math.min(60, now - this._ultimo); this._ultimo = now;
      this.render(dt); requestAnimationFrame(this._loop);
    };
    requestAnimationFrame(this._loop);
    this.instalarEventos();
  }

  // ---------- API de cámara (idéntica a base.js) ----------
  redimensionar() {
    const r = this.cv.getBoundingClientRect();
    this.W = Math.max(1, Math.round(r.width)); this.H = Math.max(1, Math.round(r.height));
    this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr);
    if (this._wEncajada !== this.W || this._hEncajada !== this.H) this.encajar(true);
  }
  encajar(snap = false) {
    if (!this.W || !this.H) return;
    const z = Math.max(this.zoomMin, Math.min(this.W / (W + 40), this.H / (H + 40)));
    this.zoomT = z;
    this.camTX = (this.W - W*z)/2; this.camTY = (this.H - H*z)/2;
    if (snap) { this.zoom = z; this.camX = this.camTX; this.camY = this.camTY; }
    this._wEncajada = this.W; this._hEncajada = this.H;
  }
  setPanel(on) { this.panelAbierto = !!on; this.encajar(); }
  setLluvia(on) { this.lluvia = !!on; }
  centrar() { this.encajar(); }
  centrarAgente(id) {
    const e = this.entidades.find((k) => k.id === id);
    if (!e) return;
    this.camTX = this.W/2 - e.gx*this.zoomT; this.camTY = this.H/2 - e.gy*this.zoomT;
  }
  enfocar(ids, ms = 5000) {
    const es = this.entidades.filter((e) => ids.includes(e.id));
    if (!es.length) return;
    const x = es.reduce((n,e)=>n+e.gx,0)/es.length, y = es.reduce((n,e)=>n+e.gy,0)/es.length;
    this.camTX = this.W/2 - x*this.zoomT; this.camTY = this.H/2 - y*this.zoomT;
    this.zoomT = Math.max(this.zoom, Math.min(1.5, this.zoom*1.5));
    this._enfocoHasta = this.t + ms;
  }
  proyectar(gx, gy, gz = 0) { return { x:gx, y:gy - (gz || 0)*0.02 }; }
  inversa(sx, sy) { return { x:(sx - this.camX)/this.zoom, y:(sy - this.camY)/this.zoom }; }

  // ---------- API de entidades ----------
  agregarEntidad(e) { e.z = 1; this.entidades.push(e); return e; }
  salaEn(x, y) { for (const s of Object.values(SALAS)) if (dentro(x,y,s)) return s.id; return null; }
  calcularRuta(e, tx, ty) { return [{x:tx,y:ty}]; }
  moverA(id, x, y, cb) {
    const e = this.entidades.find((k) => k.id === id);
    if (!e) return;
    e.destino = {x,y,cb};
  }
  activar(id, on) { const e = this.entidades.find(k=>k.id===id); if (e) e.activo = !!on; }
  decir(id, texto, ms = 4500) {
    const e = this.entidades.find(k=>k.id===id);
    if (e) { e.globo = texto; e.globoHasta = this.t + ms; }
  }
  expresar(id, nombre, ms = 2200) {
    const e = this.entidades.find(k=>k.id===id);
    if (e) { e.emo = nombre; e.emoHasta = this.t + ms; }
  }
  enlace(de, a, ms = 2800) { this.enlaces.push({de,a,hasta:this.t+ms}); }
  destello(x, y, color, n = 14) {
    for (let i=0;i<n;i++) this.chispas.push({x,y,vx:(Math.random()-.5)*3,vy:(Math.random()-.5)*3,c:color,vida:1});
  }

  actualizar(dt) {
    const f = dt/16;
    this.camX += (this.camTX-this.camX)*Math.min(1,.08*f);
    this.camY += (this.camTY-this.camY)*Math.min(1,.08*f);
    this.zoom += (this.zoomT-this.zoom)*Math.min(1,.06*f);
    if (this._enfocoHasta && this.t > this._enfocoHasta) { this._enfocoHasta = 0; this.encajar(); }
    for (const e of this.entidades) {
      if (e.destino) {
        const dx = e.destino.x-e.gx, dy = e.destino.y-e.gy, d = Math.hypot(dx,dy);
        if (d < 3) { e.gx=e.destino.x; e.gy=e.destino.y; const cb=e.destino.cb; e.destino=null; if (cb) cb(); }
        else { const v = 1.6*(this.velocidad||1); e.gx += dx/d*v; e.gy += dy/d*v; }
      }
    }
    this.enlaces = this.enlaces.filter(l => l.hasta > this.t);
    this.chispas = this.chispas.filter(c => (c.vida -= .02*f) > 0);
    for (const c of this.chispas) { c.x+=c.vx*f; c.y+=c.vy*f; }
  }

  // ---------- dibujo estático ----------
  renderEstatico() {
    const c = this.est;
    c.clearRect(0,0,W,H);
    // mar y sombra del casco
    c.save(); curvaHull(c);
    c.shadowColor = "rgba(0,0,0,.75)"; c.shadowBlur = 40; c.shadowOffsetY = 18;
    c.fillStyle = "#0a1220"; c.fill(); c.restore();
    curvaHull(c); c.fillStyle = "#121d2e"; c.fill();
    c.lineWidth = 6; c.strokeStyle = "#263b55"; c.stroke();
    curvaHull(c); c.lineWidth = 2; c.strokeStyle = "rgba(120,200,235,.35)"; c.stroke();

    // cubierta interior + mamparos: las salas dejan de flotar
    c.save(); curvaHull(c); c.clip();
    c.fillStyle = "#172437"; c.fillRect(60,66,W-120,H-132);
    c.strokeStyle = "rgba(120,165,205,.10)"; c.lineWidth = 1;
    for (let x=80;x<W-60;x+=40){c.beginPath();c.moveTo(x,60);c.lineTo(x,H-60);c.stroke();}
    for (let y=80;y<H-60;y+=40){c.beginPath();c.moveTo(60,y);c.lineTo(W-60,y);c.stroke();}
    // mamparos longitudinales gruesos
    c.strokeStyle="#2b3d56";c.lineWidth=3;
    for (const yy of [176, 232, 456, 580]){c.beginPath();c.moveTo(90,yy);c.lineTo(1110,yy);c.stroke();}
    c.restore();

    // proa (izquierda): led de navegación
    c.fillStyle = "#ffd479";
    c.beginPath(); c.arc(40, CY, 6, 0, Math.PI*2); c.fill();
    // popa (derecha): hélice
    c.save(); c.translate(1140, CY); c.strokeStyle = "#9aa9bd"; c.lineWidth = 5;
    for (let i=0;i<3;i++) { c.rotate(Math.PI*2/3); c.beginPath(); c.ellipse(22,0,26,7,0,0,Math.PI*2); c.stroke(); }
    c.restore();

    // pasillo en anillo alrededor de Reuniones
    c.beginPath(); c.arc(CX,CY,190,0,Math.PI*2);
    c.lineWidth = 46; c.strokeStyle = "#1b2940"; c.stroke();
    c.beginPath(); c.arc(CX,CY,190,0,Math.PI*2);
    c.lineWidth = 1.5; c.strokeStyle = "rgba(120,200,235,.28)"; c.stroke();
    // flechas del pasillo
    c.fillStyle = "rgba(140,210,240,.45)";
    for (let i=0;i<16;i++) {
      const a = i*Math.PI*2/16;
      const x = CX+Math.cos(a)*190, y = CY+Math.sin(a)*190;
      c.save(); c.translate(x,y); c.rotate(a+Math.PI/2);
      c.beginPath(); c.moveTo(-5,-4); c.lineTo(5,0); c.lineTo(-5,4); c.closePath(); c.fill(); c.restore();
    }

    // salas
    const orden = Object.values(SALAS).filter(s=>s.forma==="rect").concat([SALAS.reunion]);
    for (const s of orden) this.dibujarSala(s, c);

    // ojos de buey a lo largo del casco
    c.fillStyle = "rgba(160,225,255,.5)";
    for (let i=0;i<26;i++) {
      const x = 130 + i*39, y1 = 74 + Math.sin(i/26*Math.PI)*-2, y2 = 686 + Math.sin(i/26*Math.PI)*2;
      c.beginPath(); c.arc(x,y1,2.6,0,Math.PI*2); c.fill();
      c.beginPath(); c.arc(x,y2,2.6,0,Math.PI*2); c.fill();
    }
  }

  dibujarSala(s, c) {
    c.save();
    if (s.forma === "circulo") {
      c.beginPath(); c.arc(s.x,s.y,s.r,0,Math.PI*2);
      c.fillStyle = "#3a2c17"; c.fill();
      c.lineWidth = 9; c.strokeStyle = "#6b5330"; c.stroke();
      c.lineWidth = 2; c.strokeStyle = col(s.color,.7); c.stroke();
      // mesa redonda para 8
      c.beginPath(); c.arc(s.x,s.y,74,0,Math.PI*2);
      c.fillStyle = "#7a5a2c"; c.fill(); c.lineWidth=3; c.strokeStyle="#b78a45"; c.stroke();
      c.beginPath(); c.arc(s.x,s.y,54,0,Math.PI*2);
      c.fillStyle = "#9a7440"; c.fill();
      for (const a of ASIENTOS) {
        const dx=a.x-s.x, dy=a.y-s.y, ang=Math.atan2(dy,dx);
        const x=s.x+Math.cos(ang)*92, y=s.y+Math.sin(ang)*92;
        c.save(); c.translate(x,y); c.rotate(ang+Math.PI/2);
        c.fillStyle="#2b3444"; c.fillRect(-9,-7,18,14); c.fillStyle="#46536a"; c.fillRect(-9,-9,18,4);
        c.restore();
      }
      this.etiqueta(s.corto, s.x, s.y-118, s.color, c);
    } else {
      c.fillStyle = "#162336"; c.fillRect(s.x,s.y,s.w,s.h);
      c.lineWidth = 3; c.strokeStyle = "#2c405c"; c.strokeRect(s.x,s.y,s.w,s.h);
      c.fillStyle = col(s.color,.10); c.fillRect(s.x,s.y,s.w,s.h);
      // puerta hacia el pasillo (marco + manija)
      const lado = this.ladoPasillo(s);
      this.dibujarPuerta(s, lado, c);
      this.detalleSala(s, c);
      this.etiqueta(s.corto, s.x+s.w/2, s.y+16, s.color, c);
    }
    c.restore();
  }

  ladoPasillo(s) {
    const cx = s.x+s.w/2, cy = s.y+s.h/2;
    if (cx < CX-40) return "der";
    if (cx > CX+40) return "izq";
    if (cy < CY) return "aba";
    return "arr";
  }
  dibujarPuerta(s, lado, c) {
    let x,y,w,h;
    if (lado==="der") { x=s.x+s.w-6; y=s.y+s.h/2-18; w=12; h=36; }
    else if (lado==="izq") { x=s.x-6; y=s.y+s.h/2-18; w=12; h=36; }
    else if (lado==="aba") { x=s.x+s.w/2-18; y=s.y+s.h-6; w=36; h=12; }
    else { x=s.x+s.w/2-18; y=s.y-6; w=36; h=12; }
    c.fillStyle="#0a111e"; c.fillRect(x,y,w,h);
    c.lineWidth=2; c.strokeStyle="#8aa3bd"; c.strokeRect(x,y,w,h);
    c.fillStyle="#d9c07a"; c.fillRect(x+w/2-2,y+h/2-2,4,4);
  }
  etiqueta(txt,x,y,color,c) {
    c.font = "bold 12px Consolas, monospace";
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "rgba(4,10,18,.85)";
    const w = c.measureText(txt).width+14;
    c.fillRect(x-w/2,y-9,w,18);
    c.strokeStyle = col(color,.6); c.lineWidth=1; c.strokeRect(x-w/2,y-9,w,18);
    c.fillStyle = color; c.fillText(txt,x,y);
  }
  detalleSala(s, c) {
    const x=s.x, y=s.y, w=s.w, h=s.h;
    c.save();
    if (s.tipo==="puente") {
      for (let i=0;i<5;i++){ c.fillStyle="#203650"; c.fillRect(x+20+i*62,y+42,50,26); c.fillStyle="#4fd8e8"; c.fillRect(x+24+i*62,y+46,42,10); }
      c.strokeStyle="#c9a24a"; c.lineWidth=4; c.beginPath(); c.arc(x+w/2,y+h-28,18,0,Math.PI*2); c.stroke();
      for(let i=0;i<8;i++){c.fillStyle="rgba(150,220,255,.45)";c.fillRect(x+14+i*40,y+8,18,5);}
    } else if (s.tipo==="radio") {
      for(let i=0;i<3;i++){c.strokeStyle="#7aa8c8";c.lineWidth=2;c.beginPath();c.arc(x+40+i*54,y+h/2,16+i*5,0,Math.PI*2);c.stroke();}
      c.fillStyle="#2c3f58";c.fillRect(x+16,y+h-42,w-32,14);
    } else if (s.tipo==="boveda") {
      for(let i=0;i<4;i++){c.fillStyle="#2a3a4e";c.fillRect(x+18+i*32,y+24,24,80);c.fillStyle="#62d69a";c.fillRect(x+22+i*32,y+30,16,8);}
    } else if (s.tipo==="torre") {
      for(let i=0;i<3;i++){c.fillStyle="#2a3548";c.fillRect(x+16+i*46,y+30,34,44);c.fillStyle="#ff9d7a";c.fillRect(x+20+i*46,y+34,26,6);}
    } else if (s.tipo==="dormitorio") {
      for(let i=0;i<6;i++){c.fillStyle="#26324a";c.fillRect(x+12,y+30+i*16,w-24,10);c.fillStyle="#8fa2c8";c.fillRect(x+16,y+32+i*16,20,6);}
    } else if (s.tipo==="almacen") {
      for(let i=0;i<9;i++){const bx=x+16+(i%3)*42,by=y+34+Math.floor(i/3)*30;c.fillStyle=i%2?"#8a5f2e":"#a57432";c.fillRect(bx,by,32,22);c.strokeStyle="#5b3c1c";c.lineWidth=1;c.strokeRect(bx,by,32,22);}
    } else if (s.tipo==="maquinas") {
      c.strokeStyle="#c46b3c";c.lineWidth=7;
      for(let i=0;i<3;i++){c.beginPath();c.moveTo(x+16,y+36+i*44);c.lineTo(x+w-16,y+36+i*44);c.stroke();}
      for(let i=0;i<4;i++){c.fillStyle="#e08a4b";c.beginPath();c.arc(x+40+i*48,y+h/2,13,0,Math.PI*2);c.fill();}
    } else if (s.tipo==="comedor") {
      for(let i=0;i<3;i++){c.fillStyle="#6b5a2c";c.beginPath();c.arc(x+40+i*52,y+h/2+12,18,0,Math.PI*2);c.fill();c.strokeStyle="#c9a24a";c.lineWidth=2;c.stroke();}
    } else if (s.tipo==="angar") {
      // lancha dentro del hangar
      c.fillStyle="#d7e2ef";c.beginPath();
      c.moveTo(x+28,y+h/2);c.lineTo(x+w-28,y+h/2-24);c.lineTo(x+w-28,y+h/2+24);c.closePath();c.fill();
      c.fillStyle="#3f7fa8";c.fillRect(x+60,y+h/2-8,80,16);
    }
    c.restore();
  }

  // ---------- dibujo dinámico ----------
  dibujarFondo() {
    const c = this.ctx;
    c.save(); c.setTransform(this.dpr,0,0,this.dpr,0,0);
    const g = c.createRadialGradient(this.W/2,this.H/2,60,this.W/2,this.H/2,Math.max(this.W,this.H));
    g.addColorStop(0,this.noche?"#070f1e":"#0a1728"); g.addColorStop(1,"#03070f");
    c.fillStyle=g; c.fillRect(0,0,this.W,this.H);
    c.fillStyle="rgba(140,200,235,.22)";
    for(let i=0;i<70;i++){const x=(i*137)%this.W,y=(i*311)%this.H;c.fillRect(x,y,1,1);}
    c.restore();
  }
  dibujarLluvia() {
    const c=this.ctx;c.save();c.setTransform(this.dpr,0,0,this.dpr,0,0);
    c.strokeStyle="rgba(150,210,235,.22)";c.lineWidth=1;
    for(let i=0;i<70;i++){const x=(i*97+this.t*3)%this.W,y=(i*173+this.t*13)%this.H;c.beginPath();c.moveTo(x,y);c.lineTo(x-4,y+14);c.stroke();}
    c.restore();
  }
  dibujarAlarma() {
    if (!this.salaAlarma) return;
    const s = SALAS[this.salaAlarma]; if (!s) return;
    const c=this.ctx;c.save();
    c.strokeStyle=`rgba(255,80,90,${.4+Math.sin(this.t/120)*.25})`;c.lineWidth=5;
    if(s.forma==="circulo"){c.beginPath();c.arc(s.x,s.y,s.r,0,Math.PI*2);c.stroke();}
    else c.strokeRect(s.x,s.y,s.w,s.h);
    c.restore();
  }
  dibujarEntrega() {}
  dibujarEfectos() {}
  dibujarEntidad(e) {
    const c=this.ctx;
    c.save();
    c.translate(e.gx,e.gy);
    if (e.activo) { c.beginPath();c.arc(0,0,20,0,Math.PI*2);c.fillStyle="rgba(255,200,87,.14)";c.fill(); }
    try { pintarAvatar(c, e.id || "almirante", e.frame || 0, e.dir || "down", e.emo && this.t < e.emoHasta ? e.emo : "neutral"); }
    catch { c.fillStyle="#63e6f0";c.beginPath();c.arc(0,-8,9,0,Math.PI*2);c.fill(); }
    if (e.sel) { c.strokeStyle="#63e6f0";c.lineWidth=2;c.beginPath();c.arc(0,-6,15,0,Math.PI*2);c.stroke(); }
    c.restore();
  }
  dibujarBurbuja(e) {
    if (!e.globo || this.t > e.globoHasta) return;
    const c=this.ctx;c.save();
    c.font="11px Consolas, monospace";c.textAlign="center";
    const txt=String(e.globo).slice(0,70), w=Math.min(240,c.measureText(txt).width+16);
    const x=e.gx*this.zoom+this.camX, y=e.gy*this.zoom+this.camY-36;
    c.setTransform(this.dpr,0,0,this.dpr,0,0);
    c.fillStyle="rgba(6,14,26,.92)";c.fillRect(x-w/2,y-20,w,26);
    c.strokeStyle="rgba(120,200,235,.4)";c.lineWidth=1;c.strokeRect(x-w/2,y-20,w,26);
    c.fillStyle="#dce9f5";c.fillText(txt,x,y-3);
    c.restore();
  }
  dibujarEnlaces() {
    const c=this.ctx;c.save();c.setTransform(this.dpr*this.zoom,0,0,this.dpr*this.zoom,this.dpr*this.camX,this.dpr*this.camY);
    c.strokeStyle="rgba(255,200,87,.5)";c.lineWidth=2;c.setLineDash([6,5]);
    for(const l of this.enlaces){const a=this.entidades.find(e=>e.id===l.de),b=this.entidades.find(e=>e.id===l.a);if(a&&b){c.beginPath();c.moveTo(a.gx,a.gy);c.lineTo(b.gx,b.gy);c.stroke();}}
    c.setLineDash([]);c.restore();
  }
  dibujarEtiquetas() { /* las etiquetas van en el lienzo estático */ }
  dibujarHUD() {
    const c=this.ctx;c.save();c.setTransform(this.dpr,0,0,this.dpr,0,0);
    c.fillStyle="rgba(140,190,215,.5)";c.font="8px Consolas, monospace";
    c.fillText(`AURORA · ${this.noche?"NOCHE":"DÍA"}${this.lluvia?" · LLUVIA":""} · ${this.zoom.toFixed(2)}x`,12,this.H-12);
    c.restore();
  }
  render(dt) {
    const c=this.ctx;
    this.t+=dt; this.actualizar(dt);
    this.dibujarFondo();
    c.setTransform(this.dpr*this.zoom,0,0,this.dpr*this.zoom,this.dpr*this.camX,this.dpr*this.camY);
    c.drawImage(this.estatico,0,0,W,H);
    this.dibujarAlarma();
    this.dibujarEnlaces();
    for(const ch of this.chispas){c.fillStyle=ch.c;c.globalAlpha=Math.max(0,ch.vida);c.fillRect(ch.x,ch.y,3,3);}c.globalAlpha=1;
    for(const e of this.entidades)this.dibujarEntidad(e);
    for(const e of this.entidades)this.dibujarBurbuja(e);
    if(this.lluvia)this.dibujarLluvia();
    this.dibujarHUD();
  }

  instalarEventos() {
    this.cv.addEventListener("wheel",(ev)=>{
      ev.preventDefault();
      const k=ev.deltaY>0?.92:1.08;
      this.zoomT=Math.max(this.zoomMin,Math.min(2.2,this.zoomT*k));
    },{passive:false});
    this.cv.addEventListener("pointermove",(ev)=>{
      const r=this.cv.getBoundingClientRect(),w=this.inversa(ev.clientX-r.left,ev.clientY-r.top);
      this.hover=this.salaEn(w.x,w.y);
      this.cv.style.cursor=this.hover?"pointer":"grab";
    });
  }
  hitTest(mx,my){
    const w=this.inversa(mx,my);let mejor=null,md=24/this.zoom;
    for(const e of this.entidades){const d=Math.hypot(w.x-e.gx,w.y-e.gy);if(d<md){md=d;mejor=e;}}
    return mejor;
  }
  hitSala(mx,my){const w=this.inversa(mx,my);return this.salaEn(w.x,w.y);}
}
