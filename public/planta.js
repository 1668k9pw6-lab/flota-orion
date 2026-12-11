// ===== BASE AURORA — PLANTA NAVAL DEFINITIVA =====
// Vista cenital de un destructor: proa a la derecha, popa redonda a la izquierda,
// pasillo en anillo, sala de Reuniones elíptica en el centro y camarotes/máquinas/
// hangar alrededor. Misma API pública que base.js.

import { pintarAvatar } from "./avatares.js";

const W = 1200;
const H = 680;
const CX = 600, CY = 340;

export const SALAS = {
  puente:     { id:"puente",     nombre:"PUENTE DE MANDO",      corto:"PUENTE",         x:470, y:78,  w:300, h:86,  color:"#e8f1f7", forma:"rect",   tipo:"puente" },
  torre:      { id:"torre",      nombre:"TORRE DE VIGILANCIA",  corto:"TORRES",         x:880, y:120, w:140, h:86,  color:"#e8f1f7", forma:"rect",   tipo:"torre" },
  boveda:     { id:"boveda",     nombre:"BÓVEDA DE DATOS",      corto:"BÓVEDA",         x:900, y:224, w:140, h:80,  color:"#7ef0b0", forma:"rect",   tipo:"boveda" },
  dormitorio: { id:"dormitorio", nombre:"CAMAROTES",            corto:"CAMAROTES",      x:918, y:318, w:140, h:92,  color:"#c9d6e6", forma:"rect",   tipo:"dormitorio" },
  almacen:    { id:"almacen",    nombre:"ALMACÉN / MUNICIÓN",   corto:"ALMACÉN",        x:900, y:426, w:150, h:92, color:"#f0b84a", forma:"rect",   tipo:"almacen" },
  comedor:    { id:"comedor",    nombre:"COCINA Y COMEDOR",     corto:"COCINA",         x:330, y:518, w:156, h:78,  color:"#e8f1f7", forma:"rect",   tipo:"comedor" },
  maquinas:   { id:"maquinas",   nombre:"SALA DE MÁQUINAS",     corto:"MÁQUINAS",       x:140, y:416, w:190, h:154, color:"#ff9a55", forma:"rect",   tipo:"maquinas" },
  radio:      { id:"radio",      nombre:"COMUNICACIONES",       corto:"COMUNICACIONES", x:168, y:166, w:196, h:112, color:"#d7b3ff", forma:"rect",   tipo:"radio" },
  angar:      { id:"angar",      nombre:"HANGAR",               corto:"HANGAR",         x:86,  y:326, w:196, h:118, color:"#9fd6ff", forma:"rect",   tipo:"angar" },
  reunion:    { id:"reunion",    nombre:"SALA DE REUNIONES",    corto:"REUNIONES",      x:CX,  y:CY,  rx:292, ry:166, color:"#ffd36b", forma:"elipse", tipo:"reunion" },
};

export const DESCRIPCION = {
  puente:"Consolas, timón y ventanales al mar. Aquí se dan las órdenes.",
  torre:"Vigilancia, radar y sensores del buque.",
  boveda:"Datos, claves y registro de la flota.",
  dormitorio:"Literas en fila para la tripulación.",
  almacen:"Cajas, barriles y estiba de munición.",
  comedor:"Cocina y mesa caliente para la tripulación.",
  maquinas:"Tuberías, válvulas y motores principales.",
  radio:"Antenas, operadores y tráfico de comunicaciones.",
  angar:"Cubierta de vuelo con lancha de desembarco.",
  reunion:"Mesa redonda para ocho. El núcleo protegido del buque.",
};

