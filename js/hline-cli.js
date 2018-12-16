/**
 * H-Line Workbench - Interactive In-Browser Shell CLI (hline:~$)
 */

(function (window) {
  'use strict';

  class HLineCLI {
    constructor(terminalContainerId, app) {
      this.container = document.getElementById(terminalContainerId);
      this.app = app;
      this.history = [];
      this.historyIndex = -1;

      this._buildUI();
    }

    _buildUI() {
      if (!this.container) return;

      this.container.innerHTML = `
        <div class="cli-wrapper">
          <div class="cli-header">
            <span class="cli-title"><i class="fas fa-terminal"></i> Terminal Interactivo H-Line v2.0.0</span>
            <span class="cli-status">Modo: Cliente Cero-Backend</span>
          </div>
          <div class="cli-output" id="cliOutput"></div>
          <div class="cli-input-line">
            <span class="cli-prompt">hline:~$</span>
            <input type="text" id="cliInput" class="cli-input" autofocus autocomplete="off" spellcheck="false" placeholder="Escribí 'help' para ver la lista de comandos...">
          </div>
        </div>
      `;

      this.outputEl = document.getElementById('cliOutput');
      this.inputEl = document.getElementById('cliInput');

      this.printBanner();

      this.inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const cmd = this.inputEl.value.trim();
          this.inputEl.value = '';
          if (cmd) {
            this.history.push(cmd);
            this.historyIndex = this.history.length;
            this.execute(cmd);
          }
        } else if (e.key === 'ArrowUp') {
          if (this.historyIndex > 0) {
            this.historyIndex--;
            this.inputEl.value = this.history[this.historyIndex];
          }
          e.preventDefault();
        } else if (e.key === 'ArrowDown') {
          if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            this.inputEl.value = this.history[this.historyIndex];
          } else {
            this.historyIndex = this.history.length;
            this.inputEl.value = '';
          }
          e.preventDefault();
        }
      });
    }

    printBanner() {
      this.print(`
╔═══════════════════════════════════════════════════════════════════════╗
║                   H-LINE WORKBENCH v2.0.0 CLI                         ║
║      Banco de Trabajo Científico para Espectros de 21 cm (H I)        ║
║   Frecuencia de Reposo: ν₀ = 1420.405751768 MHz (λ₀ = 21.106 cm)      ║
╚═══════════════════════════════════════════════════════════════════════╝
Escribí <span class="cli-cmd">help</span> para consultar los comandos disponibles.
      `, 'cli-info');
    }

    print(text, className = '') {
      const line = document.createElement('div');
      line.className = `cli-line ${className}`;
      line.innerHTML = text;
      this.outputEl.appendChild(line);
      this.outputEl.scrollTop = this.outputEl.scrollHeight;
    }

    execute(cmdStr) {
      this.print(`<span class="cli-prompt">hline:~$</span> ${cmdStr}`, 'cli-echo');
      const parts = cmdStr.split(/\s+/);
      const command = parts[0].toLowerCase();
      const args = parts.slice(1);

      switch (command) {
        case 'help':
          this.cmdHelp();
          break;

        case 'catalog':
          this.cmdCatalog();
          break;

        case 'load':
          this.cmdLoad(args[0]);
          break;

        case 'unit':
          this.cmdUnit(args[0]);
          break;

        case 'doppler':
          this.cmdDoppler(args[0]);
          break;

        case 'baseline':
          this.cmdBaseline(args);
          break;

        case 'smooth':
          this.cmdSmooth(args);
          break;

        case 'measure':
          this.cmdMeasure(args);
          break;

        case 'columndensity':
          this.cmdColumnDensity(args);
          break;

        case 'rotation':
          this.cmdRotation(args);
          break;

        case 'gaussian':
          this.cmdGaussian(args);
          break;

        case 'play':
          this.cmdPlay(args);
          break;

        case 'stop':
          this.app.engine.stopAudio();
          this.print('Reproducción de audio detenida.', 'cli-success');
          break;

        case 'export':
          this.cmdExport(args[0]);
          break;

        case 'clear':
          this.outputEl.innerHTML = '';
          break;

        default:
          this.print(`Comando no reconocido: '${command}'. Escribí 'help' para ayuda.`, 'cli-error');
      }
    }

    cmdHelp() {
      this.print(`
<span class="cli-head">Comandos del Banco de Trabajo H-Line:</span>
  <span class="cli-cmd">catalog</span>                      - Lista los espectros de calibración disponibles.
  <span class="cli-cmd">load &lt;id&gt;</span>                   - Carga una observación del catálogo (ej. 'load mw-tangent-scutum').
  <span class="cli-cmd">unit &lt;kms|mhz&gt;</span>             - Cambia el eje entre velocidad radial [km/s] y frecuencia [MHz].
  <span class="cli-cmd">doppler &lt;radio|optical|rel&gt;</span> - Selecciona la convención Doppler.
  <span class="cli-cmd">baseline fit &lt;orden&gt;</span>        - Ajusta un polinomio de línea base (orden 0, 1, 2, 3).
  <span class="cli-cmd">baseline sub</span>                - Alterna entre el espectro crudo y el corregido por línea base.
  <span class="cli-cmd">smooth &lt;boxcar|gauss&gt; [w]</span>   - Aplica filtro de suavizado con ventana w canales.
  <span class="cli-cmd">measure &lt;v_min&gt; &lt;v_max&gt;</span>     - Mide pico, centroide, FWHM, dispersión y área en la región.
  <span class="cli-cmd">columndensity [t_spin]</span>      - Calcula N_HI [cm⁻²] (ópticamente delgada o con T_spin).
  <span class="cli-cmd">rotation &lt;l&gt; &lt;v_max&gt;</span>        - Calcula R_tan y velocidad orbital Θ(R) por punto tangente.
  <span class="cli-cmd">gaussian fit [n]</span>            - Deconvolución y ajuste de n componentes gaussianas.
  <span class="cli-cmd">play [duracion_seg]</span>         - Sonificación Web Audio del perfil Doppler en tiempo real.
  <span class="cli-cmd">stop</span>                        - Detiene la sonificación de audio.
  <span class="cli-cmd">export &lt;csv|json&gt;</span>           - Descarga el espectro activo a archivo.
  <span class="cli-cmd">clear</span>                       - Limpia el historial de la consola.
      `);
    }

    cmdCatalog() {
      if (!window.HLineCatalog) {
        this.print("Catálogo no inicializado", "cli-error");
        return;
      }
      this.print("<span class="cli-head">Espectros Observacionales Disponibles en el Catálogo:</span>");
      window.HLineCatalog.forEach(item => {
        this.print(`  • <span class="cli-cmd">${item.id}</span>: ${item.name} (l=${item.coords.l}°, b=${item.coords.b}°)`);
      });
      this.print("Uso: <span class="cli-cmd">load &lt;id&gt;</span> para cargar.", "cli-info");
    }

    cmdLoad(id) {
      if (!id) {
        this.print("Error: especificá el identificador del espectro (ej. 'load mw-perseus-outer')", "cli-error");
        return;
      }
      const success = this.app.loadCatalogSpectrum(id);
      if (success) {
        this.print(`Espectro '${id}' cargado con éxito.`, 'cli-success');
      } else {
        this.print(`Espectro '${id}' no encontrado. Ejecutá 'catalog' para ver IDs.`, 'cli-error');
      }
    }

    cmdUnit(unit) {
      if (unit === 'kms' || unit === 'km/s') {
        this.app.setSpectralUnit('km/s');
        this.print("Eje espectral configurado a Velocidad Radial [km/s]", "cli-success");
      } else if (unit === 'mhz') {
        this.app.setSpectralUnit('MHz');
        this.print("Eje espectral configurado a Frecuencia de Radio [MHz]", "cli-success");
      } else {
        this.print("Unidad inválida. Opciones: 'kms' o 'mhz'", "cli-error");
      }
    }

    cmdDoppler(conv) {
      if (['radio', 'optical', 'relativistic', 'rel'].includes(conv)) {
        const fullConv = conv === 'rel' ? 'relativistic' : conv;
        this.app.setDopplerConvention(fullConv);
        this.print(`Convención Doppler establecida a '${fullConv}'`, 'cli-success');
      } else {
        this.print("Convención inválida. Opciones: 'radio', 'optical', 'relativistic'", "cli-error");
      }
    }

    cmdBaseline(args) {
      const sub = args[0];
      if (sub === 'fit') {
        const order = parseInt(args[1] || '1', 10);
        this.app.fitBaseline(order);
        this.print(`Línea base polinomial de orden ${order} ajustada correctamente.`, 'cli-success');
      } else if (sub === 'sub' || sub === 'toggle') {
        this.app.toggleBaselineSubtracted();
        this.print("Alternado modo de visualización de línea base sustraída.", 'cli-success');
      } else {
        this.print("Uso: 'baseline fit <orden>' o 'baseline sub'", "cli-error");
      }
    }

    cmdSmooth(args) {
      const method = args[0] || 'boxcar';
      const windowSize = parseInt(args[1] || '5', 10);
      this.app.applySmoothing(method, windowSize);
      this.print(`Filtro de suavizado ${method} (ancho = ${windowSize} canales) aplicado.`, 'cli-success');
    }

    cmdMeasure(args) {
      if (args.length < 2) {
        this.print("Uso: measure <v_min> <v_max> (ej. 'measure -100 40')", "cli-error");
        return;
      }
      const vMin = parseFloat(args[0]);
      const vMax = parseFloat(args[1]);
      const res = this.app.measureRegion(vMin, vMax);
      if (res && res.valid) {
        this.print(`
<span class="cli-head">Mediciones Integradas en [${vMin.toFixed(1)}, ${vMax.toFixed(1)}] km/s:</span>
  • Pico de Emisión:      ${res.peakIntensity.toFixed(2)} K en v = ${res.peakVelocity.toFixed(2)} km/s
  • Centroide &lt;v&gt;:           ${res.centroidVelocity.toFixed(2)} km/s
  • Ancho FWHM (W50):     ${res.fwhm.toFixed(2)} km/s
  • Dispersión σ_v:       ${res.sigmaV.toFixed(2)} km/s
  • Límite Temp. Cinética: T_k ≤ ${res.tKineticMax.toFixed(1)} K
  • Área Integrada:       ${res.area.toFixed(2)} K·km/s
  • Densidad de Columna:  N_HI = ${res.nHiThin.toExponential(4)} cm⁻² (límite ópticamente delgado)
        `);
      } else {
        this.print("Error al medir la región especificada.", "cli-error");
      }
    }

    cmdColumnDensity(args) {
      const tSpin = args[0] ? parseFloat(args[0]) : null;
      const res = this.app.calculateColumnDensity(tSpin);
      if (res && res.valid) {
        this.print(`Densidad de Columna N_HI: ${res.nHiThin.toExponential(4)} cm⁻² (ópticamente delgada)`);
        if (res.nHiThick) {
          this.print(`Densidad de Columna corregida por profundidad óptica (T_spin = ${tSpin} K): ${res.nHiThick.toExponential(4)} cm⁻²`);
        }
      } else {
        this.print("Error calculando densidad de columna.", "cli-error");
      }
    }

    cmdRotation(args) {
      const l = args[0] !== undefined ? parseFloat(args[0]) : this.app.activeSpectrum.coords.l;
      const vMax = args[1] !== undefined ? parseFloat(args[1]) : null;
      const res = this.app.computeGalacticRotation(l, vMax);
      if (res) {
        this.print(`
<span class="cli-head">Cinemática Galáctica por Punto Tangente (l = ${res.lDeg}°):</span>
  • Radio Galactocéntrico Mínimo: R_tan = ${res.rTanKpc.toFixed(3)} kpc
  • Velocidad Orbital Observada:  Θ(R_tan) = ${res.thetaOrbitalKms.toFixed(1)} km/s
  • Predicción Kepleriana:        Θ_kep(R_tan) = ${res.thetaKeplerKms.toFixed(1)} km/s
  • Discrepancia Materia Oscura:  ΔΘ = ${(res.thetaOrbitalKms - res.thetaKeplerKms).toFixed(1)} km/s
        `);
      }
    }

    cmdGaussian(args) {
      const n = parseInt(args[0] || '3', 10);
      const res = this.app.fitGaussians(n);
      if (res && res.components) {
        this.print(`<span class="cli-head">Deconvolución Gaussiana (${res.components.length} componentes, χ²_red = ${res.reducedChi2.toFixed(3)}):</span>`);
        res.components.forEach((c, idx) => {
          this.print(`  Comp ${idx + 1}: A = ${c.amplitude.toFixed(2)} K | v₀ = ${c.centroid.toFixed(2)} km/s | FWHM = ${c.fwhm.toFixed(2)} km/s | σ = ${c.sigma.toFixed(2)} km/s`);
        });
      }
    }

    cmdPlay(args) {
      const dur = parseFloat(args[0] || '8.0');
      this.print(`Iniciando sonificación Doppler en Web Audio (${dur}s)...`, 'cli-info');
      this.app.playAudio(dur);
    }

    cmdExport(fmt) {
      if (fmt === 'json') {
        this.app.exportJSON();
        this.print("Espectro exportado a JSON.", "cli-success");
      } else {
        this.app.exportCSV();
        this.print("Espectro exportado a CSV.", "cli-success");
      }
    }
  }

  window.HLineCLI = HLineCLI;
})(window);
