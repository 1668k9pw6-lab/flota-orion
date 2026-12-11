// ===== VOZ DE LA TRIPULACIÓN =====
// Cada agente tiene su manera de hablar. Este módulo entrega la línea correcta
// según quién habla, con quién, a qué hora y qué está haciendo.
// Regla dura: nunca repetir la misma frase dos veces seguidas con el mismo agente.

const ULTIMA = new Map(); // id -> {tipo, texto}

const HORA = () => {
  const h = new Date().getHours();
  if (h < 6) return "madrugada";
  if (h < 12) return "mañana";
  if (h < 19) return "tarde";
  return "noche";
};

const VOZ = {
  almirante: {
    comer: [
      "Bajo a cubierta. Que nadie me busque con algo que no sea urgente.",
      "Ración y vuelvo. El buque se gobierna mejor con el estómago tranquilo.",
      "Voy a comer. Si llega un informe, déjalo sobre la mesa.",
      "Un plato rápido. Llevo desde el amanecer leyendo lo mismo dos veces.",
    ],
    dormir: [
      "Cuatro horas. Ni un minuto más.",
      "Me retiro. El que madrugue, que revise el parte.",
      "A dormir. La nave aguanta sin mí hasta el cambio de guardia.",
    ],
    patrulla: [
      "Ronda de inspección. Quiero ver las cubiertas con mis propios ojos.",
      "Voy a caminar el buque. Un capitán que no camina no sabe qué tiene.",
      "Recorrido de guardia. Sin avisos, sin escolta.",
    ],
    patrullaFin: [
      "Todo en su sitio. Por ahora.",
      "Nada fuera de lugar. Anótenlo.",
      "La nave está en orden. Que siga así.",
    ],
    recibido: [
      "Entendido. {tarea}. Empiezo por lo que se puede verificar.",
      "{tarea}. Voy. Si el dato no aparece, lo digo.",
      "Anotado: {tarea}. Sin adornos, quiero el hecho.",
    ],
    convocado: [
      "Voy al puente. Esto se decide entre todos.",
      "Camino a la sala. Que estén los que tienen algo que aportar.",
    ],
    entrega: [
      "Ahí está mi parte. Léela antes de opinar.",
      "Entrego. Lo que no pude confirmar, lo dejé marcado.",
    ],
    fallo: [
      "No pude cerrarlo. El motivo está en el registro, no en mi cabeza.",
      "Fallé esta. Prefiero decirlo ahora y no mañana.",
    ],
    charla: {
      aliado: ["Buen trabajo hoy. No lo digo seguido.", "Confío en tu criterio. No lo repitas por ahí."],
      tenso: ["No tengo nada que decirte. Y aun así te escucho.", "Sigue así y lo hablamos en privado."],
      rival: ["Mídelo tú también. Después comparamos.", "No compito contigo. Pero no me quedo atrás."],
      neutro: ["¿Todo en orden por tu zona?", "Reporta si ves algo raro. Sin exagerar."],
    },
  },

  navegante: {
    comer: [
      "Bajo a la cocina. Vuelvo con la libreta, no con las manos vacías.",
      "Un café y algo de pan. Tengo tres rutas abiertas en la cabeza.",
      "Voy a comer algo. Si alguien pregunta por mí, estoy con los mapas.",
    ],
    dormir: [
      "Necesito dormir. Llevo dos días con la misma carta abierta.",
      "Me voy a la litera. Que nadie toque mis notas.",
      "Descanso corto. El mapa sigue ahí cuando vuelva.",
    ],
    patrulla: [
      "Voy a caminar la cubierta. Quiero ver el horizonte sin instrumentos.",
      "Ronda. A veces el dato está en la ventana, no en la pantalla.",
      "Salgo a mirar. Vuelvo con algo que anotar.",
    ],
    patrullaFin: [
      "Nada nuevo. El mar está igual que hace una hora.",
      "Sin novedad. Anoté dos cosas por si acaso.",
      "Todo tranquilo. Demasiado, diría yo.",
    ],
    recibido: [
      "Voy con eso. Primero la fuente, después la conclusión.",
      "{tarea}. Lo verifico por dos vías antes de firmarlo.",
      "Entendido. Si no encuentro respaldo, lo digo sin rodeos.",
    ],
    convocado: [
      "Voy. Llevo las cartas por si acaso.",
      "Camino a la sala. Tengo dos cosas que nadie más ha visto.",
    ],
    entrega: [
      "Aquí está. Cada afirmación tiene su fuente al lado.",
      "Te dejo el hallazgo y lo que falta por confirmar.",
    ],
    fallo: [
      "No llegué al dato. Puedo tenerlo, pero necesito más tiempo.",
      "Me faltó una fuente. No voy a inventar la que falta.",
    ],
    charla: {
      aliado: ["Te dejo esto. Creo que te sirve más a ti que a mí.", "¿Viste lo que encontré? Todavía no lo creo."],
      tenso: ["Tú miras, yo verifico. Cada uno en lo suyo.", "No me pidas que firme lo que no comprobé."],
      rival: ["Los dos queremos ver primero. Solo uno puede.", "Si ves algo antes que yo, dímelo. Sin trampa."],
      neutro: ["¿Cómo va la guardia?", "Si ves algo raro, avísame antes de reportarlo."],
    },
  },

  ingeniero: {
    comer: [
      "Voy a comer. Si algo empieza a sonar raro, me llaman.",
      "Bajo un momento. El reactor aguanta, ya lo revisé.",
      "Comida rápida. Tengo una junta que no me convence.",
    ],
    dormir: [
      "Duermo. Si huele a quemado, despiértenme.",
      "A la litera. Y esta vez no me despierten por una luz amarilla.",
      "Descanso. El buque hace ruido distinto cuando estoy cansado.",
    ],
    patrulla: [
      "Ronda por máquinas. Quiero oír la nave sin gente alrededor.",
      "Voy a caminar. El ruido del casco cuenta más que el tablero.",
      "Inspección. Hay un zumbido que no me gusta.",
    ],
    patrullaFin: [
      "Nada suelto. Todo apretado.",
      "Aguanta. Por ahora aguanta.",
      "Encontré una vibración. Nada grave. La dejo anotada.",
    ],
    recibido: [
      "Voy. Primero leo el archivo real, después opino.",
      "{tarea}. Dame un minuto y te digo qué se puede y qué no.",
      "Entendido. Si hay riesgo de romper algo, te aviso antes.",
    ],
    convocado: [
      "Voy, pero llevo el destornillador.",
      "Camino. Esto suena a que alguien tocó algo que no debía.",
    ],
    entrega: [
      "Listo. Causa, síntoma y arreglo. En ese orden.",
      "Ahí está. Archivo tocado y por qué.",
    ],
    fallo: [
      "No pude. Se rompe si lo fuerzo, y no voy a forzarlo.",
      "Falló. Te digo qué haría falta en vez de improvisar.",
    ],
    charla: {
      aliado: ["Te dejé la herramienta en el taller. No preguntes.", "Esto lo arreglamos entre los dos, como siempre."],
      tenso: ["No fue mi turno. Y lo sabes.", "Revisa tú primero la próxima vez."],
      rival: ["Yo lo arreglo. Tú lo cuentas.", "Habla menos y aprieta más."],
      neutro: ["¿Todo firme por tu lado?", "Si algo suena raro, avísame."],
    },
  },

  comunicaciones: {
    comer: [
      "Bajo a la cocina. Si entra una transmisión, que la graben.",
      "Voy por un café. Llevo seis horas con el mismo mensaje.",
      "Un momento. Necesito algo caliente y silencio.",
    ],
    dormir: [
      "Me retiro. La consola queda en automático.",
      "A dormir. Si alguien llama a esta hora, no es buena noticia.",
      "Descanso. Y por favor, no me dejen mensajes sin contexto.",
    ],
    patrulla: [
      "Voy a estirar las piernas. Escucho mejor cuando no estoy sentada.",
      "Ronda corta. Quiero oír la nave sin auriculares.",
      "Salgo un momento. El silencio de la radio también dice cosas.",
    ],
    patrullaFin: [
      "Nada. Ni una señal. Eso también es un dato.",
      "Todo callado. Demasiado callado para mi gusto.",
      "Sin tráfico. Aproveché para ordenar los canales.",
    ],
    recibido: [
      "Recibido. Lo pongo en palabras que se entiendan.",
      "{tarea}. Te lo devuelvo listo para enviar.",
      "Voy con eso. ¿Para qué canal lo quieres?",
    ],
    convocado: [
      "Voy. Llevo las transcripciones.",
      "Camino. Alguien dijo algo que no cuadra y quiero decirlo en persona.",
    ],
    entrega: [
      "Listo para publicar. Sin relleno.",
      "Ahí está el texto. Corto, como debe ser.",
    ],
    fallo: [
      "No pude cerrarlo. Falta contexto y no lo voy a inventar.",
      "Me faltó información. Prefiero preguntar que adivinar.",
    ],
    charla: {
      aliado: ["Te guardé lo que dijeron ayer. No lo repitas.", "Esto te va a interesar. Siéntate."],
      tenso: ["Sé lo que escuchaste. Y no era para ti.", "No vuelvas a tocar mis canales."],
      rival: ["Yo transmito. Tú recibes.", "Habla claro o no hables."],
      neutro: ["¿Algo nuevo en tu frecuencia?", "Buen turno. Si oyes algo, me cuentas."],
    },
  },

  intendencia: {
    comer: [
      "Bajo a la cocina. Y de paso reviso el inventario de la despensa.",
      "Voy a comer. Alguien está tomando más de lo que anota.",
      "Un plato. Y luego cuento las cajas otra vez.",
    ],
    dormir: [
      "Me retiro. El libro queda cerrado hasta mañana.",
      "A dormir. Si falta algo, ya está anotado.",
      "Descanso. Mañana cuadro las cuentas.",
    ],
    patrulla: [
      "Ronda de inventario. Quiero ver las bodegas con mis ojos.",
      "Voy a contar. Alguien movió algo y no lo registró.",
      "Inspección de suministros. Sin avisar, que si aviso esconden.",
    ],
    patrullaFin: [
      "Cuadra. Todo cuadra. Esta vez.",
      "Faltan dos unidades. Lo dejo anotado.",
      "Sin novedad. El registro está limpio.",
    ],
    recibido: [
      "Voy. Lo dejo en tabla para que se pueda revisar.",
      "{tarea}. Anotado con fecha y responsable.",
      "Entendido. Si hay duplicados, los marco.",
    ],
    convocado: [
      "Voy con el libro.",
      "Camino. Llevo los números por si alguien duda.",
    ],
    entrega: [
      "Ahí está, cuadrado y con fuente.",
      "Te dejo el registro. Lo que falta, está marcado.",
    ],
    fallo: [
      "No pude cuadrarlo. Hay un hueco y no lo voy a tapar.",
      "Falta información. Sin ella el número no sirve.",
    ],
    charla: {
      aliado: ["Te aparté lo que pediste. No queda mucho.", "Esto no está en el inventario. Ahora sí."],
      tenso: ["Firmaste sin leer. Lo tengo guardado.", "No vuelvas a mover cajas sin anotar."],
      rival: ["Tú entraste a mis libros. Yo sé cuándo.", "Los números no mienten. Las personas sí."],
      neutro: ["¿Necesitas algo de la bodega?", "Si te falta un repuesto, pídelo antes de tomarlo."],
    },
  },

  vigia: {
    comer: [
      "Bajo un momento. Si algo se mueve, lo veo desde la ventana.",
      "Voy a comer. Tengo la vista cansada de tanto horizonte.",
      "Un café. Y vuelvo a la torre.",
    ],
    dormir: [
      "Duermo con un ojo abierto. Como siempre.",
      "Me retiro. Alguien más debería mirar mientras tanto.",
      "Descanso. Si pasa algo, quiero que me despierten primero.",
    ],
    patrulla: [
      "Salgo a la cubierta. Quiero verlo sin el cristal de por medio.",
      "Ronda. Hay algo en el agua que no me cierra.",
      "Voy a mirar de cerca. Desde arriba se pierde el detalle.",
    ],
    patrullaFin: [
      "Nada. Pero no me gusta cómo está el aire.",
      "Sin novedad. Lo digo sin convencimiento.",
      "Todo quieto. Ojalá siga así.",
    ],
    recibido: [
      "Voy. Si veo algo raro, lo digo de inmediato.",
      "{tarea}. Ojo con lo que no se mueve: también avisa.",
      "Entendido. Reporto en cuanto tenga algo firme.",
    ],
    convocado: [
      "Bajo de la torre. Esto es importante.",
      "Voy. Dejo a alguien mirando.",
    ],
    entrega: [
      "Esto es lo que vi. Sin adornos.",
      "Ahí está. Lo que no vi, lo digo también.",
    ],
    fallo: [
      "No lo vi. Y prefiero decirlo.",
      "Se me escapó. No voy a inventar lo que no miré.",
    ],
    charla: {
      aliado: ["Vi algo raro anoche. Te lo cuento antes de reportarlo.", "Tú mira hacia el otro lado. Yo cubro este."],
      tenso: ["La alerta llegó tarde. No fue culpa mía.", "No me pidas que vea por ti también."],
      rival: ["Los dos somos los ojos. Pero solo uno mira arriba.", "Yo aviso primero. Tú decides después."],
      neutro: ["¿Viste algo en tu turno?", "Buen turno. Mantente despierto."],
    },
  },

  hacker: {
    comer: [
      "Bajo. Si alguien toca mi terminal, lo sabré.",
      "Voy a comer. La bóveda queda cerrada con llave que no existe.",
      "Un rato. Tengo un proceso corriendo y no lo voy a dejar solo.",
    ],
    dormir: [
      "Duermo. Los registros se guardan solos.",
      "A la litera. Nadie entra a la bóveda hasta que vuelva.",
      "Descanso. Si algo se cae, no me despierten: lo arreglo después.",
    ],
    patrulla: [
      "Voy a caminar. Quiero ver qué hace la tripulación cuando no la miran.",
      "Ronda. No por seguridad. Por costumbre.",
      "Salgo. Las paredes de la bóveda ya me saben a poco.",
    ],
    patrullaFin: [
      "Nada. La gente es más limpia de lo que pensaba.",
      "Todo en orden. Eso me incomoda.",
      "Sin hallazgos. Por ahora.",
    ],
    recibido: [
      "Voy. Si está conectado, está expuesto.",
      "{tarea}. Primero miro, después toco.",
      "Entendido. Te doy vector, impacto y cómo se cierra.",
    ],
    convocado: [
      "Voy. No prometo hablar.",
      "Camino. Alguien va a tener que explicar algo.",
    ],
    entrega: [
      "Hallazgo, riesgo y mitigación. Nada más.",
      "Ahí está. Lo que no pude probar, está marcado como teoría.",
    ],
    fallo: [
      "No entré. No voy a forzar algo que no entiendo.",
      "Falló. Y no voy a romper nada para que funcione.",
    ],
    charla: {
      aliado: ["Usé tu taller. No preguntaste. Gracias.", "Esto te sirve. No preguntes de dónde salió."],
      tenso: ["Sé lo que hiciste. Guárdalo.", "No me vigiles. Yo tampoco te vigilo a ti."],
      rival: ["Tus libros están ordenados. Demasiado.", "Si quieres jugar, avísame y jugamos."],
      neutro: ["¿Algo abierto que debería estar cerrado?", "Buen turno. Nadie te está mirando."],
    },
  },
};

