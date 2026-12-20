// Elementos interactivos del esquema: al pulsar uno se ofrecen sus acciones (encender, apagar, averiar...) con lo que
// se espera que pase ANTES de tocarlo. Cada opción es un cambio de datos (patch) o una acción sobre el estado (accion).
// Una opción está "puesta" cuando todos sus datos coinciden con los actuales; la marcada como normal devuelve el elemento a su estado sano.

const op = (label, patch, efecto, extra = {}) => ({ label, patch, efecto, ...extra });
const acc = (label, accion, efecto, arg) => ({ label, accion, arg, efecto });
const FAN = (k, que, par) => [
  op('En marcha (normal)', { [k]: 'ok' }, `${que} funciona a velocidad normal.`, { normal: true }),
  op('Marcha lenta', { [k]: 'lento' }, par.lento),
  op('Parado (avería)', { [k]: 'parado' }, par.parado),
];

export const ELEMENTOS_FRIO = {
  evaporador: { titulo: 'Evaporador', lee: (m) => `Evaporación ${m.Te.toFixed(1)} °C · recalentamiento ${m.SH.toFixed(1)} K · hielo ${Math.round((m.hielo || 0) * 100)} %`,
    queEs: 'Batería donde el refrigerante absorbe el calor de la cámara. Si se hiela o se queda sin aire, baja la presión de aspiración.',
    opciones: [
      acc('Cubrir de hielo (80 %)', 'hielo', 'La batería se tapa: baja el caudal de aire, baja la presión de baja y sube el recalentamiento. Salta el aviso de hielo.', 0.8),
      acc('Quitar el hielo', 'hielo', 'Batería limpia: vuelve el caudal de aire normal.', 0),
    ] },
  vent_evap: { titulo: 'Ventiladores del evaporador', lee: (m) => `Estado: ${m.evapFan === 'ok' ? 'en marcha' : m.evapFan}`,
    queEs: 'Mueven el aire de la cámara por la batería. Sin ellos el evaporador se hiela y la cámara no se enfría.',
    opciones: FAN('evapFan', 'El ventilador', { lento: 'Menos aire: baja la presión de baja, sube el recalentamiento y empieza a formarse hielo.', parado: 'Sin aire: presión de baja muy baja, hielo rápido, la cámara sube. Puede saltar el presostato de baja.' }) },
  resistencias: { titulo: 'Resistencias de desescarche', lee: (m, ent) => `${m.desescarche ? 'calentando' : 'apagadas'} · ${ent.resistencias === 'ok' ? 'correctas' : 'QUEMADAS'}`,
    queEs: 'Funden el hielo de la batería durante el desescarche.',
    opciones: [
      op('Correctas (normal)', { resistencias: 'ok' }, 'En el desescarche funden el hielo en unos minutos.', { normal: true }),
      op('Quemadas (no calientan)', { resistencias: 'quemadas' }, 'El desescarche no funde el hielo: dura hasta el tiempo máximo, la batería sigue helada y salta el aviso de resistencias.'),
      acc('Forzar un desescarche ahora', 'desescarche', 'Para el compresor y los ventiladores, calientan las resistencias y se funde el hielo (mínimo 7 minutos simulados).'),
      acc('Parar el desescarche', 'paraDesescarche', 'Corta el desescarche en curso y vuelve a enfriar.'),
    ] },
  sonda_desc: { titulo: 'Sonda de fin de desescarche', lee: (m, ent) => (ent.sondaDesc === 'ok' ? 'correcta' : 'AVERIADA'),
    queEs: 'Detecta que la batería ya está limpia y da por terminado el desescarche.',
    opciones: [
      op('Correcta (normal)', { sondaDesc: 'ok' }, 'El desescarche termina al fundirse el hielo.', { normal: true }),
      op('Averiada', { sondaDesc: 'fallo' }, 'Nunca detecta el fin: el desescarche dura hasta el tiempo máximo (25-40 min) y la cámara se calienta de más.'),
    ] },
  puerta: { titulo: 'Puerta de la cámara', lee: (m, ent) => (ent.puerta ? 'ABIERTA' : 'cerrada'),
    queEs: 'Cada apertura mete calor y humedad.',
    opciones: [op('Cerrada (normal)', { puerta: false }, 'Solo entra la carga térmica normal.', { normal: true }), op('Abierta', { puerta: true }, 'Entra mucho calor (+2,5 kW): sube la temperatura, se forma hielo más rápido y salta la alarma de puerta abierta.')] },
  sonda_camara: { titulo: 'Sonda / termostato de la cámara', lee: (m, ent) => `Marca ${(m.tCam + (ent.sondaOffset || 0)).toFixed(1)} °C · real ${m.tCam.toFixed(1)} °C`,
    queEs: 'Mide la temperatura y manda arrancar o parar el compresor.',
    opciones: [
      op('Bien calibrada (normal)', { sondaOffset: 0 }, 'La temperatura real coincide con la consigna.', { normal: true }),
      op('Marca 4 K de menos', { sondaOffset: -4 }, 'Cree que hace más frío del real: el compresor para antes y la cámara queda más caliente.'),
      op('Marca 4 K de más', { sondaOffset: 4 }, 'Cree que hace más calor del real: el compresor trabaja de más y la cámara queda muy fría.'),
    ] },
  compresor: { titulo: 'Compresor', lee: (m) => `${m.marcha ? 'en marcha' : 'parado'} · ${m.I.toFixed(1)} A · descarga ${m.Td.toFixed(0)} °C`,
    queEs: 'Aspira el gas de baja presión y lo comprime. Es el corazón del circuito.',
    opciones: [
      op('Motor normal', { compEstado: 'ok', rendimiento: 100, contactor: 'ok' }, 'Funciona con normalidad.', { normal: true }),
      op('Gripado', { compEstado: 'gripado' }, 'Consumo cinco veces el nominal: salta el térmico del compresor.'),
      op('Motor quemado', { compEstado: 'motor_quemado' }, 'No hay consumo aunque haya orden de marcha: alarma de fallo de motor.'),
      op('Falta una fase', { compEstado: 'falta_fase' }, 'Consume 2,6 veces más y salta el relé de fases o el térmico.'),
      op('Desgastado (rendimiento 55 %)', { rendimiento: 55 }, 'Presión de baja alta y de alta baja, poca potencia frigorífica y la cámara no llega a temperatura.'),
      op('Contactor pegado (no para)', { contactor: 'pegado' }, 'El compresor no se detiene al llegar a consigna: la cámara baja de más y puede helarse.'),
      op('Contactor que no cierra', { contactor: 'abierto' }, 'Con orden de marcha no arranca: la cámara sube y salta el aviso de sin arranque.'),
      op('Poco aceite (20 %)', { aceite: 20 }, 'Baja la presión diferencial de aceite y salta ese presostato tras un par de minutos.'),
    ] },
  presostato_ap: { titulo: 'Presostato de alta', lee: (m, ent) => `${m.pAlta.toFixed(1)} bar · corte ${ent.apCorte} bar`,
    queEs: 'Para el compresor si la presión de alta es excesiva.',
    opciones: [
      op('Corte normal (26 bar)', { apCorte: 26 }, 'Protege bien el compresor.', { normal: true }),
      op('Mal tarado (12 bar)', { apCorte: 12 }, 'Corta con presiones normales: el compresor para y arranca sin motivo.'),
    ] },
  presostato_bp: { titulo: 'Presostato de baja', lee: (m, ent) => `${m.pBaja.toFixed(1)} bar · corte ${ent.bpCorte} bar`,
    queEs: 'Para el compresor si la presión de aspiración es demasiado baja (falta de gas, hielo...).',
    opciones: [
      op('Corte normal (0,2 bar)', { bpCorte: 0.2 }, 'Protege el compresor contra funcionar en vacío.', { normal: true }),
      op('Corta en vacío (-0,3 bar)', { bpCorte: -0.3 }, 'No protege: el compresor puede funcionar sin gas y calentarse.'),
      op('Corte demasiado alto (3 bar)', { bpCorte: 3 }, 'Corta en funcionamiento normal: ciclos cortos.'),
    ] },
  presostato_aceite: { titulo: 'Presostato diferencial de aceite', lee: (m) => `${m.difAceite.toFixed(1)} bar`,
    queEs: 'Comprueba que la bomba de aceite lubrica el compresor.',
    opciones: [op('Aceite correcto (100 %)', { aceite: 100 }, 'Presión de aceite normal.', { normal: true }), op('Aceite bajo (20 %)', { aceite: 20 }, 'La presión de aceite cae: salta el presostato y para el compresor.')] },
  condensador: { titulo: 'Condensador', lee: (m) => `Condensación ${m.Tc.toFixed(1)} °C · ${m.pAlta.toFixed(1)} bar`,
    queEs: 'Cede al aire exterior el calor del gas. Si está sucio o sin aire sube la presión de alta.',
    opciones: [
      op('Limpio (normal)', { suciedad: 0 }, 'Intercambio de calor correcto.', { normal: true }),
      op('Sucio (60 %)', { suciedad: 60 }, 'Sube la presión de alta y la intensidad; baja el rendimiento.'),
      op('Muy sucio (90 %)', { suciedad: 90 }, 'Alta presión muy alta: puede saltar el presostato de alta.'),
      op('Aire en el circuito (3)', { incond: 3 }, 'La presión de alta sube más de lo que corresponde a la temperatura de condensación.'),
    ] },
  vent_cond: { titulo: 'Ventilador del condensador', lee: (m) => `Estado: ${m.condFan === 'ok' ? 'en marcha' : m.condFan}`,
    queEs: 'Mueve el aire exterior por el condensador.',
    opciones: FAN('condFan', 'El ventilador', { lento: 'Menos aire: la presión de alta sube y el consumo también.', parado: 'Sin aire: la presión de alta se dispara y salta el presostato de alta.' }) },
  recibidor: { titulo: 'Recibidor de líquido', lee: (m) => `Subenfriamiento ${m.SC.toFixed(1)} K`,
    queEs: 'Almacena el líquido. Con poca carga se queda sin líquido y baja el subenfriamiento.',
    opciones: [
      op('Carga correcta (100 %)', { carga: 100 }, 'Subenfriamiento y recalentamiento normales.', { normal: true }),
      op('Falta de gas (60 %)', { carga: 60 }, 'Baja la presión de baja, sube el recalentamiento y desaparece el subenfriamiento.'),
      op('Exceso de gas (140 %)', { carga: 140 }, 'Sube la presión de alta y el subenfriamiento; riesgo de golpe de líquido.'),
      op('Fuga de gas en la sala (900 ppm)', { fugaPPM: 900 }, 'Salta el detector, suena la sirena y se parte el compresor según la matriz de emergencia.'),
    ] },
  filtro_sec: { titulo: 'Filtro secador', lee: (m, ent) => (ent.filtroSec ? `obstruido ${ent.filtroSec} %` : 'limpio'),
    queEs: 'Retiene humedad y suciedad. Si se obstruye se enfría a la salida (cae la temperatura).',
    opciones: [op('Limpio (normal)', { filtroSec: 0 }, 'Sin pérdida de carga.', { normal: true }), op('Obstruido (50 %)', { filtroSec: 50 }, 'Cae la presión tras el filtro: el visor hace burbujas y baja la presión de baja.'), op('Muy obstruido (90 %)', { filtroSec: 90 }, 'Falta de líquido en la válvula: presión de baja muy baja y recalentamiento alto.')] },
  visor: { titulo: 'Visor de líquido', lee: (m) => (m.SC < 1.5 && m.marcha ? 'burbujas' : 'limpio'),
    queEs: 'Se ve si el líquido va limpio o con burbujas (falta de gas o filtro obstruido).',
    opciones: [op('Carga correcta (100 %)', { carga: 100 }, 'Líquido limpio.', { normal: true }), op('Poco gas (65 %)', { carga: 65 }, 'Aparecen burbujas en el visor.')] },
  solenoide: { titulo: 'Válvula solenoide de líquido', lee: (m, ent) => (ent.solenoide ? 'abierta' : 'CERRADA'),
    queEs: 'Corta el paso de líquido cuando para el compresor (pump down).',
    opciones: [op('Abierta (normal)', { solenoide: true }, 'Pasa el líquido al evaporador.', { normal: true }), op('Cerrada / bobina quemada', { solenoide: false }, 'Sin líquido en el evaporador: la presión de baja cae y puede saltar el presostato de baja.')] },
  txv: { titulo: 'Válvula de expansión', lee: (m, ent) => `SH ajustado ${ent.shAjuste} K · obstrucción ${ent.obstruccionTXV} %`,
    queEs: 'Regula el líquido que entra al evaporador para mantener el recalentamiento.',
    opciones: [
      op('Bien (normal)', { obstruccionTXV: 0, shAjuste: 7, aperturaTXV: 100 }, 'Recalentamiento de 7 K y apertura bien ajustada.', { normal: true }),
      op('Obstruida (70 %)', { obstruccionTXV: 70 }, 'Poco líquido: baja la presión de baja y sube el recalentamiento.'),
      op('Mal regulada (SH 2 K)', { shAjuste: 2 }, 'Demasiado líquido: recalentamiento casi nulo y riesgo de golpe de líquido.'),
      op('Mal regulada (SH 14 K)', { shAjuste: 14 }, 'Poco líquido: la presión de baja baja y la descarga sube.'),
    ] },
  seta: { titulo: 'Seta de emergencia', lee: (m, ent) => (ent.seta ? 'PULSADA' : 'libre'),
    queEs: 'Corta todos los elementos de potencia.',
    opciones: [op('Libre (normal)', { seta: false }, 'Todo funciona.', { normal: true }), op('Pulsada', { seta: true }, 'Se paran compresor, ventiladores, solenoide y resistencias y suena la sirena.'),
      acc('Rearmar protecciones', 'rearmar', 'Rearma las protecciones enclavadas si ya no persiste su causa.'), acc('Silenciar o activar la sirena', 'silenciar', 'Cambia el estado de la sirena.')] },
  detector: { titulo: 'Detector de fugas', lee: (m, ent) => `${Math.round(m.fugaPPM ?? ent.fugaPPM)} ppm · umbral ${ent.fugaUmbral}`,
    queEs: 'Detecta refrigerante en la sala y activa la ventilación de emergencia.',
    opciones: [op('Sin fuga (normal)', { fugaPPM: 0 }, 'Sin alarma.', { normal: true }), op('Fuga de 900 ppm', { fugaPPM: 900 }, 'Supera el umbral: sirena, ventilación de emergencia y parada del compresor.')] },
};