export const PUESTOS = {
  almirante:      { x:620, y:120, sala:"puente",     cama:{ x:922, y:344 } },
  hacker:         { x:970, y:264, sala:"boveda",     cama:{ x:950, y:360 } },
  ingeniero:      { x:242, y:492, sala:"maquinas",   cama:{ x:922, y:376 } },
  comunicaciones: { x:266, y:222, sala:"radio",      cama:{ x:950, y:392 } },
  navegante:      { x:184, y:384, sala:"angar",      cama:{ x:922, y:392 } },
  intendencia:    { x:976, y:472, sala:"almacen",    cama:{ x:950, y:376 } },
  vigia:          { x:950, y:162, sala:"torre",      cama:{ x:922, y:360 } },
};

export const ASIENTOS = [
  { x:600, y:266 }, { x:700, y:290 }, { x:736, y:340 }, { x:700, y:390 },
  { x:600, y:414 }, { x:500, y:390 }, { x:464, y:340 }, { x:500, y:290 },
];

export const PUNTOS = {
  comedor: ASIENTOS.slice(0,4),
  almorzar: ASIENTOS.slice(0,4),
  dormir: Object.values(PUESTOS).map((p) => ({ x:p.cama.x, y:p.cama.y })),
  cubierta: [{x:520,y:104},{x:580,y:104},{x:640,y:104},{x:700,y:104},{x:760,y:104}],
  patronaje: [{x:600,y:212},{x:600,y:470}],
  proa: [{x:1128,y:326},{x:1128,y:354}],
  fumar: [{x:1124,y:310},{x:1130,y:340},{x:1124,y:370}],
  popa: [{x:86,y:326},{x:86,y:340},{x:90,y:356}],
};

export const GX = W, GY = H;
export const W_MUNDO = W, H_MUNDO = H;

const col = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;
};
const dentro = (x,y,s) => {
  if (s.forma === "elipse" || s.forma === "circulo") {
    const rx = s.rx || s.r, ry = s.ry || s.r;
    return ((x-s.x)/rx)**2 + ((y-s.y)/ry)**2 <= 1;
  }
  return x>=s.x && x<=s.x+s.w && y>=s.y && y<=s.y+s.h;
};

function curvaHull(ctx) {
  // proa afilada a la derecha, popa redonda a la izquierda
  ctx.beginPath();
  ctx.moveTo(1166, CY);
  ctx.bezierCurveTo(1086, 174, 944, 66, 704, 66);
  ctx.lineTo(420, 66);
  ctx.bezierCurveTo(206, 74, 88, 176, 58, CY);
  ctx.bezierCurveTo(88, 504, 206, 606, 420, 614);
  ctx.lineTo(704, 614);
  ctx.bezierCurveTo(944, 614, 1086, 506, 1166, CY);
  ctx.closePath();
}

function elipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI*2);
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

  redimensionar() {
    const r = this.cv.getBoundingClientRect();
    this.W = Math.max(1, Math.round(r.width)); this.H = Math.max(1, Math.round(r.height));
    this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr);
    if (this._wEncajada !== this.W || this._hEncajada !== this.H) this.encajar(true);
  }
  encajar(snap = false) {
    if (!this.W || !this.H) return;
    const z = Math.max(this.zoomMin, Math.min(this.W / (W + 30), this.H / (H + 30)));
    this.zoomT = z;
    this.camTX = (this.W - W*z)/2; this.camTY = (this.H - H*z)/2;
    if (snap) { this.zoom = z; this.camX = this.camTX; this.camY = this.camTY; }
    this._wEncajada = this.W; this._hEncajada = this.H;
  }
  setPanel(on) { this.panelAbierto = !!on; this.encajar(); }
  setLluvia(on) { this.lluvia = !!on; }
  centrarSala(id) {
    const s = SALAS[id];
    if (!s) return;
    const x = s.forma === "rect" ? s.x + s.w/2 : s.x;
    const y = s.forma === "rect" ? s.y + s.h/2 : s.y;
    this.zoomT = Math.max(this.zoomT, 1.15);
    this.camTX = this.W/2 - x*this.zoomT;
    this.camTY = this.H/2 - y*this.zoomT;
    this.limitarCam();
  }
  centrar() { this.encajar(); this.limitarCam(); }
  limitarCam() {
    const z = this.zoomT, pad = 24;
    const minX = Math.min(this.W/2, this.W - W*z - pad);
    const maxX = Math.max(this.W/2, pad);
    const minY = Math.min(this.H/2, this.H - H*z - pad);
    const maxY = Math.max(this.H/2, pad);
    this.camTX = Math.max(minX, Math.min(maxX, this.camTX));
    this.camTY = Math.max(minY, Math.min(maxY, this.camTY));
  }
  zoomEn(factor, sx = this.W / 2, sy = this.H / 2) {
    const z0 = this.zoomT;
    const z1 = Math.max(this.zoomMin, Math.min(2.6, z0 * Math.max(0.78, Math.min(1.28, factor))));
    if (Math.abs(z1 - z0) < 0.0001) return;
    const wx = (sx - this.camTX) / z0, wy = (sy - this.camTY) / z0;
    this.zoomT = z1;
    this.camTX = sx - wx * z1; this.camTY = sy - wy * z1;
    this.limitarCam();
  }
  zoomIn() { this.zoomEn(1.18); }
  zoomOut() { this.zoomEn(1 / 1.18); }
  pan(dx, dy) {
    this.camTX += dx; this.camTY += dy;
    this.limitarCam();
    this.camX = this.camTX; this.camY = this.camTY;
  }
  alarmaSala(id, ms = 6000) { this.salaAlarma = { id, hasta: this.t + ms, inicio: this.t }; }
  entregarSobre(de, a, ms = 6500) {
    this.entrega = { de, a, inicio: this.t, hasta: this.t + ms };
    this.alarmaSala("reunion", ms + 1600);
  }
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

    // sombra y casco
    c.save(); curvaHull(c);
    c.shadowColor = "rgba(0,0,0,.8)"; c.shadowBlur = 34; c.shadowOffsetY = 14;
    c.fillStyle = "#070d17"; c.fill(); c.restore();

    const grad = c.createLinearGradient(0,66,0,614);
    grad.addColorStop(0,"#1b2b40"); grad.addColorStop(.5,"#142135"); grad.addColorStop(1,"#0d1727");
    curvaHull(c); c.fillStyle = grad; c.fill();
    c.lineWidth = 7; c.strokeStyle = "#33475f"; c.stroke();
    curvaHull(c); c.lineWidth = 2; c.strokeStyle = "rgba(150,205,235,.5)"; c.stroke();

    c.save(); curvaHull(c); c.clip();
    // cubierta
    c.fillStyle = "#152338"; c.fillRect(50,66,W-100,H-132);
    c.strokeStyle = "rgba(130,175,210,.10)"; c.lineWidth = 1;
    for (let x=70;x<W-50;x+=34){c.beginPath();c.moveTo(x,60);c.lineTo(x,H-60);c.stroke();}
    for (let y=80;y<H-60;y+=34){c.beginPath();c.moveTo(50,y);c.lineTo(W-50,y);c.stroke();}
    // mamparos gruesos
    c.strokeStyle="#2b3e57"; c.lineWidth=4;
    for (const yy of [164, 216, 464, 502]) { c.beginPath(); c.moveTo(90,yy); c.lineTo(1100,yy); c.stroke(); }
    for (const xx of [440, 840]) { c.beginPath(); c.moveTo(xx,70); c.lineTo(xx,610); c.stroke(); }
    c.restore();

    // proa (derecha): luz de navegación
    c.fillStyle="#ffd479"; c.beginPath(); c.arc(1152,CY,5,0,Math.PI*2); c.fill();
    // popa (izquierda): hélice pequeña
    c.save(); c.translate(74,CY); c.strokeStyle="#8fa3b9"; c.lineWidth=4;
    for (let i=0;i<3;i++){c.rotate(Math.PI*2/3);c.beginPath();c.ellipse(14,0,18,5,0,0,Math.PI*2);c.stroke();}
    c.restore();

    // pasillo en anillo alrededor de Reuniones
    elipse(c,CX,CY,340,208); c.lineWidth=40; c.strokeStyle="#0e1a2b"; c.stroke();
    elipse(c,CX,CY,340,208); c.lineWidth=1.5; c.strokeStyle="rgba(130,200,235,.32)"; c.stroke();
    elipse(c,CX,CY,318,186); c.lineWidth=1; c.strokeStyle="rgba(130,200,235,.20)"; c.stroke();
    c.fillStyle="rgba(150,215,240,.55)";
    for (let i=0;i<24;i++) {
      const a=i*Math.PI*2/24, x=CX+Math.cos(a)*340, y=CY+Math.sin(a)*208;
      c.save(); c.translate(x,y); c.rotate(a+Math.PI/2);
      c.beginPath(); c.moveTo(-4,-3); c.lineTo(4,0); c.lineTo(-4,3); c.closePath(); c.fill(); c.restore();
    }

    // salas
    for (const s of Object.values(SALAS)) if (s.forma === "rect") this.dibujarSala(s,c);
    this.dibujarReunion(c);

    // ojos de buey
    c.fillStyle="rgba(170,225,255,.6)";
    for (let i=0;i<24;i++) {
      const x=150+i*40;
      const yy=72+Math.sin(i/24*Math.PI)*4, y2=608-Math.sin(i/24*Math.PI)*4;
      c.beginPath(); c.arc(x,yy,2.4,0,Math.PI*2); c.fill();
      c.beginPath(); c.arc(x,y2,2.4,0,Math.PI*2); c.fill();
    }
  }

  dibujarSala(s,c) {
    c.save();
    // paredes con cara clara (estilo pixel art)
    c.fillStyle="#0a1322"; c.fillRect(s.x-4,s.y-4,s.w+8,s.h+8);
    c.fillStyle="#2c3e56"; c.fillRect(s.x-4,s.y-4,s.w+8,6);
    c.fillStyle="#223248"; c.fillRect(s.x-4,s.y+s.h-2,s.w+8,6);
    c.fillStyle="#18283d"; c.fillRect(s.x,s.y,s.w,s.h);
    c.fillStyle=col(s.color,.07); c.fillRect(s.x,s.y,s.w,s.h);
    c.strokeStyle="#3b506b"; c.lineWidth=2; c.strokeRect(s.x,s.y,s.w,s.h);

    const lado=this.ladoPasillo(s);
    this.dibujarPuerta(s,lado,c);
    this.detalleSala(s,c);
    this.etiqueta(s.corto,s.x+s.w/2,s.y+13,s.color,c);
    c.restore();
  }

  ladoPasillo(s) {
    const cx=s.x+s.w/2, cy=s.y+s.h/2;
    if (cx<CX-40) return "der";
    if (cx>CX+40) return "izq";
    if (cy<CY) return "aba";
    return "arr";
  }
  dibujarPuerta(s,lado,c) {
    let x,y,w,h;
    if(lado==="der"){x=s.x+s.w-5;y=s.y+s.h/2-17;w=11;h=34;}
    else if(lado==="izq"){x=s.x-6;y=s.y+s.h/2-17;w=11;h=34;}
    else if(lado==="aba"){x=s.x+s.w/2-18;y=s.y+s.h-5;w=36;h=11;}
    else{x=s.x+s.w/2-18;y=s.y-6;w=36;h=11;}
    c.fillStyle="#080f1c"; c.fillRect(x,y,w,h);
    c.strokeStyle="#9ab2c8"; c.lineWidth=2; c.strokeRect(x,y,w,h);
    c.fillStyle="#e0c47a"; c.fillRect(x+w/2-2,y+h/2-2,4,4);
  }
  etiqueta(txt,x,y,color,c) {
    c.font="bold 13px Consolas, monospace";
    c.textAlign="center"; c.textBaseline="middle";
    c.lineWidth=4; c.strokeStyle="rgba(3,8,16,.9)"; c.strokeText(txt,x,y);
    c.fillStyle=color; c.fillText(txt,x,y);
  }

  dibujarReunion(c) {
    const s=SALAS.reunion;
    // muro exterior
    elipse(c,s.x,s.y,s.rx+12,s.ry+12); c.fillStyle="#0b1423"; c.fill();
    elipse(c,s.x,s.y,s.rx+12,s.ry+12); c.lineWidth=14; c.strokeStyle="#33455e"; c.stroke();
    elipse(c,s.x,s.y,s.rx+12,s.ry+12); c.lineWidth=2; c.strokeStyle="rgba(160,210,235,.45)"; c.stroke();
    // suelo dorado
    const g=c.createLinearGradient(0,s.y-s.ry,0,s.y+s.ry);
    g.addColorStop(0,"#f7d47b"); g.addColorStop(1,"#d9a63f");
    elipse(c,s.x,s.y,s.rx,s.ry); c.fillStyle=g; c.fill();
    elipse(c,s.x,s.y,s.rx,s.ry); c.lineWidth=3; c.strokeStyle="#8a6a2c"; c.stroke();
    // refuerzos en el muro
    c.fillStyle="#2a3a52";
    for(let i=0;i<20;i++){
      const a=i*Math.PI*2/20;
      c.save();c.translate(s.x+Math.cos(a)*(s.rx+12),s.y+Math.sin(a)*(s.ry+12));c.rotate(a+Math.PI/2);
      c.fillRect(-6,-3,12,6);c.restore();
    }
    // mesa y sillas
    elipse(c,s.x,s.y,92,58); c.fillStyle="#6d4f27"; c.fill(); c.lineWidth=3; c.strokeStyle="#b48745"; c.stroke();
    elipse(c,s.x,s.y,72,44); c.fillStyle="#9a7440"; c.fill();
    for(const a of ASIENTOS){
      const ang=Math.atan2(a.y-s.y,a.x-s.x);
      c.save(); c.translate(a.x,a.y); c.rotate(ang+Math.PI/2);
      c.fillStyle="#243046"; c.fillRect(-11,-9,22,18);
      c.fillStyle="#3d4c64"; c.fillRect(-11,-11,22,5);
      c.restore();
    }
    // mapas en las paredes
    c.fillStyle="#f1e4c4"; c.fillRect(s.x-260,s.y-116,58,30); c.fillRect(s.x+206,s.y-116,58,30);
    c.strokeStyle="#7c6a45"; c.lineWidth=1; c.strokeRect(s.x-260,s.y-116,58,30); c.strokeRect(s.x+206,s.y-116,58,30);
    // reloj y lámpara
    c.fillStyle="#d9e6ee"; c.beginPath(); c.arc(s.x-120,s.y-70,13,0,Math.PI*2); c.fill();
    c.strokeStyle="#7b8a99"; c.lineWidth=2; c.beginPath(); c.moveTo(s.x-120,s.y-70); c.lineTo(s.x-120,s.y-78); c.stroke();
    c.fillStyle="#fff2b0"; c.beginPath(); c.arc(s.x+108,s.y-86,7,0,Math.PI*2); c.fill();
    this.etiqueta("REUNIONES",s.x,s.y+4,"#3a2a14",c);
  }

  detalleSala(s,c) {
    const x=s.x,y=s.y,w=s.w,h=s.h;
    c.save();
    if(s.tipo==="puente"){
      for(let i=0;i<6;i++){
        c.fillStyle="#22364d"; c.fillRect(x+16+i*46,y+34,38,26);
        c.fillStyle="#4fd8e8"; c.fillRect(x+20+i*46,y+38,30,9);
        c.fillStyle="#1b2b3e"; c.fillRect(x+20+i*46,y+51,30,5);
      }
      // timón
      c.strokeStyle="#d0a94f"; c.lineWidth=5; c.beginPath(); c.arc(x+w/2,y+h-22,17,0,Math.PI*2); c.stroke();
      c.fillStyle="#8a6a2c"; c.fillRect(x+w/2-3,y+h-40,6,18);
      // ventanales
      for(let i=0;i<10;i++){c.fillStyle="rgba(150,215,245,.55)";c.fillRect(x+14+i*28,y+8,20,5);}
    } else if(s.tipo==="torre"){
      for(let i=0;i<3;i++){
        c.fillStyle="#27364a"; c.fillRect(x+14+i*46,y+30,38,42);
        c.fillStyle="#ff9d7a"; c.fillRect(x+18+i*46,y+34,30,7);
        c.fillStyle="#3f536d"; c.fillRect(x+18+i*46,y+46,30,20);
      }
      c.strokeStyle="#7fa5c4"; c.lineWidth=2; c.beginPath(); c.arc(x+w/2,y+h-18,12,0,Math.PI*2); c.stroke();
    } else if(s.tipo==="boveda"){
      for(let i=0;i<4;i++){
        c.fillStyle="#203247"; c.fillRect(x+14+i*34,y+26,26,46);
        c.fillStyle="#62d69a"; c.fillRect(x+18+i*34,y+30,18,4);
        c.fillStyle="#62d69a"; c.fillRect(x+18+i*34,y+40,18,3);
        c.fillStyle="#162437"; c.fillRect(x+18+i*34,y+50,18,14);
      }
      c.fillStyle="#d9c07a"; c.fillRect(x+w/2-16,y+h-18,32,8);
    } else if(s.tipo==="dormitorio"){
      for(let i=0;i<5;i++){
        const by=y+26+i*13;
        c.fillStyle="#26344a"; c.fillRect(x+12,by,w-24,9);
        c.fillStyle="#9fb0c8"; c.fillRect(x+16,by+2,22,5);
        c.fillStyle="#7d8ea8"; c.fillRect(x+w-38,by+2,22,5);
      }
    } else if(s.tipo==="almacen"){
      for(let i=0;i<9;i++){
        const bx=x+14+(i%3)*50, by=y+26+Math.floor(i/3)*21;
        c.fillStyle=i%2?"#8a5f2e":"#a57432"; c.fillRect(bx,by,42,17);
        c.strokeStyle="#5b3c1c"; c.lineWidth=1; c.strokeRect(bx,by,42,17);
        c.fillStyle="#c89a52"; c.fillRect(bx+4,by+4,34,3);
      }
    } else if(s.tipo==="comedor"){
      for(let i=0;i<3;i++){
        c.fillStyle="#6b5a2c"; c.beginPath(); c.arc(x+38+i*46,y+h/2+8,16,0,Math.PI*2); c.fill();
        c.strokeStyle="#c9a24a"; c.lineWidth=2; c.stroke();
        c.fillStyle="#9aa9bd"; c.fillRect(x+32+i*46,y+h/2+2,12,10);
      }
      c.fillStyle="#33465e"; c.fillRect(x+w-40,y+22,28,30);
      c.fillStyle="#ffb35c"; c.fillRect(x+w-36,y+26,20,8);
    } else if(s.tipo==="maquinas"){
      c.strokeStyle="#c46b3c"; c.lineWidth=7;
      for(let i=0;i<3;i++){c.beginPath();c.moveTo(x+14,y+40+i*42);c.lineTo(x+w-14,y+40+i*42);c.stroke();}
      for(let i=0;i<4;i++){
        c.fillStyle="#e08a4b"; c.beginPath(); c.arc(x+44+i*48,y+h/2,12,0,Math.PI*2); c.fill();
        c.fillStyle="#7a4426"; c.beginPath(); c.arc(x+44+i*48,y+h/2,5,0,Math.PI*2); c.fill();
      }
      c.fillStyle="#d9c07a";
      for(let i=0;i<6;i++) c.fillRect(x+18+i*30,y+h-20,16,5);
    } else if(s.tipo==="radio"){
      for(let i=0;i<3;i++){
        c.strokeStyle="#7aa8c8"; c.lineWidth=2;
        c.beginPath(); c.arc(x+44+i*56,y+h/2,14+i*4,0,Math.PI*2); c.stroke();
        c.beginPath(); c.arc(x+44+i*56,y+h/2,6,0,Math.PI*2); c.stroke();
      }
      c.fillStyle="#2c3f58"; c.fillRect(x+16,y+h-38,w-32,14);
      c.fillStyle="#d7b3ff"; c.fillRect(x+22,y+h-34,30,5);
    } else if(s.tipo==="angar"){
      c.fillStyle="#d7e2ef"; c.beginPath();
      c.moveTo(x+26,y+h/2+8); c.lineTo(x+w-30,y+h/2-22); c.lineTo(x+w-30,y+h/2+22); c.closePath(); c.fill();
      c.fillStyle="#3f7fa8"; c.fillRect(x+64,y+h/2-8,84,14);
      c.fillStyle="#eaf3fb"; c.fillRect(x+w-46,y+h/2-4,14,8);
      c.strokeStyle="rgba(160,210,235,.4)"; c.lineWidth=1;
      c.strokeRect(x+14,y+18,w-28,h-36);
    }
    c.restore();
  }

  // ---------- dibujo dinámico ----------
  dibujarFondo() {
    const c=this.ctx;
    c.save(); c.setTransform(this.dpr,0,0,this.dpr,0,0);
    const g=c.createRadialGradient(this.W/2,this.H/2,60,this.W/2,this.H/2,Math.max(this.W,this.H));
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
    if(!this.salaAlarma)return;
    if (this.salaAlarma.hasta && this.t > this.salaAlarma.hasta) { this.salaAlarma = null; return; }
    const id = typeof this.salaAlarma === "string" ? this.salaAlarma : this.salaAlarma.id;
    const s=SALAS[id]; if(!s)return;
    const c=this.ctx;c.save();
    c.strokeStyle=`rgba(255,80,90,${.4+Math.sin(this.t/120)*.25})`;c.lineWidth=5;
    if(s.forma==="elipse"||s.forma==="circulo"){elipse(c,s.x,s.y,s.rx||s.r,s.ry||s.r);c.stroke();}
    else c.strokeRect(s.x,s.y,s.w,s.h);
    c.restore();
  }
  dibujarEntrega() {}
  dibujarEfectos() {}
  dibujarEntidad(e) {
    const c=this.ctx;
    c.save(); c.translate(e.gx,e.gy);
    if(e.activo){c.beginPath();c.arc(0,0,18,0,Math.PI*2);c.fillStyle="rgba(255,200,87,.13)";c.fill();}
    try { pintarAvatar(c, e.id||"almirante", e.frame||0, e.dir||"down", e.emo&&this.t<e.emoHasta?e.emo:"neutral"); }
    catch { c.fillStyle="#63e6f0";c.beginPath();c.arc(0,-8,9,0,Math.PI*2);c.fill(); }
    if(e.sel){c.strokeStyle="#63e6f0";c.lineWidth=2;c.beginPath();c.arc(0,-6,15,0,Math.PI*2);c.stroke();}
    c.restore();
  }
  dibujarBurbuja(e) {
    if(!e.globo||this.t>e.globoHasta)return;
    const c=this.ctx;c.save();
    c.font="11px Consolas, monospace";c.textAlign="center";
    const txt=String(e.globo).slice(0,70),w=Math.min(240,c.measureText(txt).width+16);
    const x=e.gx*this.zoom+this.camX,y=e.gy*this.zoom+this.camY-36;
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
  dibujarEtiquetas() {}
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
