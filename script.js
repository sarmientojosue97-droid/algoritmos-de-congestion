
// modelo
class modelo_bbr{

    constructor(){
        this.ancho = 0;
        this.rtt= 0;
        this.bdp = 0;
        this.t = 0;
    }

    configurar(ancho,rtt){
        this.ancho = ancho;
        this.rtt = rtt;
        this.bdp = ancho * (rtt / 1000);
        this.t = 0;
    }

    es_valido(){
        return this.ancho > 0 && this.rtt > 0;
    }

    determinar_fase(){
        if(this.t <= 3) return 'STARTUP';
        if(this.t <= 5) return 'DRAIN';
        if(this.t % 10 === 0) return 'PROBE_RTT';
        return 'PROBE_BW';
    }

    calcular_ventana(fase){
        if(fase === 'STARTUP') return Math.pow(2, this.t); 
        if(fase === 'DRAIN') return this.ancho * 0.4;
        if(fase === 'PROBE_RTT') return 4;
        return this.bdp * 1.5;
    }

    calcular_tasa(fase){
        if (fase === 'STARTUP')return Math.min(this.ancho, this.ancho * this.t * 0.35);
        if (fase === 'DRAIN')return this.ancho * 0.4;
        if (fase === 'PROBE_RTT')return this.ancho * 0.1;
        return this.ancho;
    }

    obtener_descripcion(fase){
        const descripcion = {
            'STARTUP': 'explorando la red. BBR duplica envíos cada RTT para encontrar el limite.',
            'DRAIN': 'vaciando la cola del router. BBR frena el envío a proposito.',
            'PROBE_BW': 'crucero estable. BBR opera cerca del BDP optimo.',
            'PROBE_RTT': 'midiendo el RTT real. Se envía lo minimo para no inflar el buffer.'
        }
        return descripcion[fase]
    }

    siguiente_tick(){
        this.t ++;
        const fase = this.determinar_fase();
        const ventana = this.calcular_ventana(fase);
        const tasa = this.calcular_tasa(fase);
        const descripcionis = this.obtener_descripcion(fase);

        return{
            t: this.t,
            fase: fase,
            ventana: ventana.toFixed(2),
            tasa: tasa.toFixed(2),
            bdp: this.bdp.toFixed(3),
            descripcion: descripcionis
        }

    }

}





// vista ---------------------------------------------------------
class vista_bbr{

    constructor(){
        this.contenedor_salida = document.getElementById('salida');
    }

    limpiar(){
        this.contenedor_salida.innerHTML = '';
    }

    obtener_clase(fase) {
        const clases = {
            'STARTUP': 'startup',
            'DRAIN': 'drain',
            'PROBE_BW': 'probebw',
            'PROBE_RTT': 'probertt'
        };
        return clases[fase];
  }


    mostrar_cuadro(datos){
        const cls = this.obtener_clase(datos.fase);

        const cuadro = document.createElement('div');
        cuadro.className = `cuadro ${cls}`;
        cuadro.innerHTML = `
            <div class="nombre">${datos.fase} ----------------------------------------------------------------- Segundo ${datos.t}</div>
            <div class="detalle">
                ${datos.descripcion}<br>
                Ventana (cwnd): <strong>${datos.ventana}</strong> &nbsp; ** &nbsp;
                Tasa de envío: <strong>${datos.tasa} Mbps</strong> &nbsp; ** &nbsp;
                BDP: <strong>${datos.bdp} Mb</strong>
            </div>`;

    this.contenedor_salida.insertBefore(cuadro, this.contenedor_salida.firstChild);
    }


}



// controlador -----------------------------------------------
class controlador_bbr{
    
    constructor(){
        this.modelo = new modelo_bbr();
        this.vista = new vista_bbr();
        this.intervalo = null;
    }

    iniciar(){
        const ancho = Number(document.getElementById('ancho').value);
        const rtt = Number(document.getElementById('rtt').value);

        this.modelo.configurar(ancho, rtt);

        if(!this.modelo.es_valido()){
            alert('ingresa valores mayores a 0');
            return;
        }

        this.vista.limpiar();

        if(this.intervalo) clearInterval(this.intervalo);
        this.intervalo = setInterval(()=> this.tick(), 1200);
    }

    detener(){
        clearInterval(this.intervalo);
        this.intervalo = null;
    }

    tick(){
        const datos = this.modelo.siguiente_tick();
        this.vista.mostrar_cuadro(datos);
    }

}

// ------------------------------------------
const app = new controlador_bbr();