export const ELEMENTOS_CLIMA = {
  split: { titulo: 'Unidad interior', lee: (m) => `Impulsa ${m.tImpulsion.toFixed(1)} °C · ${m.caudal} m³/h`,
    queEs: 'Evaporadora (en frío): enfría el aire del local.',
    opciones: [op('Placa correcta (normal)', { placa: 'ok', comunicacion: 'ok' }, 'La unidad responde.', { normal: true }), op('Placa averiada', { placa: 'fallo' }, 'No responde: compresor y ventiladores parados.'), op('Error de comunicación', { comunicacion: 'error' }, 'La exterior no recibe señal: para.')] },
  vent_int: { titulo: 'Ventilador interior', lee: (m) => (m.ventInt === 'ok' ? 'en marcha' : m.ventInt),
    queEs: 'Mueve el aire por la batería interior.',
    opciones: FAN('ventInt', 'El ventilador', { lento: 'Menos caudal: baja la presión de baja, la batería puede helarse y el aire sale más frío.', parado: 'Sin caudal: se hiela la batería y salta el antihielo o la baja presión.' }) },
  filtro: { titulo: 'Filtro de aire', lee: (m, ent) => `${ent.filtroSucio} % sucio`,
    queEs: 'Un filtro sucio frena el aire.',
    opciones: [op('Limpio (normal)', { filtroSucio: 0 }, 'Caudal completo.', { normal: true }), op('Sucio (60 %)', { filtroSucio: 60 }, 'Menos caudal y menos potencia.'), op('Colmatado (100 %)', { filtroSucio: 100 }, 'Casi sin aire: se hiela la evaporadora.')] },
  bomba: { titulo: 'Bomba de condensados', lee: (m, ent) => (ent.bombaCondensados === 'ok' ? `${m.condensados} L/h` : 'AVERIADA'),
    queEs: 'Evacúa el agua de la condensación.',
    opciones: [op('Funciona (normal)', { bombaCondensados: 'ok' }, 'Se evacúa el agua.', { normal: true }), op('Averiada', { bombaCondensados: 'fallo' }, 'Sube el nivel y el flotador de seguridad para la unidad tras un minuto.')] },
  termostato: { titulo: 'Termostato / sonda ambiente', lee: (m, ent) => `Marca ${(m.tInt + (ent.sondaOffset || 0)).toFixed(1)} °C`,
    queEs: 'Decide cuándo arranca y para el compresor.',
    opciones: [op('Bien (normal)', { sondaOffset: 0 }, 'Controla bien.', { normal: true }), op('Marca 4 K de menos', { sondaOffset: -4 }, 'En frío para antes y el local queda caliente.'), op('Marca 4 K de más', { sondaOffset: 4 }, 'En frío trabaja de más y el local queda frío.')] },
  compresor: { titulo: 'Compresor', lee: (m) => `${m.marcha ? 'en marcha' : 'parado'} · ${m.I.toFixed(1)} A · descarga ${m.Td.toFixed(0)} °C`,
    queEs: 'Comprime el gas.',
    opciones: [
      op('Normal', { compEstado: 'ok', rendimiento: 100, contactor: 'ok' }, 'Funciona bien.', { normal: true }),
      op('Gripado', { compEstado: 'gripado' }, 'Consumo muy alto: salta el térmico.'), op('Motor quemado', { compEstado: 'motor_quemado' }, 'No consume: alarma de fallo de motor.'),
      op('Falta una fase', { compEstado: 'falta_fase' }, 'Consumo alto y salta la protección.'), op('Desgastado (55 %)', { rendimiento: 55 }, 'Poca potencia: el local no llega a consigna.'),
      op('Contactor pegado', { contactor: 'pegado' }, 'No para al llegar a consigna.'), op('Contactor que no cierra', { contactor: 'abierto' }, 'No arranca con orden de marcha.'),
    ] },
  exterior: { titulo: 'Unidad exterior', lee: (m, ent) => `${(ent.modo === 'calor' ? m.Te : m.Tc).toFixed(1)} °C · ${(ent.modo === 'calor' ? m.pBaja : m.pAlta).toFixed(1)} bar`,
    queEs: 'Condensadora en frío; evaporadora en calor.',
    opciones: [op('Limpia (normal)', { suciedadExt: 0 }, 'Buen intercambio.', { normal: true }), op('Sucia (60 %)', { suciedadExt: 60 }, 'Sube la presión de alta y el consumo.'), op('Muy sucia (90 %)', { suciedadExt: 90 }, 'Puede saltar la alta presión.'),
      op('Calor extremo (46 °C)', { tExt: 46 }, 'Pierde potencia y sube la presión de alta.'), op('Modo bomba de calor', { modo: 'calor' }, 'Cambia a calefacción (con desescarche si hay escarcha).'), op('Modo frío', { modo: 'frio' }, 'Vuelve a refrigerar.')] },
  vent_ext: { titulo: 'Ventilador exterior', lee: (m) => (m.ventExt === 'ok' ? 'en marcha' : m.ventExt),
    queEs: 'Mueve el aire de la unidad exterior.',
    opciones: FAN('ventExt', 'El ventilador', { lento: 'Menos aire: sube la presión de alta.', parado: 'La alta presión se dispara y salta el presostato.' }) },
  expansion: { titulo: 'Válvula de expansión', lee: (m) => `Recalentamiento ${m.SH.toFixed(1)} K`,
    queEs: 'Dosifica el líquido a la evaporadora.',
    opciones: [op('Bien (normal)', { obstruccion: 0, shAjuste: 7, aperturaTXV: 100 }, 'SH normal y apertura bien ajustada.', { normal: true }), op('Obstruida (50 %)', { obstruccion: 50 }, 'Baja la presión de baja, sube el recalentamiento.'), op('Mal regulada (SH 2 K)', { shAjuste: 2 }, 'Riesgo de golpe de líquido.'),
      op('Válvula de 4 vías atascada', { valvula4v: 'atascada' }, 'El equipo no invierte el ciclo: poca potencia útil.')] },
  gas: { titulo: 'Carga de refrigerante', lee: (m, ent) => `${ent.carga} % · SC ${m.SC.toFixed(1)} K`,
    queEs: 'Cantidad de gas en el circuito.',
    opciones: [op('Correcta (100 %)', { carga: 100 }, 'Valores normales.', { normal: true }), op('Falta de gas (60 %)', { carga: 60 }, 'Baja presión, recalentamiento alto, se hiela la evaporadora.'), op('Exceso de gas (140 %)', { carga: 140 }, 'Sube la alta y el consumo.'), op('Fuga de gas (900 ppm)', { fugaPPM: 900 }, 'Salta el detector y para el equipo.')] },
};

