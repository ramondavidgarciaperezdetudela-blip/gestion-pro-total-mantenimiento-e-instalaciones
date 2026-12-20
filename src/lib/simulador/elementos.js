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

// ---- Calefacción, gas, fontanería y solar
const RED_SIMPLE_OPS = (extra = []) => [
  op('Alimentación correcta (normal)', { redFallo: 'ok', diferencial: 'ok' }, 'Todo con tensión.', { normal: true }),
  op('Sin tensión', { redFallo: 'sin_tension' }, 'Todo parado: sin corriente no funciona nada eléctrico.'),
  op('Diferencial disparado', { diferencial: 'salta' }, 'Hay una derivación a tierra: salta y no rearma hasta quitarla.'),
  op('Paro de emergencia pulsado', { seta: true }, 'Se para todo.'), op('Paro de emergencia liberado', { seta: false }, 'Se puede rearmar.'), acc('Rearmar protecciones', 'rearmar', 'Rearma las alarmas con enclavamiento si ya no hay causa.'), ...extra,
];
ELEMENTOS.calefaccion = {
  gas: { titulo: 'Llave de gas de la caldera', lee: (m, ent) => ent.gas, queEs: 'Llave de corte del gas antes de la caldera.', opciones: [op('Abierta (normal)', { gas: 'ok' }, 'Llega gas.', { normal: true }), op('Cerrada', { gas: 'cerrado' }, 'Intenta encender y se bloquea por falta de gas.'), op('Presión muy baja', { gas: 'bajo' }, 'No hay llama estable.')] },
  humos: { titulo: 'Evacuación de humos', lee: (m, ent) => ent.tiro, queEs: 'Tubo de humos con ventilador y presostato de tiro.', opciones: [op('Libre (normal)', { tiro: 'ok' }, 'Combustión correcta.', { normal: true }), op('Obstruida', { tiro: 'obstruido' }, 'El presostato de humos corta el quemador y sube el CO.')] },
  caldera: { titulo: 'Caldera de condensación', lee: (m, ent) => `${m.tCal.toFixed(0)} °C · ${ent.potKW} kW · rendimiento ${(m.rendimiento * 100).toFixed(0)} %`, queEs: 'Calienta el agua del circuito. Condensa si el retorno está por debajo de 55 °C.',
    opciones: [op('Ida a 65 °C (normal)', { tIda: 65, potKW: 24 }, 'Ajuste de uso normal.', { normal: true }), op('Ida a 45 °C (suelo radiante)', { tIda: 45 }, 'Máxima condensación y rendimiento.'), op('Ida a 85 °C', { tIda: 85 }, 'No condensa: baja el rendimiento.'), op('Potencia corta (12 kW)', { potKW: 12 }, 'Tarda mucho en llegar a consigna con frío.'), op('Frío extremo (-8 °C)', { tExt: -8 }, 'Sube la demanda.')] },
  quemador: { titulo: 'Quemador y electrodo de ionización', lee: (m, ent) => `${m.quem ? 'encendido' : 'apagado'} · ionización ${ent.ionizacion}`, queEs: 'Enciende con chispa y vigila la llama con la ionización.',
    opciones: [op('Correcto (normal)', { ionizacion: 'ok' }, 'Enciende a la primera.', { normal: true }), op('Electrodo sucio', { ionizacion: 'sucia' }, 'Llama inestable con apagados.'), op('Sin señal', { ionizacion: 'fallo' }, 'Tres intentos y bloqueo.'), acc('Rearmar el bloqueo', 'rearmar', 'Reintenta el encendido si ya no hay fallo.')] },
  sifon: { titulo: 'Sifón de condensados', lee: (m, ent) => ent.condensados, queEs: 'Evacua el agua de la condensación.', opciones: [op('Libre (normal)', { condensados: 'ok' }, 'Desagua.', { normal: true }), op('Obstruido', { condensados: 'obstruido' }, 'La caldera se bloquea.')] },
  bomba: { titulo: 'Circulador', lee: (m) => m.bomba, queEs: 'Mueve el agua entre caldera y radiadores.', opciones: BOMBA_OPS('bombaEstado', 'El circulador', { lento: 'Menos caudal: radiadores tibios.', parado: 'Sin caudal: la caldera se calienta y los radiadores se quedan fríos.' }) },
  sonda: { titulo: 'Sonda de temperatura de ida', lee: (m, ent) => `${(m.tCal + ent.sondaIdaOffset).toFixed(0)} °C leídos · real ${m.tCal.toFixed(0)} °C`, queEs: 'La caldera regula con esta sonda.',
    opciones: [op('Correcta (normal)', { sondaIdaOffset: 0 }, 'Lee lo real.', { normal: true }), op('Marca 20 K de menos', { sondaIdaOffset: -20 }, 'La caldera cree que está fría y se pasa de temperatura: salta el termostato de seguridad.'), op('Marca 15 K de más', { sondaIdaOffset: 15 }, 'La caldera para antes: casa fría.')] },
  vaso: { titulo: 'Vaso de expansión y presión', lee: (m, ent) => `${m.presion.toFixed(2)} bar · vaso ${ent.vaso}`, queEs: 'Absorbe la dilatación del agua. Presión de llenado en frío: 1-1,5 bar.',
    opciones: [op('Correcto (normal)', { vaso: 'ok', presionFria: 1.5, fugaAgua: 0 }, 'Presión estable.', { normal: true }), op('Sin precarga', { vaso: 'perdido' }, 'Con el calor la presión se dispara y abre la válvula de seguridad.'), op('Poca presión (0,5 bar)', { presionFria: 0.5 }, 'La caldera se bloquea por baja presión.'), op('Fuga de 3 L/h', { fugaAgua: 3 }, 'La presión baja día a día.')] },
  radiadores: { titulo: 'Radiadores', lee: (m, ent) => `${m.Qloop.toFixed(1)} kW · llaves cerradas ${ent.llavesCerradas} %`, queEs: 'Emiten el calor al local.',
    opciones: [op('Limpios y purgados (normal)', { lodos: 0, aireCircuito: 0, llavesCerradas: 0 }, 'Emisión completa.', { normal: true }), op('Con aire (70 %)', { aireCircuito: 70 }, 'Fríos por arriba y con ruido.'), op('Con lodos (80 %)', { lodos: 80 }, 'Fríos por abajo y poco caudal.'), op('Mitad de llaves cerradas', { llavesCerradas: 50 }, 'Poco caudal: la ida se calienta de más.')] },
  termostato: { titulo: 'Termostato ambiente', lee: (m, ent) => `${m.tLocal.toFixed(1)} °C · consigna ${ent.tConsigna} °C · ${ent.termostato}`, queEs: 'Da la orden de calor a la caldera.',
    opciones: [op('Correcto (normal)', { termostato: 'ok' }, 'Regula bien.', { normal: true }), op('Sin orden (abierto)', { termostato: 'abierto' }, 'La casa no se calienta.'), op('Siempre pide calor', { termostato: 'cortocircuito' }, 'La casa se pasa de temperatura.'), op('Consigna 24 °C', { tConsigna: 24 }, 'Más consumo.'), op('Consigna 19 °C', { tConsigna: 19 }, 'Menos consumo.')] },
  cuadro: { titulo: 'Cuadro 230 V', lee: (m, ent) => ent.redFallo, queEs: 'Alimentación de la caldera.', opciones: RED_SIMPLE_OPS([op('Fase y neutro invertidos', { redFallo: 'fase_neutro' }, 'No ioniza la llama: bloqueo.')]) },
};
ELEMENTOS.gas = {
  llave: { titulo: 'Llave general de gas', lee: (m, ent) => ent.llaveGeneral, queEs: 'Corte manual del gas de toda la instalación.', opciones: [op('Abierta (normal)', { llaveGeneral: 'abierta' }, 'Hay gas.', { normal: true }), op('Cerrada', { llaveGeneral: 'cerrada' }, 'Sin gas: es el primer paso ante una fuga.')] },
  regulador: { titulo: 'Regulador de presión', lee: (m, ent) => `${m.preReg.toFixed(0)} mbar a la salida · ${ent.regulador}`, queEs: 'Baja la presión de la red a 22 mbar de consumo.', opciones: [op('Correcto (normal)', { regulador: 'ok', presionRed: 22 }, '22 mbar estables.', { normal: true }), op('Bloqueado en alta', { regulador: 'bloqueado_alto' }, 'Presión peligrosa: llamas largas y corte por presión alta.'), op('Presión baja', { regulador: 'baja' }, 'Los aparatos reciben poco gas.')] },
  contador: { titulo: 'Contador', lee: (m) => `${m.consumoKW.toFixed(0)} kW`, queEs: 'Mide el consumo. Los racores del contador son un sitio típico de fuga.', opciones: [op('Estanco (normal)', { fugaLh: 0 }, 'Sin fugas.', { normal: true }), op('Fuga en los racores (150 L/h)', { fugaLh: 150, fugaLugar: 'contador' }, 'Se acumula gas si hay poca ventilación.')] },
  electrovalvula: { titulo: 'Electroválvula de corte', lee: (m, ent) => `${m.cierre ? 'CERRADA' : 'abierta'} · ${ent.electrovalvula}`, queEs: 'Se cierra sola con el detector o si falta tensión.', opciones: [op('Correcta (normal)', { electrovalvula: 'ok' }, 'Corta cuando debe.', { normal: true }), op('No cierra', { electrovalvula: 'no_cierra' }, 'Aunque el detector la mande cerrar, sigue saliendo gas.'), op('No abre', { electrovalvula: 'no_abre' }, 'No llega gas a los aparatos.'), acc('Rearmar el corte', 'rearmar', 'Reabre la electroválvula si ya no hay gas ni causa de corte.')] },
  tuberia: { titulo: 'Tubería y uniones', lee: (m, ent) => (ent.fugaLh > 0 ? `fuga ${ent.fugaLh} L/h en ${ent.fugaLugar}` : 'estanca'), queEs: 'Se comprueba con detector, espuma y prueba de estanqueidad (caída de presión).',
    opciones: [op('Estanca (normal)', { fugaLh: 0 }, 'La presión no baja en la prueba.', { normal: true }), op('Fuga pequeña en enlace (150 L/h)', { fugaLh: 150, fugaLugar: 'enlace' }, 'Olor y pequeña caída en la prueba.'), op('Fuga en tubería empotrada (300 L/h)', { fugaLh: 300, fugaLugar: 'empotrada' }, 'Difícil de ver: se localiza por tramos.'), op('Fuga grande (800 L/h)', { fugaLh: 800, fugaLugar: 'llave' }, 'El detector corta pronto.'), op('Tubería de poco diámetro', { diametro: 45 }, 'Poca presión con todo encendido.'), op('Diámetro correcto', { diametro: 100 }, 'Presión normal.')] },
  cocina: { titulo: 'Cocina', lee: (m, ent) => (ent.cocina ? 'encendida' : 'apagada'), queEs: 'Cocina con seguridad de llama.', opciones: [op('Encendida (normal)', { cocina: true, termopar: 'ok' }, 'Consume 6 kW.', { normal: true }), op('Apagada', { cocina: false }, 'No consume.'), op('Termopar fallando', { termopar: 'fallo' }, 'La llama se apaga y puede salir gas sin quemar.')] },
  caldera: { titulo: 'Caldera de gas', lee: (m, ent) => (ent.caldera ? 'encendida' : 'apagada'), queEs: 'Aparato de 24 kW.', opciones: [op('Encendida (normal)', { caldera: true, tiroCaldera: 'ok' }, 'Funciona.', { normal: true }), op('Apagada', { caldera: false }, 'Sin consumo.'), op('Humos obstruidos', { tiroCaldera: 'obstruido', ventilacionPct: 20 }, 'Sube el CO en el local.')] },
  calentador: { titulo: 'Calentador de agua', lee: (m, ent) => (ent.calentador ? 'encendido' : 'apagado'), queEs: 'Aparato de 20 kW, a veces de cámara abierta.', opciones: [op('Apagado (normal)', { calentador: false }, 'No consume.', { normal: true }), op('Encendido', { calentador: true }, 'Consume 20 kW.'), op('Encendido con humos obstruidos', { calentador: true, tiroCaldera: 'obstruido', ventilacionPct: 20 }, 'Riesgo de CO.')] },
  detector: { titulo: 'Detector de gas', lee: (m, ent) => `${m.lie.toFixed(1)} % LIE · ${ent.detector}`, queEs: 'Avisa al 10 % del LIE y corta al 20 %.', opciones: [op('Correcto (normal)', { detector: 'ok' }, 'Avisa y corta.', { normal: true }), op('Averiado', { detector: 'averiado' }, 'No detecta aunque haya fuga: peligro.')] },
  ventilacion: { titulo: 'Rejillas de ventilación', lee: (m, ent) => `${ent.ventilacionPct} %`, queEs: 'Obligatorias para evacuar gas y aportar aire de combustión.', opciones: [op('Abiertas (normal)', { ventilacionPct: 100 }, 'Buena renovación.', { normal: true }), op('Medio tapadas (30 %)', { ventilacionPct: 30 }, 'Poca renovación.'), op('Selladas (0 %)', { ventilacionPct: 0 }, 'El gas y el CO se acumulan.')] },
  cuadro: { titulo: 'Cuadro y alimentación del detector', lee: (m, ent) => ent.redFallo, queEs: 'Alimenta el detector y la electroválvula.', opciones: RED_SIMPLE_OPS() },
};
ELEMENTOS.fontaneria = {
  llave: { titulo: 'Llave general', lee: (m, ent) => ent.llaveGeneral, queEs: 'Corte de la acometida.', opciones: [op('Abierta (normal)', { llaveGeneral: 'abierta' }, 'Entra agua.', { normal: true }), op('Cerrada', { llaveGeneral: 'cerrada' }, 'No entra agua: se vacía el depósito.')] },
  contador: { titulo: 'Contador de agua', lee: (m) => `${m.volCont.toFixed(0)} L contados`, queEs: 'Si gira con todo cerrado, hay una fuga.', opciones: [op('Sin fuga (normal)', { fugaLh: 0 }, 'No gira con todo cerrado.', { normal: true }), op('Fuga pequeña (5 L/h)', { fugaLh: 5, fugaLugar: 'cisterna' }, 'Gira muy despacio.'), op('Fuga de 30 L/h', { fugaLh: 30, fugaLugar: 'empotrada' }, 'La bomba arranca sola de vez en cuando.')] },
  filtro: { titulo: 'Filtro de entrada', lee: (m, ent) => `${ent.filtroSucio} % sucio`, queEs: 'Retiene arenas.', opciones: [op('Limpio (normal)', { filtroSucio: 0 }, 'Caudal normal.', { normal: true }), op('Sucio (70 %)', { filtroSucio: 70 }, 'Baja la presión de entrada.'), op('Obstruido (95 %)', { filtroSucio: 95 }, 'El depósito casi no se llena.')] },
  deposito: { titulo: 'Depósito', lee: (m) => `${m.deposito.toFixed(0)} %`, queEs: 'Reserva de agua con flotador.', opciones: [op('Con agua (normal)', { deposito0: 80, flotador: 'ok' }, 'Reserva suficiente.', { normal: true }), op('Casi vacío', { deposito0: 5 }, 'Marcha en seco: la protección para la bomba.'), op('Flotador que no cierra', { flotador: 'no_cierra' }, 'Rebosa y malgasta agua.')] },
  bomba: { titulo: 'Bomba del grupo', lee: (m) => `${m.bomba} · ${m.ciclosH.toFixed(0)} arranques/h`, queEs: 'Sube la presión de la red interior.', opciones: [op('Correcta (normal)', { bombaEstado: 'ok' }, 'Mantiene 2,5-4,5 bar.', { normal: true }), op('Lenta', { bombaEstado: 'lento' }, 'Le cuesta subir la presión.'), op('Parada', { bombaEstado: 'parado' }, 'Se acaba la presión.'), op('Gripada', { bombaEstado: 'gripada' }, 'Salta el térmico.'), acc('Rearmar el térmico', 'rearmar', 'Rearma si ya no hay causa.')] },
  presostato: { titulo: 'Presostato', lee: (m, ent) => `${ent.pArranque}-${ent.pParo} bar · ${ent.presostato}`, queEs: 'Arranca y para la bomba por presión.', opciones: [op('Correcto, 2,5-4,5 bar (normal)', { presostato: 'ok', pArranque: 2.5, pParo: 4.5 }, 'Funciona.', { normal: true }), op('Pegado', { presostato: 'pegado' }, 'No para: presión muy alta.'), op('Abierto', { presostato: 'abierto' }, 'No arranca nunca.'), op('Diferencial muy corto (3,8-4,2 bar)', { pArranque: 3.8, pParo: 4.2 }, 'Arranques muy frecuentes.')] },
  vaso: { titulo: 'Vaso de expansión', lee: (m, ent) => `${ent.vaso} · ${m.ciclosH.toFixed(0)} arranques/h`, queEs: 'Amortigua la presión y evita arranques continuos.', opciones: [op('Con aire (normal)', { vaso: 'ok' }, 'Pocos arranques.', { normal: true }), op('Sin aire', { vaso: 'perdido' }, 'La bomba arranca y para sin parar: salta el térmico.')] },
  red: { titulo: 'Red y grifos', lee: (m, ent) => `${m.presion.toFixed(2)} bar · ${ent.consumoLmin} L/min`, queEs: 'Consumo de la vivienda y fugas.', opciones: [op('Consumo normal (12 L/min)', { consumoLmin: 12 }, 'Presión estable.', { normal: true }), op('Consumo alto (45 L/min)', { consumoLmin: 45 }, 'Baja la presión.'), op('Sin consumo', { consumoLmin: 0, consumoAcs: 0 }, 'Si la bomba arranca, hay fuga.'), op('Grifo que gotea (4 L/h)', { fugaLh: 4, fugaLugar: 'grifo' }, 'Pérdida pequeña continua.'), op('Fuga empotrada (30 L/h)', { fugaLh: 30, fugaLugar: 'empotrada' }, 'Fuga oculta.')] },
  acumulador: { titulo: 'Termo / acumulador de ACS', lee: (m, ent) => `${m.tAcs.toFixed(0)} °C · consigna ${ent.tAcsCons} °C · resistencia ${m.resOn ? 'ON' : 'OFF'}`, queEs: 'Mantiene el agua caliente. Por encima de 60 °C evita legionela.',
    opciones: [op('Consigna 55 °C (normal)', { tAcsCons: 55, resistencia: 'ok', termostatoAcs: 'ok', recirculacion: 'ok' }, 'Funciona.', { normal: true }), op('Resistencia quemada', { resistencia: 'quemada' }, 'El agua se enfría.'), op('Termostato pegado', { termostatoAcs: 'pegado' }, 'Calienta sin parar: salta el termostato de seguridad.'), op('Retorno parado y 48 °C', { recirculacion: 'parado', tAcsCons: 48 }, 'Riesgo de legionela.'), op('Consumo ACS alto (6 L/min)', { consumoAcs: 6 }, 'El termo no da abasto.')] },
  cuadro: { titulo: 'Cuadro eléctrico', lee: (m, ent) => ent.redFallo, queEs: 'Alimentación de la bomba y del termo.', opciones: RED_SIMPLE_OPS() },
};
ELEMENTOS.fv = {
  sol: { titulo: 'Irradiancia solar', lee: (m, ent) => `${ent.irradiancia} W/m²`, queEs: 'Radiación sobre los módulos.', opciones: [op('Sol de verano (850 W/m²)', { irradiancia: 850 }, 'Producción casi máxima.', { normal: true }), op('Nublado (200 W/m²)', { irradiancia: 200 }, 'Una cuarta parte.'), op('Amanecer (80 W/m²)', { irradiancia: 80 }, 'El inversor casi no arranca.'), op('Noche (0)', { irradiancia: 0 }, 'No produce.')] },
  cadena1: { titulo: 'Cadena 1 de módulos', lee: (m, ent) => `${m.v1.toFixed(0)} V · ${m.i1.toFixed(1)} A`, queEs: '10 módulos en serie.', opciones: [op('Correcta (normal)', { string1: 'ok', sombra1: 0 }, 'Produce lo esperado.', { normal: true }), op('Cortada (MC4 o fusible)', { string1: 'cortado' }, 'Hay tensión en vacío pero no corriente.'), op('Sombra de una chimenea (60 %)', { sombra1: 60 }, 'Pierde potencia.'), op('Módulos sucios (70 %)', { suciedad: 70 }, 'Pierde potencia en todo el campo.'), op('Degradación PID (25 %)', { pid: 25 }, 'Pérdida permanente de potencia.')] },
  cadena2: { titulo: 'Cadena 2 de módulos', lee: (m, ent) => `${m.v2.toFixed(0)} V · ${m.i2.toFixed(1)} A`, queEs: '10 módulos en serie.', opciones: [op('Correcta (normal)', { string2: 'ok', diodo2: 'ok', sombra2: 0 }, 'Produce lo esperado.', { normal: true }), op('Cortada (MC4 o fusible)', { string2: 'cortado' }, 'Solo produce la cadena 1.'), op('Diodo de paso en cortocircuito', { diodo2: 'cortocircuito' }, 'Pierde un tercio de tensión.'), op('Sombra (50 %)', { sombra2: 50 }, 'Baja la corriente.'), op('Fallo de aislamiento', { aislamiento: 'derivacion' }, 'El inversor se bloquea por seguridad.'), op('Aislamiento correcto', { aislamiento: 'ok' }, 'Sin derivación.'), op('Demasiados módulos (17)', { modulos: 17 }, 'Tensión en vacío por encima de lo permitido.')] },
  seccionador: { titulo: 'Seccionador de continua', lee: (m, ent) => ent.seccionadorCC, queEs: 'Corte de las cadenas antes del inversor.', opciones: [op('Cerrado (normal)', { seccionadorCC: 'cerrado' }, 'Pasa corriente.', { normal: true }), op('Abierto', { seccionadorCC: 'abierto' }, 'No llega energía al inversor.')] },
  inversor: { titulo: 'Inversor', lee: (m, ent) => `${m.pac.toFixed(2)} kW · ${m.tInv.toFixed(0)} °C`, queEs: 'Convierte la continua en alterna y sigue el punto de máxima potencia.', opciones: [op('Correcto, 8 kW (normal)', { inversor: 'ok', pInv: 8, tAmb: 25 }, 'Funciona.', { normal: true }), op('Averiado', { inversor: 'averia' }, 'Sin producción.'), op('Muy caliente (45 °C, sol fuerte)', { tAmb: 45, irradiancia: 1000 }, 'Limita la potencia.'), op('Pequeño (5 kW)', { pInv: 5 }, 'Recorta en horas pico.'), acc('Rearmar', 'rearmar', 'Rearma los fallos enclavados si ya no hay causa.')] },
  cuadro: { titulo: 'Cuadro de alterna', lee: (m, ent) => ent.diferencial, queEs: 'Protecciones del lado de alterna.', opciones: [op('Correcto (normal)', { diferencial: 'ok', seta: false }, 'Todo bien.', { normal: true }), op('Diferencial disparado', { diferencial: 'salta' }, 'El inversor se desconecta.'), op('Paro de emergencia', { seta: true }, 'Se para el inversor.'), acc('Rearmar', 'rearmar', 'Rearma protecciones.')] },
  red: { titulo: 'Red eléctrica', lee: (m, ent) => `${ent.tensionRed} % · ${ent.red}`, queEs: 'El inversor solo inyecta si la red está presente y dentro de rango.', opciones: [op('Correcta, 100 % (normal)', { red: 'ok', tensionRed: 100 }, 'Inyecta.', { normal: true }), op('Sin red', { red: 'sin_red' }, 'Anti-isla: se desconecta.'), op('Tensión alta (115 %)', { tensionRed: 115 }, 'Se desconecta por tensión alta.'), op('Tensión algo alta (107 %)', { tensionRed: 107 }, 'Sigue produciendo, cerca del límite.')] },
  casa: { titulo: 'Consumo de la casa', lee: (m, ent) => `${ent.consumoCasa} kW`, queEs: 'Se abastece primero la casa y se exporta el sobrante.', opciones: [op('1,2 kW (normal)', { consumoCasa: 1.2 }, 'Exporta casi todo.', { normal: true }), op('Alto (5 kW)', { consumoCasa: 5 }, 'Consume casi todo lo producido.'), op('Sin consumo', { consumoCasa: 0 }, 'Todo a la red.')] },
};
ELEMENTOS.solar_termica = {
  sol: { titulo: 'Irradiancia solar', lee: (m, ent) => `${ent.irradiancia} W/m²`, queEs: 'Radiación sobre los captadores.', opciones: [op('Sol (800 W/m²)', { irradiancia: 800 }, 'Buen aporte.', { normal: true }), op('Nublado (150 W/m²)', { irradiancia: 150 }, 'Casi no aporta.'), op('Noche', { irradiancia: 0 }, 'Sin aporte.')] },
  captador: { titulo: 'Captadores', lee: (m) => `${m.tCapt.toFixed(0)} °C · rendimiento ${(m.eta * 100).toFixed(0)} %`, queEs: 'Calientan el fluido con el sol.', opciones: [op('Limpios (normal)', { suciedad: 0, areaM2: 4 }, 'Buen rendimiento.', { normal: true }), op('Vidrio sucio (80 %)', { suciedad: 80 }, 'Baja el rendimiento.'), op('Superficie grande (12 m²)', { areaM2: 12, acumuladoL: 200, consumoLmin: 0 }, 'Estancamiento fácil con poco consumo.')] },
  purgador: { titulo: 'Purgador de aire', lee: (m, ent) => `aire ${ent.aire} %`, queEs: 'Saca el aire del circuito.', opciones: [op('Sin aire (normal)', { aire: 0 }, 'Circula bien.', { normal: true }), op('Aire en el circuito (70 %)', { aire: 70 }, 'La bomba cavita y baja el caudal.')] },
  sonda_capt: { titulo: 'Sonda del captador', lee: (m, ent) => `${m.lect.toFixed(0)} °C leídos`, queEs: 'PT1000 que usa la centralita.', opciones: [op('Correcta (normal)', { sondaCaptOffset: 0 }, 'Lee lo real.', { normal: true }), op('Marca 10 K de menos', { sondaCaptOffset: -10 }, 'La bomba arranca tarde.'), op('Marca 10 K de más', { sondaCaptOffset: 10 }, 'La bomba arranca antes de tiempo.')] },
  bomba: { titulo: 'Bomba solar', lee: (m) => m.bomba, queEs: 'Mueve el fluido entre captadores y acumulador.', opciones: BOMBA_OPS('bomba', 'La bomba', { lento: 'Menos caudal: menos aporte.', parado: 'Sin circulación: estancamiento con sol fuerte.' }) },
  antirretorno: { titulo: 'Válvula antirretorno', lee: (m, ent) => ent.antirretorno, queEs: 'Impide que el fluido caliente suba de noche por la tubería de ida.', opciones: [op('Correcta (normal)', { antirretorno: 'ok' }, 'Sin circulación inversa.', { normal: true }), op('No cierra', { antirretorno: 'bloqueada' }, 'Por la noche el acumulador se enfría por los captadores.')] },
  vaso: { titulo: 'Vaso y presión del circuito', lee: (m, ent) => `${m.presion.toFixed(2)} bar · glicol ${ent.glicol} %`, queEs: 'Absorbe la dilatación y el vapor.', opciones: [op('Correcto (normal)', { vaso: 'ok', presion: 2.2, fuga: 0, glicol: 100 }, 'Estable.', { normal: true }), op('Sin precarga', { vaso: 'perdido' }, 'Presión muy alta con el calor.'), op('Fuga de glicol (2 L/h)', { fuga: 2 }, 'Baja la presión.'), op('Glicol degradado', { glicol: 40 }, 'Menos protección y rendimiento.')] },
  acumulador: { titulo: 'Acumulador', lee: (m, ent) => `${m.tAcum.toFixed(0)} °C · ${ent.acumuladoL} L`, queEs: 'Guarda el agua caliente.', opciones: [op('300 L (normal)', { acumuladoL: 300 }, 'Buen volumen.', { normal: true }), op('Pequeño (100 L)', { acumuladoL: 100 }, 'Se calienta muy rápido y puede estancarse.'), op('Tuberías sin aislar', { aislamientoTub: 30 }, 'Pierde calor.'), op('Aislamiento correcto', { aislamientoTub: 100 }, 'Pierde poco.')] },
  sonda_acum: { titulo: 'Sonda del acumulador', lee: (m, ent) => `${m.lectA.toFixed(0)} °C leídos`, queEs: 'Comparada con la del captador decide la marcha.', opciones: [op('Correcta (normal)', { sondaAcumOffset: 0 }, 'Lee lo real.', { normal: true }), op('Marca 10 K de más', { sondaAcumOffset: 10 }, 'La bomba casi no arranca.'), op('Marca 10 K de menos', { sondaAcumOffset: -10 }, 'La bomba sigue circulando aunque no aporte.')] },
  apoyo: { titulo: 'Apoyo eléctrico', lee: (m, ent) => ent.apoyo, queEs: 'Garantiza la temperatura mínima.', opciones: [op('Correcto, 45 °C (normal)', { apoyo: 'ok', tConsApoyo: 45 }, 'Mantiene el mínimo.', { normal: true }), op('Averiado', { apoyo: 'averia' }, 'Sin apoyo cuando falta sol.'), op('Consigna alta (60 °C)', { tConsApoyo: 60 }, 'Gasta electricidad y reduce el aporte solar.')] },
  consumo: { titulo: 'Consumo de agua caliente', lee: (m, ent) => `${ent.consumoLmin} L/min`, queEs: 'Gasto de ACS de la vivienda.', opciones: [op('Sin consumo (normal)', { consumoLmin: 0 }, 'El acumulador sube de temperatura.', { normal: true }), op('Ducha (8 L/min)', { consumoLmin: 8 }, 'Baja la temperatura del acumulador.'), op('Consumo alto (15 L/min)', { consumoLmin: 15 }, 'Se agota el agua caliente.')] },
  centralita: { titulo: 'Centralita solar', lee: (m, ent) => `${ent.centralita} · ΔT ${m.dTs.toFixed(0)} K`, queEs: 'Arranca a ΔT 7 K y para a 3 K.', opciones: [op('Automático (normal)', { centralita: 'ok' }, 'Regula.', { normal: true }), op('Apagada', { centralita: 'off' }, 'La bomba no arranca: estancamiento.'), ...RED_SIMPLE_OPS()] },
};