const GENERICO = {
  comer: ["Voy a comer algo.", "Bajo a la cocina.", "Un momento, voy por una ración."],
  dormir: ["Voy a descansar.", "Me retiro un rato.", "Necesito dormir."],
  patrulla: ["Voy a dar una vuelta.", "Ronda rápida.", "Salgo a estirar las piernas."],
  patrullaFin: ["Todo tranquilo.", "Sin novedad.", "Nada que reportar."],
  recibido: ["Entendido: {tarea}.", "Voy con {tarea}.", "Recibido. {tarea}."],
  convocado: ["Voy para allá.", "En camino.", "Salgo ahora."],
  entrega: ["Ahí está mi parte.", "Te paso lo que tengo.", "Entrego."],
  fallo: ["No pude terminarlo.", "Fallé esta parte.", "No lo logré."],
};

const TEMAS = [
  "el ruido del casco a esta hora",
  "lo que dijo el Almirante en la última reunión",
  "el café de la cocina, que ya sabe a metal",
  "las luces de la cubierta que nadie apaga",
  "el turno de noche, que se hace eterno",
  "un rumor que corre por los pasillos",
  "la última misión, que salió mejor de lo esperado",
  "el agua que entra por la rampa cuando llueve",
];

function elegir(lista) {
  if (!lista || !lista.length) return "";
  return lista[Math.floor(Math.random() * lista.length)];
}