export const ELEMENTOS_VENT = {
  compuerta: { titulo: 'Compuerta de regulación', lee: (m, ent) => `${ent.compuerta} % abierta`, queEs: 'Regula el caudal.',
    opciones: [op('Abierta (normal)', { compuerta: 100 }, 'Caudal de diseño.', { normal: true }), op('Al 50 %', { compuerta: 50 }, 'Baja el caudal y sube la presión.'), op('Casi cerrada (20 %)', { compuerta: 20 }, 'Poco caudal: avisa de caudal bajo y el CO₂ sube.')] },
  filtro: { titulo: 'Filtro', lee: (m) => `ΔP ${m.dpFiltro.toFixed(0)} Pa`, queEs: 'Retiene el polvo. Sucio añade pérdida de carga.',
    opciones: [op('Limpio (normal)', { filtroSucio: 0 }, 'Poca pérdida.', { normal: true }), op('Sucio (60 %)', { filtroSucio: 60 }, 'Menos caudal.'), op('Colmatado (100 %)', { filtroSucio: 100 }, 'Caudal muy bajo y avisa de filtro sucio.')] },
  ventilador: { titulo: 'Ventilador', lee: (m) => `${m.caudal} m³/h · ${m.I.toFixed(2)} A`, queEs: 'Impulsa el aire.',
    opciones: [op('Normal', { ventEstado: 'ok', qMax: 3200 }, 'Funciona bien.', { normal: true }), op('Bloqueado', { ventEstado: 'bloqueado' }, 'Salta el térmico.'), op('Motor quemado', { ventEstado: 'motor_quemado' }, 'No consume ni mueve aire.'), op('Correa rota', { ventEstado: 'correa_rota' }, 'El motor gira pero no hay aire.'), op('Desgastado (curva baja)', { qMax: 1800 }, 'Menos caudal de diseño.')] },
  humo: { titulo: 'Detector de humo', lee: (m, ent) => (ent.humo ? 'HUMO' : 'normal'), queEs: 'Cierra el cortafuegos y para el ventilador.',
    opciones: [op('Sin humo (normal)', { humo: false }, 'Todo normal.', { normal: true }), op('Humo en el conducto', { humo: true }, 'Se para el ventilador y cierra la compuerta cortafuegos.')] },
  cortafuegos: { titulo: 'Compuerta cortafuegos', lee: (m, ent) => (ent.compuertaFuego === 'cerrada' ? 'CERRADA' : 'abierta'), queEs: 'Se cierra con humo o calor.',
    opciones: [op('Abierta (normal)', { compuertaFuego: 'abierta' }, 'Pasa el aire.', { normal: true }), op('Cerrada', { compuertaFuego: 'cerrada' }, 'Se corta el caudal.')] },
  local: { titulo: 'Local y ocupación', lee: (m, ent) => `${ent.personas} personas · CO₂ ${m.co2} ppm`, queEs: 'Más gente = más CO₂.',
    opciones: [op('Ocupación normal (20)', { personas: 20 }, 'Cumple el aire mínimo.', { normal: true }), op('Sala llena (60)', { personas: 60 }, 'CO₂ alto: incumple el aire mínimo (RITE).')] },
};

// ---- Apertura de la válvula de expansión, fugas, red eléctrica y cables entre unidades (1.196.0)
const TXV_OPS = [
  op('Muy cerrada (30 %)', { aperturaTXV: 30 }, 'Pasa poco líquido: la presión de baja cae, el recalentamiento se dispara, la descarga sube y la potencia frigorífica se hunde.'),
  op('Algo cerrada (70 %)', { aperturaTXV: 70 }, 'Falta algo de líquido: recalentamiento alto y presión de baja un poco baja.'),
  op('Bien ajustada (100 %)', { aperturaTXV: 100 }, 'Recalentamiento correcto y evaporador bien aprovechado.'),
  op('Algo abierta (130 %)', { aperturaTXV: 130 }, 'Pasa demasiado líquido: recalentamiento bajo y subenfriamiento alto; vigila el golpe de líquido.'),
  op('Muy abierta (150 %)', { aperturaTXV: 150 }, 'Inundación del evaporador: recalentamiento casi nulo, líquido hacia el compresor y aviso de golpe de líquido.'),
];
const FUGAS = (lugar, donde) => [
  op('Sin fuga (normal)', { fugaCircuito: 0 }, 'El circuito mantiene su carga.', { normal: true }),
  op(`Fuga lenta ${donde} (3 %/h)`, { fugaCircuito: 3, fugaLugar: lugar }, 'Pierde gas poco a poco: tras unas horas baja la presión de baja, sube el recalentamiento y aparecen burbujas en el visor.'),
  op(`Fuga rápida ${donde} (25 %/h)`, { fugaCircuito: 25, fugaLugar: lugar }, 'En pocas horas se queda sin gas: el compresor trabaja caliente y salta la baja presión.'),
  acc('Recargar el gas perdido', 'recargar', 'Devuelve la carga original. Hay que reparar antes la fuga o volverá a perderse.'),
];
const RED_OPS = (extra = []) => [
  op('Red correcta (normal)', { redFallo: 'ok', tensionPct: 100, diferencial: 'ok' }, 'La unidad recibe la tensión nominal y todas las fases.', { normal: true }),
  op('Monofásica 230 V', { alimentacion: 'monofasica', redFallo: 'ok' }, 'Equipo monofásico: una sola fase y neutro. Cualquier corte de fase o de neutro lo deja sin tensión.'),
  op('Trifásica 400 V', { alimentacion: 'trifasica', redFallo: 'ok' }, 'Equipo trifásico: tres fases. Una fase que falta deja el compresor funcionando a medias.'),
  op('Falta la fase S (trifásica)', { alimentacion: 'trifasica', redFallo: 'falta_S' }, 'El compresor zumba y la intensidad sube a más del doble: salta el relé de fases o el térmico.'),
  op('Secuencia de fases invertida', { alimentacion: 'trifasica', redFallo: 'secuencia' }, 'Un compresor scroll gira al revés: casi no comprime, baja consumo, presión de baja alta y de alta baja, mucho ruido. El relé de fases lo detecta.'),
  op('Neutro cortado', { redFallo: 'neutro' }, 'El mando de 230 V queda sin retorno: el equipo no arranca.'),
  op('Sin tensión (corte general)', { redFallo: 'sin_tension' }, 'La unidad exterior queda muerta: todo parado.'),
  op('Tensión baja (80 %)', { tensionPct: 80 }, 'Intensidad más alta y menos potencia; aviso de tensión fuera de rango.'),
  op('Tensión muy baja (70 %)', { tensionPct: 70 }, 'El compresor no consigue arrancar: contactor que bate y arranque imposible.'),
  op('Tensión alta (115 %)', { tensionPct: 115 }, 'Más intensidad y calentamiento del motor; aviso de tensión fuera de rango.'),
  op('Diferencial disparado', { diferencial: 'salta' }, 'Hay una derivación a tierra: se corta todo y no rearma hasta quitarla.'),
  ...extra,
];
ELEMENTOS_FRIO.txv.opciones.push(...TXV_OPS);
ELEMENTOS_CLIMA.expansion.opciones.push(...TXV_OPS);
ELEMENTOS_FRIO.evaporador.opciones.push(...FUGAS('evaporador', 'en el evaporador'));
ELEMENTOS_FRIO.condensador.opciones.push(...FUGAS('condensador', 'en el condensador'));
ELEMENTOS_FRIO.visor.opciones.push(...FUGAS('visor', 'en el visor y el filtro'));
ELEMENTOS_CLIMA.gas.opciones.push(...FUGAS('evaporador', 'en la unidad interior'));
ELEMENTOS_CLIMA.exterior.opciones.push(...RED_OPS());
ELEMENTOS_CLIMA.split.opciones.push(
  op('Cable de comunicación cortado', { comunicacion: 'cortado' }, 'La exterior no oye a la interior: no arranca y la interior da error de comunicación.'),
  op('Fase y neutro cruzados', { comunicacion: 'fase_neutro' }, 'La comunicación no se entiende: error de comunicación y equipo parado.'),
);
ELEMENTOS_FRIO.cuadro = { titulo: 'Cuadro eléctrico y red', lee: (m, ent) => `${ent.alimentacion === 'monofasica' ? 'monofásica 230 V' : 'trifásica 400 V'} · ${ent.tensionPct} % · ${m.I.toFixed(1)} A`,
  queEs: 'Alimentación de la condensadora, protecciones, mando y seta. Aquí se simulan los fallos de red y los cables entre unidades.',
  opciones: RED_OPS([
    op('Cable de mando cortado', { cableMando: 'cortado' }, 'El termostato pide frío pero la orden no llega a la condensadora: la cámara sube sin que arranque el compresor.'),
    op('Cable de mando en cortocircuito', { cableMando: 'cortocircuito' }, 'Funde el fusible de mando y se paran compresor, solenoide y resistencias hasta repararlo.'),
    op('Cable de mando correcto', { cableMando: 'ok' }, 'La orden del termostato llega a la condensadora.'),
    op('Ventiladores del evaporador sin alimentación', { cableVentEvap: 'cortado' }, 'No hay tensión en los motores del evaporador: sin aire, el evaporador se hiela y la cámara sube.'),
    op('Ventiladores del evaporador con alimentación', { cableVentEvap: 'ok' }, 'Los motores reciben tensión.'),
    op('Seta pulsada', { seta: true }, 'Se paran compresor, ventiladores, solenoide y resistencias y suena la sirena.'),
    acc('Rearmar protecciones', 'rearmar', 'Rearma las protecciones enclavadas si ya no persiste su causa.'),
    acc('Silenciar o activar la sirena', 'silenciar', 'Cambia el estado de la sirena.'),
  ]) };