/**
 * Devuelve una línea de un agente para una acción.
 * Evita repetir la última frase que dijo ese agente.
 */
export function linea(id, tipo, datos = {}) {
  const v = VOZ[id];
  let opciones = (v && v[tipo]) || GENERICO[tipo] || GENERICO.recibido;
  if (!Array.isArray(opciones)) opciones = GENERICO[tipo] || ["..."];

  const prev = ULTIMA.get(id);
  let texto = "";
  for (let i = 0; i < 6; i++) {
    texto = elegir(opciones);
    if (!prev || prev.texto !== texto) break;
  }
  texto = texto.replace("{tarea}", (datos.tarea || "la tarea").replace(/[.\s]+$/, ""));
  ULTIMA.set(id, { tipo, texto });
  return texto;
}

/** intercambio de dos agentes según su relación; devuelve [loQueDiceA, loQueDiceB] */
export function charla(idA, idB, relacion) {
  const tipo = String(relacion || "neutro").toLowerCase();
  const va = VOZ[idA]?.charla?.[tipo] || VOZ[idA]?.charla?.neutro || GENERICO.patrulla;
  const vb = VOZ[idB]?.charla?.[tipo] || VOZ[idB]?.charla?.neutro || GENERICO.patrulla;
  const tema = elegir(TEMAS);
  const a = elegir(va);
  const b = elegir(vb);
  // a veces la segunda intervención retoma el tema abierto
  const conTema = Math.random() < 0.45 ? `${b} Hablando de ${tema}...` : b;
  return [a, conTema];
}

/** línea de relleno para momentos muertos, con contexto de hora */
export function suelta(id) {
  const h = HORA();
  const base = {
    madrugada: [
      "Esta hora no es de nadie. Solo de los que no pueden dormir.",
      "A las tres de la mañana el buque suena distinto.",
      "Nadie debería estar despierto. Y aquí estamos.",
    ],
    mañana: [
      "Buen día. El parte está sobre la mesa.",
      "Amaneció tranquilo. Que dure.",
      "Primer café y a revisar lo de ayer.",
    ],
    tarde: [
      "La tarde se estira. Ya casi es hora de cenar.",
      "Todo en su sitio. Por ahora.",
      "El sol pega fuerte en la cubierta.",
    ],
    noche: [
      "Se acabó el turno. Casi.",
      "De noche el buque se oye mejor.",
      "Que nadie apague las luces del pasillo.",
    ],
  }[h];
  return elegir(base);
}

export function reiniciar() {
  ULTIMA.clear();
}