export const ELEMENTOS = { frio: ELEMENTOS_FRIO, clima: ELEMENTOS_CLIMA, vent: ELEMENTOS_VENT };

// ---- Enfriadora de agua (aire y agua con torre)
const COMP_OPS = [
  op('Funciona (normal)', { compEstado: 'ok', contactor: 'ok', rendimiento: 100, aceite: 100 }, 'Compresor sano.', { normal: true }),
  op('Gripado', { compEstado: 'gripado' }, 'Intensidad altísima y salta el térmico.'),
  op('Motor quemado', { compEstado: 'motor_quemado' }, 'El contactor cierra pero no circula corriente: fallo de motor.'),
  op('Falta una fase', { compEstado: 'falta_fase' }, 'Zumba, intensidad muy alta y salta el relé de fases o el térmico.'),
  op('Válvulas gastadas (60 %)', { rendimiento: 60 }, 'Comprime mal: menos potencia, la presión de baja sube y la de alta baja.'),
  op('Poco aceite (20 %)', { aceite: 20 }, 'Falta lubricación: riesgo de gripado y alarma de aceite.'),
  op('Contactor pegado', { contactor: 'pegado' }, 'El compresor no se para aunque el termostato lo pida.'),
  op('Contactor que no cierra', { contactor: 'abierto' }, 'El compresor no arranca aunque haya orden de marcha.'),
];
const BOMBA_OPS = (k, que, ef) => [
  op('En marcha (normal)', { [k]: 'ok' }, `${que} da el caudal de diseño.`, { normal: true }),
  op('Lenta', { [k]: 'lento' }, ef.lento), op('Parada (avería)', { [k]: 'parado' }, ef.parado),
];
ELEMENTOS.chiller = {
  edificio: { titulo: 'Edificio (consumo)', lee: (m, ent) => `carga ${ent.cargaKW} kW · retorno ${m.tRet.toFixed(1)} °C`, queEs: 'Lo que pide frío: fancoils, climatizadoras, proceso.',
    opciones: [op('Carga de 60 kW (normal)', { cargaKW: 60 }, 'La enfriadora cicla con normalidad.', { normal: true }), op('Carga baja (15 kW)', { cargaKW: 15 }, 'Ciclos cortos del compresor si falta inercia en el agua.'), op('Carga muy alta (95 kW)', { cargaKW: 95 }, 'La máquina trabaja casi sin parar y el agua puede no llegar a consigna.'), op('Poca inercia (2000 kJ/K)', { capAgua: 2000 }, 'El agua cambia de temperatura rápido: arranques y paradas frecuentes.')] },
  filtro_y: { titulo: 'Filtro Y del agua', lee: (m, ent) => `${ent.filtroAgua} % obstruido · caudal ${m.caudal} m³/h`, queEs: 'Retiene la suciedad del circuito. Si se tapa baja el caudal por el evaporador.',
    opciones: [op('Limpio (normal)', { filtroAgua: 0 }, 'Caudal normal.', { normal: true }), op('Sucio (60 %)', { filtroAgua: 60 }, 'Baja el caudal y sube el salto de temperatura del agua.'), op('Casi tapado (90 %)', { filtroAgua: 90 }, 'Poco caudal: salta el flujostato o el antihielo.')] },
  bomba_evap: { titulo: 'Bomba de agua fría', lee: (m) => `${m.bomba} · ${m.caudal} m³/h`, queEs: 'Mueve el agua entre el edificio y el evaporador.',
    opciones: BOMBA_OPS('bombaEvap', 'La bomba', { lento: 'Menos caudal: el salto de agua sube y baja la presión de baja.', parado: 'Sin caudal: salta el flujostato y para el compresor. Sin flujostato se congelaría el evaporador.' }) },
  evaporador: { titulo: 'Evaporador de placas', lee: (m) => `Evaporación ${m.Te.toFixed(1)} °C · agua sale a ${m.tSal.toFixed(1)} °C`, queEs: 'Intercambiador donde el refrigerante enfría el agua. Con poco caudal o sin glicol puede congelarse.',
    opciones: [op('Glicol 0 % (normal)', { glicol: 0 }, 'Agua sin anticongelante: no bajar de 5 °C.', { normal: true }), op('Glicol 25 %', { glicol: 25 }, 'Protege hasta unos -10 °C pero transmite algo peor el calor.'), op('Consigna 3 °C sin glicol', { tConsigna: 3, glicol: 0 }, 'Riesgo de hielo: salta el antihielo.'), ...FUGAS('evaporador', 'en el evaporador').slice(1, 3)] },
  flujostato: { titulo: 'Flujostato del evaporador', lee: (m) => (m.flujoRel < 0.3 ? 'SIN FLUJO' : 'con flujo'), queEs: 'Corta el compresor si no hay agua circulando.',
    opciones: [op('Antihielo 3,5 °C (normal)', { antihieloT: 3.5 }, 'Protección normal.', { normal: true }), op('Antihielo 1 °C (mal ajustado)', { antihieloT: 1 }, 'La protección salta demasiado tarde: riesgo de hielo.'), op('Antihielo 6 °C', { antihieloT: 6 }, 'La protección salta casi siempre.')] },
  txv: { titulo: 'Válvula de expansión', lee: (m, ent) => `SH ${m.SH.toFixed(1)} K · apertura ${ent.aperturaTXV} %`, queEs: 'Dosifica el refrigerante que entra al evaporador.',
    opciones: [op('Bien (normal)', { obstruccionTXV: 0, shAjuste: 6, aperturaTXV: 100 }, 'Recalentamiento correcto.', { normal: true }), op('Obstruida (70 %)', { obstruccionTXV: 70 }, 'Poco líquido: baja la presión de baja.'), ...TXV_OPS.filter((o) => o.patch.aperturaTXV !== 100)] },
  compresor: { titulo: 'Compresor', lee: (m) => `${m.marcha ? 'en marcha' : 'parado'} · ${m.I.toFixed(0)} A · descarga ${m.Td.toFixed(0)} °C`, queEs: 'Comprime el refrigerante y mueve el ciclo.', opciones: COMP_OPS },
  condensador: { titulo: 'Condensador', lee: (m) => `Condensación ${m.Tc.toFixed(1)} °C · ${m.pAlta.toFixed(1)} bar`, queEs: 'Cede el calor al aire o al agua de la torre.',
    opciones: [op('Normal', { suciedad: 0, incrustacion: 0, incond: 0, carga: 100 }, 'Buen intercambio.', { normal: true }), op('Muy sucio / incrustado', { suciedad: 75, incrustacion: 75 }, 'Sube la condensación y el consumo.'), op('Aire en el circuito', { incond: 3 }, 'La presión de alta sube sin que suba la temperatura de condensación.'), op('Exceso de gas (130 %)', { carga: 130 }, 'Se inunda el condensador: alta presión y subenfriamiento alto.'), ...FUGAS('condensador', 'en el condensador').slice(1)] },
  vent_cond: { titulo: 'Ventiladores del condensador', lee: (m) => m.condFan, queEs: 'Mueven el aire por el condensador.', opciones: FAN('condFan', 'El ventilador', { lento: 'Menos aire: sube la presión de alta.', parado: 'Sin aire: la alta sube hasta que salta el presostato o la descarga.' }) },
  bomba_cond: { titulo: 'Bomba de condensación', lee: (m, ent) => `${ent.bombaCond} · flujo ${Math.round(m.flujoCond * 100)} %`, queEs: 'Lleva el agua entre el condensador y la torre.',
    opciones: BOMBA_OPS('bombaCond', 'La bomba', { lento: 'Poco caudal: sube la condensación.', parado: 'Sin agua en el condensador: salta el flujostato de condensación.' }) },
  torre: { titulo: 'Torre de refrigeración', lee: (m, ent) => `agua a ${m.tTorre.toFixed(1)} °C · nivel ${ent.nivelTorre} %`, queEs: 'Enfría el agua del condensador evaporando una parte. Depende de la temperatura de bulbo húmedo.',
    opciones: [...FAN('fanTorre', 'El ventilador', { lento: 'La torre enfría menos: sube la condensación.', parado: 'La torre casi no enfría: condensación alta y aviso.' }), op('Nivel normal (100 %)', { nivelTorre: 100 }, 'La balsa tiene agua.'), op('Nivel bajo (10 %)', { nivelTorre: 10 }, 'La bomba aspira aire y cae el caudal: salta el flujostato.'), op('Día húmedo (29 °C húmedo)', { tBH: 29 }, 'La torre se acerca menos a la temperatura de diseño y sube la condensación.'), op('Día seco (18 °C húmedo)', { tBH: 18 }, 'La torre enfría mucho: condensación baja.')] },
  cuadro: { titulo: 'Cuadro eléctrico y red', lee: (m, ent) => `${ent.alimentacion === 'monofasica' ? 'monofásica 230 V' : 'trifásica 400 V'} · ${ent.tensionPct} % · ${m.I.toFixed(0)} A`, queEs: 'Alimentación del compresor y de las bombas, protecciones y seta.',
    opciones: RED_OPS([op('Seta pulsada', { seta: true }, 'Se para todo y suena la sirena.'), acc('Rearmar protecciones', 'rearmar', 'Rearma las protecciones enclavadas si ya no persiste su causa.'), acc('Recargar el gas perdido', 'recargar', 'Restituye la carga original.')]) },
};
ELEMENTOS.chiller_agua = ELEMENTOS.chiller;

// ---- UTA
ELEMENTOS.uta = {
  compuerta_ext: { titulo: 'Compuerta de aire exterior', lee: (m, ent) => `${ent.compuertaExt} % abierta · ${ent.renovacionPct} % de renovación`, queEs: 'Deja entrar aire nuevo del exterior. Más aire exterior = más carga en verano.',
    opciones: [op('Abierta (normal)', { compuertaExt: 100, renovacionPct: 30 }, 'Entra el 30 % de aire exterior.', { normal: true }), op('Cerrada', { compuertaExt: 0 }, 'No entra aire nuevo: sube el CO2 del local pero baja la carga.'), op('Todo aire exterior (100 %)', { compuertaExt: 100, renovacionPct: 100 }, 'La batería trabaja al máximo y el local puede no llegar a consigna.')] },
  compuerta_ret: { titulo: 'Compuerta de retorno', lee: (m, ent) => `${ent.compuertaRet} % abierta`, queEs: 'Recircula el aire del local.',
    opciones: [op('Abierta (normal)', { compuertaRet: 100 }, 'Retorno libre.', { normal: true }), op('Medio cerrada (40 %)', { compuertaRet: 40 }, 'Entra proporcionalmente más aire exterior.'), op('Cerrada (0 %)', { compuertaRet: 0 }, 'Todo el aire viene de fuera y el equipo trabaja muy forzado.')] },
  filtros: { titulo: 'Filtros', lee: (m) => `${m.dpFiltros.toFixed(0)} Pa de pérdida`, queEs: 'Prefiltro y filtro fino. Sucios reducen el caudal y disparan el presostato diferencial.',
    opciones: [op('Limpios (normal)', { filtroSucio: 0, filtroFino: 0 }, 'Caudal de diseño.', { normal: true }), op('Prefiltro sucio (80 %)', { filtroSucio: 80 }, 'Baja algo el caudal.'), op('Colmatados (100 %)', { filtroSucio: 100, filtroFino: 100 }, 'Caudal muy bajo y aviso de filtros.')] },
  bateria: { titulo: 'Batería de agua fría', lee: (m) => `${m.Qfrio.toFixed(1)} kW · agua sale a ${m.tAguaSal.toFixed(1)} °C`, queEs: 'Enfría el aire con agua de la enfriadora.',
    opciones: [op('Limpia y purgada (normal)', { bateriaSucia: 0, aireBateria: 0, tAguaEnt: 7 }, 'Buen intercambio.', { normal: true }), op('Aletas sucias (70 %)', { bateriaSucia: 70 }, 'Menos potencia: la impulsión sale más caliente.'), op('Aire en la batería (60 %)', { aireBateria: 60 }, 'Parte de la batería no recibe agua: poca potencia.'), op('Agua a 12 °C', { tAguaEnt: 12 }, 'Menos diferencia de temperatura con el aire: menos potencia.')] },
  valvula: { titulo: 'Válvula de 3 vías', lee: (m, ent) => `${Math.round(m.valv * 100)} % abierta (pide ${Math.round(m.valvTarget * 100)} %) · ${ent.valvulaEstado}`, queEs: 'Regula el agua que pasa por la batería según la temperatura del local.',
    opciones: [op('Regula bien (normal)', { valvulaEstado: 'ok' }, 'Mantiene el local en consigna.', { normal: true }), op('Atascada cerrada', { valvulaEstado: 'atascada_cerrada' }, 'No pasa agua: el local no se enfría.'), op('Atascada abierta', { valvulaEstado: 'atascada_abierta' }, 'Siempre a tope: impulsión muy fría.'), op('Actuador sin respuesta', { valvulaEstado: 'actuador_fallo' }, 'Se queda en la posición en que estaba y no sigue al regulador.')] },
  bomba: { titulo: 'Bomba de agua fría', lee: (m) => m.bomba, queEs: 'Mueve el agua entre la enfriadora y la batería.', opciones: BOMBA_OPS('bombaAgua', 'La bomba', { lento: 'Poco caudal de agua: menos potencia.', parado: 'Sin agua: la batería no enfría.' }) },
  ventilador: { titulo: 'Ventilador de impulsión', lee: (m) => `${m.caudal} m³/h · ${m.I.toFixed(1)} A`, queEs: 'Mueve el aire por filtros y batería.',
    opciones: [op('Funciona (normal)', { ventEstado: 'ok' }, 'Caudal de diseño.', { normal: true }), op('Lento (variador)', { ventEstado: 'lento' }, 'Menos caudal y menos intensidad.'), op('Correa rota', { ventEstado: 'correa_rota' }, 'El motor gira libre: intensidad baja y casi no hay aire.'), op('Turbina bloqueada', { ventEstado: 'bloqueado' }, 'Intensidad altísima y salta el térmico.'), op('Motor quemado', { ventEstado: 'motor_quemado' }, 'Sin corriente: no mueve aire.')] },
  sonda: { titulo: 'Sonda de temperatura del local', lee: (m, ent) => `${(m.tLocal + (ent.sondaOffset || 0)).toFixed(1)} °C leídos · real ${m.tLocal.toFixed(1)} °C`, queEs: 'El regulador abre o cierra la válvula según esta sonda.',
    opciones: [op('Correcta (normal)', { sondaOffset: 0 }, 'Lee la temperatura real.', { normal: true }), op('Marca 4 K de menos', { sondaOffset: -4 }, 'El regulador cree que hace más frío y el local queda caliente.'), op('Marca 4 K de más', { sondaOffset: 4 }, 'El local queda demasiado frío.')] },
  local: { titulo: 'Local', lee: (m, ent) => `${m.tLocal.toFixed(1)} °C · carga ${ent.cargaLocal} kW`, queEs: 'Sala que se climatiza.',
    opciones: [op('Carga normal (12 kW)', { cargaLocal: 12 }, 'La UTA mantiene la consigna.', { normal: true }), op('Carga alta (25 kW)', { cargaLocal: 25 }, 'La batería llega a su límite y el local sube.'), op('Calor exterior 42 °C', { tExt: 42 }, 'Sube la carga del aire exterior.')] },
  humo: { titulo: 'Detector de humo', lee: (m, ent) => (ent.humo ? 'HUMO' : 'normal'), queEs: 'Para el ventilador si detecta humo.', opciones: [op('Sin humo (normal)', { humo: false }, 'Todo normal.', { normal: true }), op('Humo en el conducto', { humo: true }, 'Se para el ventilador y suena la sirena.'), acc('Rearmar protecciones', 'rearmar', 'Rearma si ya no persiste la causa.')] },
  cuadro: { titulo: 'Cuadro eléctrico y red', lee: (m, ent) => `${ent.tensionPct} % · ${m.I.toFixed(1)} A`, queEs: 'Alimentación del ventilador y de la bomba.', opciones: RED_OPS([op('Seta pulsada', { seta: true }, 'Se para todo.'), acc('Rearmar protecciones', 'rearmar', 'Rearma si ya no persiste la causa.')]) },
};

// ---- VRV / VRF
const UNID = (i, nombre) => ({ titulo: `Interior ${i}: ${nombre}`, lee: (m, ent) => { const x = m.unidades[i - 1]; return `${x.vivo ? `${x.t.toFixed(1)} °C · ${x.q.toFixed(1)} kW` : 'sin respuesta'} · dir. ${x.dir} · ${ent[`u${i}Estado`]}`; },
  queEs: 'Unidad interior con su válvula de expansión electrónica (EEV) y su ventilador. Cada una regula su local y pide potencia a la exterior.',
  opciones: [
    op('Encendida y normal', { [`u${i}On`]: true, [`u${i}Estado`]: 'ok', [`u${i}Dir`]: i }, 'La unidad pide frío según su consigna.', { normal: true }),
    op('Apagada', { [`u${i}On`]: false }, 'Deja de pedir potencia: la exterior baja de frecuencia.'),
    op('EEV atascada cerrada', { [`u${i}Estado`]: 'eev_cerrada' }, 'No le llega refrigerante: su local no se enfría y su batería queda caliente. Las demás siguen bien.'),
    op('EEV atascada abierta', { [`u${i}Estado`]: 'eev_abierta' }, 'Deja pasar demasiado líquido: recalentamiento bajo, riesgo de golpe de líquido y de robar potencia a las demás.'),
    op('Sin comunicación', { [`u${i}Estado`]: 'sin_comunicacion' }, 'La exterior no la oye: no recibe frío y da error de comunicación.'),
    op('Sin alimentación', { [`u${i}Estado`]: 'sin_alimentacion' }, 'Unidad muerta: sin pantalla, sin ventilador y sin respuesta.'),
    op('Filtro muy sucio', { [`u${i}Estado`]: 'filtro_sucio' }, 'Menos caudal de aire y menos potencia.'),
    op('Ventilador parado', { [`u${i}Estado`]: 'ventilador_parado' }, 'Sin aire: casi no enfría y puede helarse la batería.'),
    op('Dirección repetida', { [`u${i}Dir`]: i === 1 ? 2 : 1 }, 'Dos unidades con la misma dirección en el bus: una de ellas deja de controlarse.'),
    op('Consigna 20 °C', { [`u${i}Consigna`]: 20 }, 'Pide mucho más frío: sube la frecuencia del compresor.'),
    op('Carga alta del local', { [`u${i}Carga`]: 7 }, 'El local tiene mucha carga y tarda en llegar a consigna.'),
  ] });
ELEMENTOS.vrf = {
  u1: UNID(1, 'Salón'), u2: UNID(2, 'Dormitorio'), u3: UNID(3, 'Oficina'), u4: UNID(4, 'Sala de reuniones'),
  exterior: { titulo: 'Unidad exterior VRV/VRF', lee: (m) => `${Math.round(m.freq * 100)} % de frecuencia · ${m.pAlta.toFixed(1)} / ${m.pBaja.toFixed(1)} bar`, queEs: 'Condensadora con compresor inverter: ajusta su velocidad a lo que piden las interiores.',
    opciones: [op('Limpia (normal)', { suciedadExt: 0, tExt: 35 }, 'Buen intercambio.', { normal: true }), op('Batería sucia (75 %)', { suciedadExt: 75 }, 'Sube la presión de alta y el consumo.'), op('Calor extremo (46 °C)', { tExt: 46 }, 'Baja la potencia y sube la alta.'), op('Placa del inverter averiada', { placaExt: 'fallo' }, 'No gobierna el compresor: todo parado.'), op('Placa correcta', { placaExt: 'ok' }, 'El inverter responde.')] },
  compresor: { titulo: 'Compresor inverter', lee: (m) => `${m.marcha ? 'en marcha' : 'parado'} · ${m.I.toFixed(1)} A · descarga ${m.Td.toFixed(0)} °C`, queEs: 'Compresor de velocidad variable.', opciones: COMP_OPS.filter((o) => !/Contactor pegado/.test(o.label)) },
  vent_ext: { titulo: 'Ventilador exterior', lee: (m) => m.ventExt, queEs: 'Mueve el aire por la batería exterior.', opciones: FAN('ventExt', 'El ventilador', { lento: 'Menos aire: sube la presión de alta.', parado: 'Sin aire: salta la alta presión.' }) },
  bus: { titulo: 'Bus de comunicación F1-F2', lee: (m, ent) => ent.bus === 'ok' ? 'correcto' : ent.bus, queEs: 'Dos hilos que comunican la exterior con todas las interiores.',
    opciones: [op('Correcto (normal)', { bus: 'ok' }, 'La exterior habla con las cuatro interiores.', { normal: true }), op('Cortado', { bus: 'cortado' }, 'La exterior no ve a ninguna interior: todas sin respuesta y el sistema parado.'), op('Polaridad invertida', { bus: 'cruzado' }, 'No se entiende nadie: error de comunicación en todo el sistema.')] },
  refnet: { titulo: 'Refrigerante y ramificaciones', lee: (m, ent) => `carga ${m.cargaEf.toFixed(0)} % · SC ${m.SC.toFixed(1)} K`, queEs: 'Tuberías de gas y líquido, derivaciones REFNET y carga total del sistema.',
    opciones: [op('Carga correcta (normal)', { carga: 100, fugaCircuito: 0 }, 'Todo en orden.', { normal: true }), op('Poco gas (55 %)', { carga: 55 }, 'Recalentamiento alto y subenfriamiento nulo.'), op('Exceso de gas (130 %)', { carga: 130 }, 'Alta presión elevada.'), ...FUGAS('soldadura', 'en una unión').slice(1)] },
  cuadro: { titulo: 'Cuadro eléctrico y red', lee: (m, ent) => `${ent.tensionPct} % · ${m.I.toFixed(1)} A`, queEs: 'Alimentación de la exterior y de las interiores.', opciones: RED_OPS([acc('Rearmar protecciones', 'rearmar', 'Rearma las protecciones enclavadas si ya no persiste la causa.')]) },
  pc: { titulo: 'PC / herramienta de servicio', lee: (m) => m.unidades.map((x) => `${x.nombre}: ${x.vivo ? `${x.t.toFixed(0)} °C` : 'sin respuesta'}`).join(' · '), queEs: 'Equipo de diagnóstico conectado al bus: muestra direcciones, estados, presiones, frecuencia y errores de cada unidad.', opciones: [acc('Rearmar protecciones', 'rearmar', 'Rearma desde el software de servicio.')] },
};
for (const i of [1, 2, 3, 4]) ELEMENTOS.vrf[`eev${i}`] = ELEMENTOS.vrf[`u${i}`];
