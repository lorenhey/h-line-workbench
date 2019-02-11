/**
 * H-Line Workbench - Main Application Controller
 * Dedicated to the Public Domain under CC0 1.0 Universal.
 */

(function (window) {
  'use strict';

  const I18N = {
    es: {
      pageTitle: 'h-line-workbench — Espectroscopía de la línea H I de 21 cm',
      dropOverlay: 'Soltá un archivo <code>.csv</code>, <code>.tsv</code>, <code>.txt</code> o <code>.json</code> para abrir el espectro.',
      headerSubtitle: 'Línea H I de 21 cm · <span class="mono">ν₀ = 1420.405751768 MHz</span> · <span class="mono">λ₀ = 21.106114 cm</span>',
      navAria: 'Secciones',
      navSpectrum: 'Espectro',
      navRotation: 'Rotación',
      navReference: 'Referencia',
      themeAria: 'Tema de color',
      themeLabel: 'Tema:',
      themeSystem: 'Sistema',
      themeDark: 'Oscuro',
      themeLight: 'Claro',
      secSpectrumAria: 'Análisis espectral',
      tbProfile: 'Perfil',
      tbOpenFile: 'Abrir archivo…',
      tbAxis: 'Eje',
      tbAxisAria: 'Unidad del eje espectral',
      dopplerRadio: 'Radio',
      dopplerOptical: 'Óptica',
      dopplerRelativistic: 'Relativista',
      tbExport: 'Exportar',
      canvasSpectrumAria: 'Gráfico del espectro H I de 21 cm',
      plotHint: 'Arrastrá en el gráfico para fijar ROI · Soltá un archivo en la ventana para cargarlo',
      roiLegend: 'Mediciones en región de interés (ROI)',
      roiTo: 'a',
      roiMeasure: 'Medir',
      tblPeak: 'Pico de emisión',
      tblPeakPos: 'Posición del pico',
      tblCentroid: 'Centroide ⟨<var>v</var>⟩',
      tblFwhm: 'Ancho <var>W</var><sub>50</sub> (FWHM)',
      tblSigmaV: 'Dispersión <var>σ</var><sub>v</sub>',
      tblTKinetic: 'Cota temp. cinética <var>T</var><sub>k</sub>',
      tblRms: 'Ruido RMS (fuera ROI)',
      tblSnr: 'Relación señal / ruido',
      tblArea: 'Área integrada',
      tblChannels: 'Canales en ROI',
      tblNHiThin: '<var>N</var><sub>HI</sub> (ópt. delgada)',
      tblNHiThick: '<var>N</var><sub>HI</sub> (corregida por <var>τ</var>)',
      inspectorAria: 'Metadatos y operaciones',
      metaLegend: 'Observación activa',
      metaProfile: 'Perfil',
      metaOrigin: 'Origen',
      metaCoords: 'Coordenadas',
      metaFrame: 'Marco / LSR',
      metaScale: 'Escala vertical',
      metaResolution: 'Resolución',
      blLegend: 'Línea base (no destructiva)',
      blPoly: 'Polinomio',
      blOrder0: 'Orden 0 (constante)',
      blOrder1: 'Orden 1 (lineal)',
      blOrder2: 'Orden 2 (cuadrático)',
      blOrder3: 'Orden 3 (cúbico)',
      blRobust: 'Ajuste robusto (sigma-clipping 3σ)',
      blShow: 'Mostrar ventanas libres y curva base',
      blReset: 'Restablecer',
      smLegend: 'Suavizado espectral (no destructivo)',
      smFilter: 'Filtro',
      smNone: 'Sin suavizado (nativo)',
      smBoxcar: 'Boxcar (media móvil)',
      smGaussian: 'Gaussiano',
      smHanning: 'Hanning (3 canales)',
      smWidth: 'Ancho [canales]',
      gLegend: 'Deconvolución gaussiana',
      gComponents: 'Componentes',
      gFit: 'Ajustar',
      gClear: 'Limpiar',
      secRotAria: 'Cinemática galáctica',
      rotHeading: 'Cinemática galáctica — Método del punto tangente',
      rotLead: 'En el primer cuadrante galáctico (0° &lt; <var>l</var> &lt; 90°, <var>b</var> ≈ 0°), la velocidad radial terminal <var>v</var><sub>LSR,max</sub> corresponde al punto donde la visual es tangente a una órbita circular de radio <var>R</var><sub>tan</sub> = <var>R</var><sub>0</sub> sin(<var>l</var>).',
      rotParamsLegend: 'Parámetros de entrada',
      rotLLabel: 'Longitud <var>l</var> [°]',
      rotCalc: 'Calcular',
      rotSync: 'Usar perfil activo',
      rotResultsLegend: 'Resultados (<var>R</var><sub>0</sub> = 8.122 kpc, <var>Θ</var><sub>0</sub> = 220 km/s)',
      rotRtanLbl: 'Radio tangente <var>R</var><sub>tan</sub>',
      rotThetaLbl: 'Velocidad circular <var>Θ</var>(<var>R</var><sub>tan</sub>)',
      rotKepLbl: 'Referencia kepleriana',
      rotDiffLbl: 'Diferencia Δ<var>Θ</var>',
      canvasRotAria: 'Curva de rotación galáctica',
      rotCaption: 'Comparación entre la curva plana de referencia (<var>Θ</var><sub>0</sub> = 220 km/s), el decaimiento kepleriano escalado al círculo solar (<var>Θ</var> ∝ <var>R</var><sup>−1/2</sup>), puntos de referencia del disco interno (cuadrados grises) y el punto tangente calculado.',
      secRefAria: 'Referencia técnica',
      refHeading: 'Constantes, relaciones físicas y herramienta de escritorio',
      refConstHeading: 'Constantes adoptadas',
      refColQty: 'Magnitud',
      refColSym: 'Símbolo',
      refColVal: 'Valor',
      refColNote: 'Nota',
      refC1Qty: 'Frecuencia de reposo H I (F = 1 → 0)',
      refC1Note: 'Transición hiperfina 1s del hidrógeno neutro',
      refC2Qty: 'Longitud de onda en reposo',
      refC2Note: 'c / ν₀ con c = 299792.458 km/s',
      refC3Qty: 'Factor de densidad de columna',
      refC3Note: 'Aproximación ópticamente delgada',
      refC4Qty: 'Ápice solar estándar (IAU)',
      refC4Note: 'Proyección analítica LSR (sin efemérides terrestres)',
      refC5Qty: 'Círculo solar galáctico',
      refC5Note: 'Referencia para el método del punto tangente',
      refEqHeading: 'Relaciones empleadas',
      refEq1: '<strong>Convenciones Doppler:</strong> radio <span class="mono">v = c (ν₀ − ν) / ν₀</span>; óptica <span class="mono">v = c (ν₀ − ν) / ν</span>; relativista <span class="mono">v = c (ν₀² − ν²) / (ν₀² + ν²)</span>.',
      refEq2: '<strong>Proyección al Estándar Local de Reposo (LSR):</strong> <span class="mono">v<sub>LSR</sub> = v<sub>topo</sub> + v<sub>⊙</sub> [cos(b) cos(b<sub>⊙</sub>) cos(l − l<sub>⊙</sub>) + sin(b) sin(b<sub>⊙</sub>)]</span>. Si un archivo importado no declara coordenadas <span class="mono">(l, b)</span>, la corrección LSR no se inventa y se indica como no disponible.',
      refEq3: '<strong>Densidad de columna <var>N</var><sub>HI</sub>:</strong> en el límite ópticamente delgado, <span class="mono">N<sub>HI</sub> = 1.8224 × 10¹⁸ cm⁻² · ∫ T<sub>B</sub>(v) dv</span>; con corrección por profundidad óptica y temperatura de espín <var>T</var><sub>spin</sub>, <span class="mono">N<sub>HI</sub> = −1.8224 × 10¹⁸ · T<sub>spin</sub> · ∫ ln(1 − T<sub>B</sub>(v) / (T<sub>spin</sub> − T<sub>bg</sub>)) dv</span> con <span class="mono">T<sub>bg</sub> = 2.73 K</span>. Sólo se calcula cuando la escala vertical está calibrada en temperatura de brillo [K].',
      refEq4: '<strong>Cota superior de temperatura cinética:</strong> <span class="mono">T<sub>k</sub> ≤ m<sub>H</sub> σ<sub>v</sub>² / k<sub>B</sub> ≈ 121.2 · (σ<sub>v</sub> / [km/s])² K</span>.',
      refEq5: '<strong>Punto tangente (0° &lt; <var>l</var> &lt; 90°):</strong> <span class="mono">R<sub>tan</sub> = R₀ sin(l)</span> y <span class="mono">Θ(R<sub>tan</sub>) = v<sub>LSR,max</sub> + Θ₀ sin(l)</span>.',
      refCliHeading: 'Importación de archivos locales y CLI en Python',
      refCliP1: 'Podés arrastrar o abrir archivos <code>.csv</code>, <code>.tsv</code> o <code>.txt</code> de dos columnas (<code>frecuencia, intensidad</code> o <code>velocidad, intensidad</code>; las líneas con <code>#</code> y encabezados de texto se omiten automáticamente) o archivos <code>.json</code> exportados por esta herramienta. El importador detecta automáticamente si el eje X corresponde a frecuencia en Hz, kHz, MHz, GHz o velocidad radial en km/s. Los archivos tabulares sin calibración explícita en Kelvin se tratan como potencia relativa para no fabricar densidades de columna inválidas.',
      refCliP2: 'Para trabajar con archivos <strong>FITS 1D con WCS espectral</strong> y correcciones topocéntricas → LSRK completas (con época UTC, ubicación del observatorio y coordenadas del cielo vía <code>astropy.coordinates.SpectralCoord</code>), instalá el paquete Python local:',
      footerLicense: '<strong>Dominio público — CC0 1.0 Universal:</strong> el código propio, los perfiles sintéticos y la documentación de <code>h-line-workbench</code> se dedican al dominio público bajo <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0 Universal</a> (<a href="LICENSE">LICENSE</a>). Las dependencias externas del paquete Python (<code>numpy</code>, <code>scipy</code>, <code>pandas</code>, <code>astropy</code>, <code>PySide6</code>, <code>pyqtgraph</code>) conservan sus licencias originales.'
    },
    en: {
      pageTitle: 'h-line-workbench — 21 cm H I Line Spectroscopy',
      dropOverlay: 'Drop a <code>.csv</code>, <code>.tsv</code>, <code>.txt</code>, or <code>.json</code> file to open the spectrum.',
      headerSubtitle: '21 cm H I line · <span class="mono">ν₀ = 1420.405751768 MHz</span> · <span class="mono">λ₀ = 21.106114 cm</span>',
      navAria: 'Sections',
      navSpectrum: 'Spectrum',
      navRotation: 'Rotation',
      navReference: 'Reference',
      themeAria: 'Color theme',
      themeLabel: 'Theme:',
      themeSystem: 'System',
      themeDark: 'Dark',
      themeLight: 'Light',
      secSpectrumAria: 'Spectral analysis',
      tbProfile: 'Profile',
      tbOpenFile: 'Open file…',
      tbAxis: 'Axis',
      tbAxisAria: 'Spectral axis unit',
      dopplerRadio: 'Radio',
      dopplerOptical: 'Optical',
      dopplerRelativistic: 'Relativistic',
      tbExport: 'Export',
      canvasSpectrumAria: '21 cm H I spectrum plot',
      plotHint: 'Drag on the plot to set ROI · Drop a file anywhere in the window to load it',
      roiLegend: 'Region of interest (ROI) measurements',
      roiTo: 'to',
      roiMeasure: 'Measure',
      tblPeak: 'Emission peak',
      tblPeakPos: 'Peak position',
      tblCentroid: 'Centroid ⟨<var>v</var>⟩',
      tblFwhm: 'Width <var>W</var><sub>50</sub> (FWHM)',
      tblSigmaV: 'Dispersion <var>σ</var><sub>v</sub>',
      tblTKinetic: 'Kinetic temp. upper limit <var>T</var><sub>k</sub>',
      tblRms: 'RMS noise (outside ROI)',
      tblSnr: 'Signal-to-noise ratio',
      tblArea: 'Integrated area',
      tblChannels: 'Channels in ROI',
      tblNHiThin: '<var>N</var><sub>HI</sub> (opt. thin)',
      tblNHiThick: '<var>N</var><sub>HI</sub> (<var>τ</var>-corrected)',
      inspectorAria: 'Metadata and operations',
      metaLegend: 'Active observation',
      metaProfile: 'Profile',
      metaOrigin: 'Source',
      metaCoords: 'Coordinates',
      metaFrame: 'Frame / LSR',
      metaScale: 'Vertical scale',
      metaResolution: 'Resolution',
      blLegend: 'Baseline (non-destructive)',
      blPoly: 'Polynomial',
      blOrder0: 'Order 0 (constant)',
      blOrder1: 'Order 1 (linear)',
      blOrder2: 'Order 2 (quadratic)',
      blOrder3: 'Order 3 (cubic)',
      blRobust: 'Robust fit (3σ sigma-clipping)',
      blShow: 'Show line-free windows and baseline curve',
      blReset: 'Reset',
      smLegend: 'Spectral smoothing (non-destructive)',
      smFilter: 'Filter',
      smNone: 'No smoothing (native)',
      smBoxcar: 'Boxcar (moving average)',
      smGaussian: 'Gaussian',
      smHanning: 'Hanning (3 channels)',
      smWidth: 'Width [channels]',
      gLegend: 'Gaussian decomposition',
      gComponents: 'Components',
      gFit: 'Fit',
      gClear: 'Clear',
      secRotAria: 'Galactic kinematics',
      rotHeading: 'Galactic kinematics — Tangent-point method',
      rotLead: 'In the first Galactic quadrant (0° &lt; <var>l</var> &lt; 90°, <var>b</var> ≈ 0°), the terminal radial velocity <var>v</var><sub>LSR,max</sub> corresponds to the point where the line of sight is tangent to a circular orbit of radius <var>R</var><sub>tan</sub> = <var>R</var><sub>0</sub> sin(<var>l</var>).',
      rotParamsLegend: 'Input parameters',
      rotLLabel: 'Longitude <var>l</var> [°]',
      rotCalc: 'Compute',
      rotSync: 'Use active profile',
      rotResultsLegend: 'Results (<var>R</var><sub>0</sub> = 8.122 kpc, <var>Θ</var><sub>0</sub> = 220 km/s)',
      rotRtanLbl: 'Tangent radius <var>R</var><sub>tan</sub>',
      rotThetaLbl: 'Circular speed <var>Θ</var>(<var>R</var><sub>tan</sub>)',
      rotKepLbl: 'Keplerian reference',
      rotDiffLbl: 'Difference Δ<var>Θ</var>',
      canvasRotAria: 'Galactic rotation curve',
      rotCaption: 'Comparison between the flat reference curve (<var>Θ</var><sub>0</sub> = 220 km/s), Keplerian decline scaled at the solar circle (<var>Θ</var> ∝ <var>R</var><sup>−1/2</sup>), inner-disk reference points (gray squares), and the computed tangent point.',
      secRefAria: 'Technical reference',
      refHeading: 'Constants, physical relations, and desktop tool',
      refConstHeading: 'Adopted constants',
      refColQty: 'Quantity',
      refColSym: 'Symbol',
      refColVal: 'Value',
      refColNote: 'Note',
      refC1Qty: 'H I rest frequency (F = 1 → 0)',
      refC1Note: 'Neutral hydrogen 1s hyperfine transition',
      refC2Qty: 'Rest wavelength',
      refC2Note: 'c / ν₀ with c = 299792.458 km/s',
      refC3Qty: 'Column density factor',
      refC3Note: 'Optically thin approximation',
      refC4Qty: 'Standard solar apex (IAU)',
      refC4Note: 'Analytical LSR projection (no Earth ephemeris)',
      refC5Qty: 'Galactic solar circle',
      refC5Note: 'Reference for the tangent-point method',
      refEqHeading: 'Physical relations',
      refEq1: '<strong>Doppler conventions:</strong> radio <span class="mono">v = c (ν₀ − ν) / ν₀</span>; optical <span class="mono">v = c (ν₀ − ν) / ν</span>; relativistic <span class="mono">v = c (ν₀² − ν²) / (ν₀² + ν²)</span>.',
      refEq2: '<strong>Local Standard of Rest (LSR) projection:</strong> <span class="mono">v<sub>LSR</sub> = v<sub>topo</sub> + v<sub>⊙</sub> [cos(b) cos(b<sub>⊙</sub>) cos(l − l<sub>⊙</sub>) + sin(b) sin(b<sub>⊙</sub>)]</span>. If an imported file does not declare <span class="mono">(l, b)</span> coordinates, the LSR correction is not fabricated and is marked unavailable.',
      refEq3: '<strong>Column density <var>N</var><sub>HI</sub>:</strong> in the optically thin limit, <span class="mono">N<sub>HI</sub> = 1.8224 × 10¹⁸ cm⁻² · ∫ T<sub>B</sub>(v) dv</span>; with optical depth correction and spin temperature <var>T</var><sub>spin</sub>, <span class="mono">N<sub>HI</sub> = −1.8224 × 10¹⁸ · T<sub>spin</sub> · ∫ ln(1 − T<sub>B</sub>(v) / (T<sub>spin</sub> − T<sub>bg</sub>)) dv</span> with <span class="mono">T<sub>bg</sub> = 2.73 K</span>. Computed only when the vertical scale is calibrated in brightness temperature [K].',
      refEq4: '<strong>Kinetic temperature upper bound:</strong> <span class="mono">T<sub>k</sub> ≤ m<sub>H</sub> σ<sub>v</sub>² / k<sub>B</sub> ≈ 121.2 · (σ<sub>v</sub> / [km/s])² K</span>.',
      refEq5: '<strong>Tangent point (0° &lt; <var>l</var> &lt; 90°):</strong> <span class="mono">R<sub>tan</sub> = R₀ sin(l)</span> and <span class="mono">Θ(R<sub>tan</sub>) = v<sub>LSR,max</sub> + Θ₀ sin(l)</span>.',
      refCliHeading: 'Local file import and Python CLI',
      refCliP1: 'You can drag or open two-column <code>.csv</code>, <code>.tsv</code>, or <code>.txt</code> files (<code>frequency, intensity</code> or <code>velocity, intensity</code>; <code>#</code> comments and text headers are skipped automatically) or <code>.json</code> files exported by this tool. The importer automatically detects whether the X axis is frequency in Hz, kHz, MHz, GHz, or radial velocity in km/s. Tabular files without explicit Kelvin calibration are treated as relative power to avoid fabricating invalid column densities.',
      refCliP2: 'To work with <strong>1D FITS files with spectral WCS</strong> and full topocentric → LSRK corrections (with UTC epoch, observatory location, and sky coordinates via <code>astropy.coordinates.SpectralCoord</code>), install the local Python package:',
      footerLicense: '<strong>Public Domain — CC0 1.0 Universal:</strong> original code, synthetic profiles, and documentation of <code>h-line-workbench</code> are dedicated to the public domain under <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0 Universal</a> (<a href="LICENSE">LICENSE</a>). External Python package dependencies (<code>numpy</code>, <code>scipy</code>, <code>pandas</code>, <code>astropy</code>, <code>PySide6</code>, <code>pyqtgraph</code>) retain their original licenses.'
    }
  };

  class HLineApp {
    constructor() {
      this.engine = new window.HLineEngine();
      this.catalog = window.HLineCatalog || [];
      this.activeSpectrum = null;

      this.spectralUnit = 'km/s'; // 'km/s' | 'MHz'
      this.dopplerConvention = 'radio'; // 'radio' | 'optical' | 'relativistic'
      this.applyLsr = true;

      this.baselineOrder = 1;
      this.baselineRobust = true;
      this.showBaseline = true;
      this.isBaselineSubtracted = false;

      this.smoothMethod = 'none';
      this.smoothWindow = 5;

      // Derived state arrays (non-destructive)
      this.velAxis = [];
      this.freqAxis = [];
      this.activeX = [];
      this.baselineData = null;
      this.subtractedData = null;
      this.displayRaw = [];
      this.displaySubtracted = [];
      this.baselineWindowsKms = [];
      this.gaussianFitResult = null;
      this.currentROI = [-100, 50]; // always stored in km/s in active velocity frame
      this.currentRotationPoint = null;

      this.plotter = new window.HLinePlotter('spectrumCanvas', 'rotationCanvas', {
        onCursorMove: (cursor) => this._updateCursorReadout(cursor),
        onROISelect: (x0, x1) => this._handlePlotROISelect(x0, x1)
      });

      this.lang = document.documentElement.dataset.lang === 'en' ? 'en' : 'es';
      this._initTheme();
      this._initLang();
      this._initCatalogDOM();
      this._bindEvents();

      // Load default reference spectrum and initial Quadrant I rotation calculation
      this.loadCatalogSpectrum('mw-perseus-outer');
      this.computeGalacticRotation(30.0, 110.0);
    }

    /* ======================== Theme Management ======================== */

    _initTheme() {
      this._mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
      const mode = document.documentElement.dataset.themeMode || 'system';
      this._applyThemeMode(mode, false);

      if (this._mediaQuery) {
        const onSystemChange = () => {
          if ((document.documentElement.dataset.themeMode || 'system') === 'system') {
            this._applyThemeMode('system', false);
          }
        };
        if (this._mediaQuery.addEventListener) {
          this._mediaQuery.addEventListener('change', onSystemChange);
        } else if (this._mediaQuery.addListener) {
          this._mediaQuery.addListener(onSystemChange);
        }
      }
    }

    _applyThemeMode(mode, persist = true) {
      const valid = (mode === 'dark' || mode === 'light') ? mode : 'system';
      const prefersDark = this._mediaQuery ? this._mediaQuery.matches : false;
      const resolved = valid === 'system' ? (prefersDark ? 'dark' : 'light') : valid;

      document.documentElement.dataset.themeMode = valid;
      document.documentElement.dataset.resolvedTheme = resolved;

      if (persist) {
        try {
          localStorage.setItem('hline-theme', valid);
        } catch (e) {}
      }

      document.querySelectorAll('.theme-btn').forEach((btn) => {
        const isCurrent = btn.getAttribute('data-theme-choice') === valid;
        btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      });

      if (this.plotter) {
        this.plotter.render();
        if (this.currentRotationPoint) {
          this.plotter.renderRotationCurve(this.currentRotationPoint, this._getTangentCatalogPoints());
        }
      }
      if (this.gaussianFitResult) {
        this._renderGaussianTable(this.gaussianFitResult);
      }
    }

    /* ======================== Language Management ======================== */

    _t(key) {
      const dict = I18N[this.lang] || I18N.es;
      return dict[key] !== undefined ? dict[key] : (I18N.es[key] || key);
    }

    _isEn() {
      return this.lang === 'en';
    }

    _initLang() {
      const initial = document.documentElement.dataset.lang === 'en' ? 'en' : 'es';
      this._applyLang(initial, false);
    }

    _applyLang(lang, persist = true) {
      const valid = lang === 'en' ? 'en' : 'es';
      this.lang = valid;
      document.documentElement.dataset.lang = valid;
      document.documentElement.lang = valid;
      document.title = this._t('pageTitle');

      if (persist) {
        try {
          localStorage.setItem('hline-lang', valid);
        } catch (e) {}
      }

      document.querySelectorAll('.lang-btn').forEach((btn) => {
        const isCurrent = btn.getAttribute('data-lang-choice') === valid;
        btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      });

      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        el.textContent = this._t(key);
      });
      document.querySelectorAll('[data-i18n-html]').forEach((el) => {
        const key = el.getAttribute('data-i18n-html');
        el.innerHTML = this._t(key);
      });
      document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
        const key = el.getAttribute('data-i18n-aria');
        el.setAttribute('aria-label', this._t(key));
      });

      this._refreshCatalogLabels();

      const subBtn = document.getElementById('toggleBaselineSubBtn');
      if (subBtn) {
        subBtn.textContent = this.isBaselineSubtracted
          ? (this._isEn() ? 'Show raw spectrum' : 'Mostrar espectro crudo')
          : (this._isEn() ? 'Subtract baseline' : 'Sustraer línea base');
      }

      if (this.activeSpectrum) {
        this._recomputeAll({ preserveROI: true });
        this._updateCursorReadout(null);
      } else {
        this._clearGaussianDOM();
      }
      if (this.currentRotationPoint) {
        const noteEl = document.getElementById('rotNote');
        if (noteEl && !this.currentRotationPoint.valid) {
          noteEl.textContent = this._isEn()
            ? 'The tangent-point method requires 0° < l < 90°.'
            : 'El método del punto tangente requiere 0° < l < 90°.';
        }
        this.plotter.renderRotationCurve(this.currentRotationPoint, this._getTangentCatalogPoints());
      }
    }

    _refreshCatalogLabels() {
      const catSelect = document.getElementById('catalogSelect');
      if (!catSelect) return;
      const isEn = this._isEn();
      this.catalog.forEach((item) => {
        const opt = catSelect.querySelector(`option[value="${item.id}"]`);
        if (opt) opt.textContent = isEn ? (item.nameEn || item.name) : item.name;
      });
      const customOpt = catSelect.querySelector('option[value="__custom__"]');
      if (customOpt && this.activeSpectrum) {
        customOpt.textContent = `${isEn ? 'Local file' : 'Archivo local'}: ${this.activeSpectrum.name}`;
      }
    }

    /* ======================== Initialization ======================== */

    _initCatalogDOM() {
      const catSelect = document.getElementById('catalogSelect');
      if (!catSelect) return;
      catSelect.innerHTML = '';
      this.catalog.forEach((item) => {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = this._isEn() ? (item.nameEn || item.name) : item.name;
        catSelect.appendChild(opt);
      });
    }

    _bindEvents() {
      // Theme switcher buttons
      document.querySelectorAll('.theme-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._applyThemeMode(btn.getAttribute('data-theme-choice'), true);
        });
      });

      // Language switcher buttons
      document.querySelectorAll('.lang-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._applyLang(btn.getAttribute('data-lang-choice'), true);
        });
      });

      // Catalog selector
      const catSelect = document.getElementById('catalogSelect');
      if (catSelect) {
        catSelect.addEventListener('change', (e) => {
          if (e.target.value !== '__custom__') {
            this.loadCatalogSpectrum(e.target.value);
          }
        });
      }

      // Local file open button & hidden input
      const openFileBtn = document.getElementById('openFileBtn');
      const fileInput = document.getElementById('fileInput');
      if (openFileBtn && fileInput) {
        openFileBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (file) this.loadFile(file);
          fileInput.value = '';
        });
      }

      // Global window drag & drop (Spek-style workflow)
      const dropOverlay = document.getElementById('dropOverlay');
      let dragDepth = 0;
      window.addEventListener('dragenter', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
        dragDepth++;
        if (dropOverlay) {
          dropOverlay.hidden = false;
          dropOverlay.setAttribute('aria-hidden', 'false');
        }
      });
      window.addEventListener('dragover', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
      });
      window.addEventListener('dragleave', (e) => {
        if (dragDepth > 0) dragDepth--;
        if (dragDepth === 0 && dropOverlay) {
          dropOverlay.hidden = true;
          dropOverlay.setAttribute('aria-hidden', 'true');
        }
      });
      window.addEventListener('drop', (e) => {
        e.preventDefault();
        dragDepth = 0;
        if (dropOverlay) {
          dropOverlay.hidden = true;
          dropOverlay.setAttribute('aria-hidden', 'true');
        }
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) this.loadFile(file);
      });

      // Spectral axis unit buttons
      const unitKmsBtn = document.getElementById('unitKmsBtn');
      const unitMhzBtn = document.getElementById('unitMhzBtn');
      if (unitKmsBtn) unitKmsBtn.addEventListener('click', () => this.setSpectralUnit('km/s'));
      if (unitMhzBtn) unitMhzBtn.addEventListener('click', () => this.setSpectralUnit('MHz'));

      // Doppler convention
      const dopplerSelect = document.getElementById('dopplerSelect');
      if (dopplerSelect) {
        dopplerSelect.addEventListener('change', (e) => {
          this.setDopplerConvention(e.target.value);
        });
      }

      // LSR checkbox
      const lsrCheck = document.getElementById('lsrCheck');
      if (lsrCheck) {
        lsrCheck.addEventListener('change', (e) => {
          this.applyLsr = e.target.checked;
          this._recomputeAll({ preserveROI: false });
        });
      }

      // Baseline controls
      const baselineOrderSelect = document.getElementById('baselineOrderSelect');
      if (baselineOrderSelect) {
        baselineOrderSelect.addEventListener('change', (e) => {
          this.baselineOrder = parseInt(e.target.value, 10);
          this._recomputeProcessing();
        });
      }
      const baselineRobustCheck = document.getElementById('baselineRobustCheck');
      if (baselineRobustCheck) {
        baselineRobustCheck.addEventListener('change', (e) => {
          this.baselineRobust = e.target.checked;
          this._recomputeProcessing();
        });
      }
      const showBaselineCheck = document.getElementById('showBaselineCheck');
      if (showBaselineCheck) {
        showBaselineCheck.addEventListener('change', (e) => {
          this.showBaseline = e.target.checked;
          this.plotter.state.showBaseline = this.showBaseline;
          this.plotter.render();
        });
      }
      const toggleBaselineSubBtn = document.getElementById('toggleBaselineSubBtn');
      if (toggleBaselineSubBtn) {
        toggleBaselineSubBtn.addEventListener('click', () => this.toggleBaselineSubtracted());
      }
      const resetBaselineBtn = document.getElementById('resetBaselineBtn');
      if (resetBaselineBtn) {
        resetBaselineBtn.addEventListener('click', () => this.resetProcessing());
      }

      // Smoothing controls (non-destructive)
      const smoothMethodSelect = document.getElementById('smoothMethodSelect');
      const smoothWindowInput = document.getElementById('smoothWindowInput');
      if (smoothMethodSelect) {
        smoothMethodSelect.addEventListener('change', (e) => {
          this.smoothMethod = e.target.value;
          if (smoothWindowInput) {
            smoothWindowInput.disabled = (this.smoothMethod === 'none' || this.smoothMethod === 'hanning');
          }
          this._recomputeProcessing();
        });
      }
      if (smoothWindowInput) {
        smoothWindowInput.addEventListener('change', (e) => {
          let val = parseInt(e.target.value, 10);
          if (!Number.isFinite(val) || val < 3) val = 3;
          if (val > 25) val = 25;
          if (val % 2 === 0) val += 1;
          e.target.value = String(val);
          this.smoothWindow = val;
          this._recomputeProcessing();
        });
      }

      // ROI measurement inputs
      const roiStartInput = document.getElementById('roiStartInput');
      const roiEndInput = document.getElementById('roiEndInput');
      const tSpinInput = document.getElementById('tSpinInput');
      const measureRoiBtn = document.getElementById('measureRoiBtn');
      const triggerMeasure = () => {
        const s = parseFloat(roiStartInput ? roiStartInput.value : '-100');
        const e = parseFloat(roiEndInput ? roiEndInput.value : '50');
        if (Number.isFinite(s) && Number.isFinite(e) && s !== e) {
          this.measureRegion(Math.min(s, e), Math.max(s, e));
        }
      };
      if (measureRoiBtn) measureRoiBtn.addEventListener('click', triggerMeasure);
      if (tSpinInput) tSpinInput.addEventListener('change', triggerMeasure);

      // Gaussian decomposition
      const fitGaussBtn = document.getElementById('fitGaussBtn');
      const clearGaussBtn = document.getElementById('clearGaussBtn');
      if (fitGaussBtn) {
        fitGaussBtn.addEventListener('click', () => {
          const nSel = document.getElementById('nGaussSelect');
          const n = parseInt(nSel ? nSel.value : '3', 10);
          this.fitGaussians(n);
        });
      }
      if (clearGaussBtn) {
        clearGaussBtn.addEventListener('click', () => this.clearGaussians());
      }

      // Galactic Rotation controls
      const rotLInput = document.getElementById('rotLInput');
      const rotVmaxInput = document.getElementById('rotVmaxInput');
      const calcRotationBtn = document.getElementById('calcRotationBtn');
      const syncRotationBtn = document.getElementById('syncRotationBtn');
      if (calcRotationBtn) {
        calcRotationBtn.addEventListener('click', () => {
          const l = parseFloat(rotLInput ? rotLInput.value : '30');
          const vmax = parseFloat(rotVmaxInput ? rotVmaxInput.value : '110');
          this.computeGalacticRotation(l, vmax);
        });
      }
      if (syncRotationBtn) {
        syncRotationBtn.addEventListener('click', () => this._syncRotationFromActive());
      }

      // Exports
      const exportCsvBtn = document.getElementById('exportCsvBtn');
      const exportJsonBtn = document.getElementById('exportJsonBtn');
      const exportPngBtn = document.getElementById('exportPngBtn');
      if (exportCsvBtn) exportCsvBtn.addEventListener('click', () => this.exportCSV());
      if (exportJsonBtn) exportJsonBtn.addEventListener('click', () => this.exportJSON());
      if (exportPngBtn) exportPngBtn.addEventListener('click', () => this.exportPNG());

      // Responsive canvas redraw
      window.addEventListener('resize', () => {
        this.plotter.render();
        if (this.currentRotationPoint) {
          this.plotter.renderRotationCurve(this.currentRotationPoint, this._getTangentCatalogPoints());
        }
      });
    }

    /* ======================== Spectrum Loading ======================== */

    _setNotice(msg, isError = false) {
      const el = document.getElementById('statusNotice');
      if (!el) return;
      if (!msg) {
        el.hidden = true;
        el.textContent = '';
        el.classList.remove('is-error');
        return;
      }
      el.hidden = false;
      el.textContent = msg;
      el.classList.toggle('is-error', isError);
    }

    loadCatalogSpectrum(catalogId) {
      const found = this.catalog.find((c) => c.id === catalogId);
      if (!found) return false;

      const copy = JSON.parse(JSON.stringify(found));
      this.activeSpectrum = {
        ...copy,
        originAxis: 'velocity',
        rawVelocities: [...copy.velocities],
        rawFrequenciesMhz: [...copy.frequencies],
        rawIntensities: [...copy.intensities]
      };

      const catSelect = document.getElementById('catalogSelect');
      if (catSelect) {
        const customOpt = catSelect.querySelector('option[value="__custom__"]');
        if (customOpt) customOpt.remove();
        catSelect.value = catalogId;
      }

      this._setNotice('');
      this.resetProcessing(false);
      this._recomputeAll({ preserveROI: false });

      if (this.activeSpectrum.coords && this.activeSpectrum.coords.l > 0 && this.activeSpectrum.coords.l < 90) {
        const vSug = this.activeSpectrum.suggestedTerminalV || 100.0;
        const rotLInput = document.getElementById('rotLInput');
        const rotVmaxInput = document.getElementById('rotVmaxInput');
        if (rotLInput) rotLInput.value = this.activeSpectrum.coords.l.toFixed(1);
        if (rotVmaxInput) rotVmaxInput.value = vSug.toFixed(1);
        this.computeGalacticRotation(this.activeSpectrum.coords.l, vSug);
      }

      return true;
    }

    /* ======================== Spectral Pipeline ======================== */

    _hasValidLsr() {
      return Boolean(
        this.activeSpectrum &&
        this.activeSpectrum.coords &&
        Number.isFinite(this.activeSpectrum.coords.l) &&
        Number.isFinite(this.activeSpectrum.coords.b) &&
        Number.isFinite(this.activeSpectrum.deltaVLsr)
      );
    }

    _recomputeAll({ preserveROI = true } = {}) {
      if (!this.activeSpectrum) return;

      const hasLsr = this._hasValidLsr();
      const lsrCheck = document.getElementById('lsrCheck');
      const lsrInlineStatus = document.getElementById('lsrInlineStatus');
      if (lsrCheck) {
        lsrCheck.disabled = !hasLsr;
        if (!hasLsr) lsrCheck.checked = false;
      }

      const lsrOffset = (hasLsr && this.applyLsr) ? this.activeSpectrum.deltaVLsr : 0.0;
      if (lsrInlineStatus) {
        if (!hasLsr) {
          lsrInlineStatus.textContent = this._isEn() ? '(N/A)' : '(no disp.)';
        } else if (this.applyLsr) {
          lsrInlineStatus.textContent = `${lsrOffset >= 0 ? '+' : ''}${lsrOffset.toFixed(2)} km/s`;
        } else {
          lsrInlineStatus.textContent = this._isEn() ? 'topocentric' : 'topocéntrico';
        }
      }

      // Compute velocity and frequency axes consistently with Doppler convention
      if (this.activeSpectrum.originAxis === 'frequency') {
        this.freqAxis = [...this.activeSpectrum.rawFrequenciesMhz];
        const topoV = this.engine.frequencyToVelocity(this.freqAxis, this.dopplerConvention);
        this.velAxis = topoV.map((v) => v + lsrOffset);
      } else {
        const baseV = this.activeSpectrum.rawVelocities;
        this.velAxis = baseV.map((v) => v + lsrOffset);
        this.freqAxis = this.engine.velocityToFrequency(baseV, this.dopplerConvention);
      }

      // Baseline windows in active velocity frame
      if (this.activeSpectrum.recommendedWindows && this.activeSpectrum.recommendedWindows.length > 0) {
        this.baselineWindowsKms = this.activeSpectrum.recommendedWindows.map((w) => [w[0] + lsrOffset, w[1] + lsrOffset]);
      } else {
        const vMin = Math.min(...this.velAxis);
        const vMax = Math.max(...this.velAxis);
        const span = vMax - vMin;
        this.baselineWindowsKms = [
          [vMin, vMin + 0.16 * span],
          [vMax - 0.16 * span, vMax]
        ];
      }

      // Default ROI if not preserving
      if (!preserveROI) {
        const vMin = Math.min(...this.velAxis);
        const vMax = Math.max(...this.velAxis);
        const span = vMax - vMin;
        if (this.baselineWindowsKms.length === 2) {
          const leftEnd = Math.max(this.baselineWindowsKms[0][0], this.baselineWindowsKms[0][1]);
          const rightStart = Math.min(this.baselineWindowsKms[1][0], this.baselineWindowsKms[1][1]);
          this.currentROI = leftEnd < rightStart
            ? [leftEnd, rightStart]
            : [vMin + 0.18 * span, vMax - 0.18 * span];
        } else {
          this.currentROI = [vMin + 0.18 * span, vMax - 0.18 * span];
        }
        this._syncROIInputs();
      }

      this._updateMetadataDOM();
      this._recomputeProcessing();
    }

    _recomputeProcessing() {
      if (!this.activeSpectrum) return;

      const rawY = this.activeSpectrum.rawIntensities;
      const blRes = this.engine.fitBaseline(
        this.velAxis,
        rawY,
        this.baselineWindowsKms,
        this.baselineOrder,
        this.baselineRobust
      );
      this.baselineData = blRes.baseline;
      this.subtractedData = blRes.subtracted;

      this.displayRaw = this.engine.smoothSpectrum(rawY, this.smoothMethod, this.smoothWindow);
      this.displaySubtracted = this.engine.smoothSpectrum(this.subtractedData, this.smoothMethod, this.smoothWindow);

      // Update baseline info text
      const unitStr = this.activeSpectrum.intensityUnit || 'u.a.';
      const blInfo = document.getElementById('baselineInfo');
      if (blInfo) {
        blInfo.textContent = this._isEn()
          ? `Poly deg. ${this.baselineOrder} · ${blRes.usedPoints} channels · Base RMS: ${blRes.rmsResidual.toFixed(3)} ${unitStr}`
          : `Polinomio gr. ${this.baselineOrder} · ${blRes.usedPoints} canales · RMS base: ${blRes.rmsResidual.toFixed(3)} ${unitStr}`;
      }

      // Update smoothing resolution cost readout
      const dvChan = this._getChannelWidthKms();
      const smoothInfo = document.getElementById('smoothInfo');
      if (smoothInfo) {
        if (this.smoothMethod === 'none') {
          smoothInfo.textContent = this._isEn()
            ? `Native resolution: Δv = ${dvChan.toFixed(2)} km/s/ch`
            : `Resolución nativa: Δv = ${dvChan.toFixed(2)} km/s/canal`;
        } else if (this.smoothMethod === 'hanning') {
          smoothInfo.textContent = this._isEn()
            ? `Hanning (3 ch) · effective Δv ≈ ${(dvChan * 2.0).toFixed(2)} km/s (native ${dvChan.toFixed(2)} km/s)`
            : `Hanning (3 ch) · Δv efectiva ≈ ${(dvChan * 2.0).toFixed(2)} km/s (nativa ${dvChan.toFixed(2)} km/s)`;
        } else {
          const mName = this.smoothMethod === 'boxcar' ? 'Boxcar' : (this._isEn() ? 'Gaussian' : 'Gaussiano');
          smoothInfo.textContent = this._isEn()
            ? `${mName} (${this.smoothWindow} ch) · effective Δv ≈ ${(dvChan * this.smoothWindow).toFixed(2)} km/s`
            : `${mName} (${this.smoothWindow} ch) · Δv efectiva ≈ ${(dvChan * this.smoothWindow).toFixed(2)} km/s`;
        }
      }

      // Clear stale Gaussian fit if data changed unless re-fitted
      if (this.gaussianFitResult) {
        const nSel = document.getElementById('nGaussSelect');
        const nComp = parseInt(nSel ? nSel.value : '3', 10);
        const yTarget = this.isBaselineSubtracted ? this.displaySubtracted : this.displayRaw;
        this.gaussianFitResult = this.engine.fitGaussians(this.velAxis, yTarget, nComp);
        this._renderGaussianTable(this.gaussianFitResult);
      }

      this._pushToPlotter();
      this.measureRegion(this.currentROI[0], this.currentROI[1]);
    }

    _pushToPlotter() {
      if (!this.activeSpectrum) return;

      const hasLsr = this._hasValidLsr();
      const isKms = this.spectralUnit === 'km/s';
      const isEn = this._isEn();
      const convMap = isEn
        ? { radio: 'radio', optical: 'optical', relativistic: 'relativistic' }
        : { radio: 'radio', optical: 'óptica', relativistic: 'relativista' };
      const convLabel = convMap[this.dopplerConvention] || 'radio';
      const frameLabel = (hasLsr && this.applyLsr) ? 'LSR' : (isEn ? 'topocentric' : 'topocéntrica');
      const yUnit = this.activeSpectrum.intensityUnit || (isEn ? 'a.u.' : 'u.a.');
      const yLabel = this.activeSpectrum.isCalibratedK
        ? (isEn ? 'Brightness temperature T_B [K]' : 'Temperatura de brillo T_B [K]')
        : (isEn ? `Relative intensity [${yUnit}]` : `Intensidad relativa [${yUnit}]`);

      let xLabel;
      let restRefX;
      let restRefLabel;
      let plotWindows;
      let plotROI;

      if (isKms) {
        this.activeX = this.velAxis;
        xLabel = isEn
          ? `Radial velocity (${frameLabel}, ${convLabel} conv.) [km/s]`
          : `Velocidad radial (${frameLabel}, conv. ${convLabel}) [km/s]`;
        restRefX = 0.0;
        restRefLabel = 'v = 0 km/s';
        plotWindows = this.baselineWindowsKms;
        plotROI = this.currentROI;
      } else {
        this.activeX = this.freqAxis;
        xLabel = isEn ? 'Observed frequency [MHz]' : 'Frecuencia observada [MHz]';
        restRefX = this.engine.constants.HI_REST_FREQ_MHZ;
        restRefLabel = 'ν₀ = 1420.406 MHz';
        const lsrOffset = (hasLsr && this.applyLsr) ? this.activeSpectrum.deltaVLsr : 0.0;
        const vToF = (v) => this.engine.velocityToFrequency(v - lsrOffset, this.dopplerConvention);
        plotWindows = this.baselineWindowsKms.map((w) => [vToF(w[0]), vToF(w[1])]);
        plotROI = [vToF(this.currentROI[0]), vToF(this.currentROI[1])];
      }

      this.plotter.state.showBaseline = this.showBaseline;
      this.plotter.state.showSubtracted = this.isBaselineSubtracted;
      this.plotter.state.showGaussians = Boolean(this.gaussianFitResult);
      this.plotter.state.gaussianFit = this.gaussianFitResult;
      this.plotter.state.baselineData = this.baselineData;
      this.plotter.state.subtractedData = this.displaySubtracted;
      this.plotter.state.baselineWindows = plotWindows;
      this.plotter.state.roi = plotROI;

      this.plotter.setData(this.activeX, this.displayRaw, {
        xUnit: this.spectralUnit,
        xLabel,
        yLabel,
        yUnit,
        restRefX,
        restRefLabel
      });
    }

    _getChannelWidthKms() {
      if (!this.velAxis || this.velAxis.length < 2) return 0;
      return Math.abs(this.velAxis[this.velAxis.length - 1] - this.velAxis[0]) / (this.velAxis.length - 1);
    }

    _updateMetadataDOM() {
      const s = this.activeSpectrum;
      if (!s) return;
      const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };

      const isEn = this._isEn();
      setText('metaTitle', isEn ? (s.nameEn || s.name) : s.name);
      setText('metaSource', isEn ? (s.sourceEn || s.source || 'Local file') : (s.source || 'Archivo local'));
      setText('metaDesc', isEn ? (s.descriptionEn || s.description || '') : (s.description || ''));

      const hasLsr = this._hasValidLsr();
      if (hasLsr) {
        setText('metaCoords', `l = ${s.coords.l.toFixed(1)}°, b = ${s.coords.b >= 0 ? '+' : ''}${s.coords.b.toFixed(1)}°`);
        setText(
          'metaLsr',
          this.applyLsr
            ? `LSR (Δv = ${s.deltaVLsr >= 0 ? '+' : ''}${s.deltaVLsr.toFixed(2)} km/s)`
            : (isEn
              ? `Topocentric (Δv_LSR avail.: ${s.deltaVLsr >= 0 ? '+' : ''}${s.deltaVLsr.toFixed(2)} km/s)`
              : `Topocéntrico (Δv_LSR disp.: ${s.deltaVLsr >= 0 ? '+' : ''}${s.deltaVLsr.toFixed(2)} km/s)`)
        );
      } else {
        setText('metaCoords', isEn ? 'UNKNOWN' : 'DESCONOCIDO');
        setText('metaLsr', isEn ? 'Topocentric (LSR unavailable)' : 'Topocéntrico (LSR no disponible)');
      }

      setText(
        'metaIntensityUnit',
        s.isCalibratedK
          ? (isEn ? 'T_B [K] (calibrated)' : 'T_B [K] (calibrado)')
          : (isEn ? `Relative power [${s.intensityUnit || 'a.u.'}]` : `Potencia relativa [${s.intensityUnit || 'u.a.'}]`)
      );
      const dv = this._getChannelWidthKms();
      const dfKhz = Math.abs(this.freqAxis[this.freqAxis.length - 1] - this.freqAxis[0]) / (this.freqAxis.length - 1) * 1000.0;
      setText('metaResolution', `${s.rawIntensities.length} ch · ${dv.toFixed(2)} km/s (${dfKhz.toFixed(1)} kHz)`);
    }

    _updateCursorReadout(cursor) {
      const el = document.getElementById('cursorReadout');
      if (!el) return;
      if (!cursor || !this.activeSpectrum) {
        el.textContent = this._isEn() ? 'Cursor: move pointer over the spectrum' : 'Cursor: mové el puntero sobre el espectro';
        return;
      }
      const idx = cursor.index;
      const vVal = this.velAxis[idx];
      const fVal = this.freqAxis[idx];
      const yUnit = this.activeSpectrum.intensityUnit || 'u.a.';
      const ySym = this.activeSpectrum.isCalibratedK ? 'T_B' : 'I';
      el.textContent = `${this._isEn() ? 'Channel' : 'Canal'} ${idx + 1} · v = ${vVal.toFixed(2)} km/s · ν = ${fVal.toFixed(4)} MHz · ${ySym} = ${cursor.dataY.toFixed(2)} ${yUnit}`;
    }

    _handlePlotROISelect(x0, x1) {
      let v0 = x0;
      let v1 = x1;
      if (this.spectralUnit === 'MHz') {
        const lsrOffset = (this._hasValidLsr() && this.applyLsr) ? this.activeSpectrum.deltaVLsr : 0.0;
        const va = this.engine.frequencyToVelocity(x0, this.dopplerConvention) + lsrOffset;
        const vb = this.engine.frequencyToVelocity(x1, this.dopplerConvention) + lsrOffset;
        v0 = Math.min(va, vb);
        v1 = Math.max(va, vb);
      }
      this.currentROI = [v0, v1];
      this._syncROIInputs();
      this._pushToPlotter();
      this.measureRegion(v0, v1);
    }

    _syncROIInputs() {
      const roiStartInput = document.getElementById('roiStartInput');
      const roiEndInput = document.getElementById('roiEndInput');
      if (roiStartInput) roiStartInput.value = this.currentROI[0].toFixed(1);
      if (roiEndInput) roiEndInput.value = this.currentROI[1].toFixed(1);
    }

    /* ======================== User Actions ======================== */

    setSpectralUnit(unit) {
      this.spectralUnit = unit;
      const unitKmsBtn = document.getElementById('unitKmsBtn');
      const unitMhzBtn = document.getElementById('unitMhzBtn');
      if (unitKmsBtn) {
        unitKmsBtn.classList.toggle('active', unit === 'km/s');
        unitKmsBtn.setAttribute('aria-pressed', unit === 'km/s' ? 'true' : 'false');
      }
      if (unitMhzBtn) {
        unitMhzBtn.classList.toggle('active', unit === 'MHz');
        unitMhzBtn.setAttribute('aria-pressed', unit === 'MHz' ? 'true' : 'false');
      }
      this._pushToPlotter();
    }

    setDopplerConvention(convention) {
      this.dopplerConvention = convention;
      this._recomputeAll({ preserveROI: true });
    }

    toggleBaselineSubtracted() {
      this.isBaselineSubtracted = !this.isBaselineSubtracted;
      const btn = document.getElementById('toggleBaselineSubBtn');
      if (btn) {
        btn.textContent = this.isBaselineSubtracted
          ? (this._isEn() ? 'Show raw spectrum' : 'Mostrar espectro crudo')
          : (this._isEn() ? 'Subtract baseline' : 'Sustraer línea base');
      }
      this._recomputeProcessing();
    }

    resetProcessing(recompute = true) {
      this.baselineOrder = 1;
      this.baselineRobust = true;
      this.showBaseline = true;
      this.isBaselineSubtracted = false;
      this.smoothMethod = 'none';
      this.smoothWindow = 5;
      this.gaussianFitResult = null;

      const blOrder = document.getElementById('baselineOrderSelect');
      const blRob = document.getElementById('baselineRobustCheck');
      const blShow = document.getElementById('showBaselineCheck');
      const blSubBtn = document.getElementById('toggleBaselineSubBtn');
      const smMeth = document.getElementById('smoothMethodSelect');
      const smWin = document.getElementById('smoothWindowInput');
      if (blOrder) blOrder.value = '1';
      if (blRob) blRob.checked = true;
      if (blShow) blShow.checked = true;
      if (blSubBtn) blSubBtn.textContent = this._isEn() ? 'Subtract baseline' : 'Sustraer línea base';
      if (smMeth) smMeth.value = 'none';
      if (smWin) {
        smWin.value = '5';
        smWin.disabled = true;
      }

      this._clearGaussianDOM();
      if (recompute) this._recomputeProcessing();
    }

    measureRegion(startV, endV) {
      if (!this.activeSpectrum) return null;
      this.currentROI = [Math.min(startV, endV), Math.max(startV, endV)];
      this._pushToPlotter();

      const yTarget = this.isBaselineSubtracted ? this.displaySubtracted : this.displayRaw;
      const tSpinInput = document.getElementById('tSpinInput');
      const tSpin = tSpinInput && tSpinInput.value !== '' ? parseFloat(tSpinInput.value) : null;

      const res = this.engine.measureLine(
        this.velAxis,
        yTarget,
        this.currentROI[0],
        this.currentROI[1],
        tSpin,
        2.73,
        this.activeSpectrum.isCalibratedK,
        this.baselineWindowsKms
      );

      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };

      const foot = document.getElementById('roiFootnote');
      if (!res || !res.valid) {
        ['resPeakTb', 'resPeakV', 'resCentroid', 'resFwhm', 'resSigmaV', 'resTKinetic', 'resRms', 'resSnr', 'resArea', 'resChannels', 'resNHiThin', 'resNHiThick']
          .forEach((id) => setVal(id, '—'));
        if (foot) foot.textContent = this._isEn() ? 'Insufficient channels in selected region.' : (res ? res.error : 'Sin datos suficientes.');
        return res;
      }

      const uY = this.activeSpectrum.intensityUnit || 'u.a.';
      setVal('resPeakTb', `${res.peakIntensity.toFixed(2)} ${uY}`);
      setVal('resPeakV', `${res.peakVelocity.toFixed(2)} km/s`);
      setVal('resCentroid', `${res.centroidVelocity.toFixed(2)} km/s`);
      setVal('resFwhm', `${res.fwhm.toFixed(2)} km/s`);
      setVal('resSigmaV', `${res.sigmaV.toFixed(2)} km/s`);
      const tKinFmt = Math.round(res.tKineticMax).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      setVal('resTKinetic', `≤ ${tKinFmt} K`);
      setVal('resRms', res.rmsNoise !== null ? `${res.rmsNoise.toFixed(3)} ${uY}` : '—');
      setVal('resSnr', res.snr !== null ? `${res.snr.toFixed(1)}` : '—');
      setVal('resArea', `${res.area.toFixed(2)} ${uY}·km/s`);
      setVal('resChannels', `${res.nChannels}`);

      if (res.isCalibratedK) {
        setVal('resNHiThin', `${res.nHiThin.toExponential(3)} cm⁻²`);
        if (res.nHiThick !== null) {
          setVal('resNHiThick', `${res.nHiThick.toExponential(3)} cm⁻²`);
        } else {
          setVal('resNHiThick', this._isEn() ? 'T_spin not set' : 'T_spin no fijada');
        }
        if (foot) {
          if (this._isEn()) {
            const modeTxt = this.isBaselineSubtracted ? 'on baseline-subtracted spectrum' : 'on raw spectrum (without baseline subtraction)';
            const satTxt = res.opticalDepthSaturated ? ' · Note: T_B reaches T_spin − T_bg in some channel (τ clamped).' : '';
            foot.textContent = `Measured over [${this.currentROI[0].toFixed(1)}, ${this.currentROI[1].toFixed(1)}] km/s ${modeTxt}.${satTxt}`;
          } else {
            const modeTxt = this.isBaselineSubtracted ? 'sobre espectro con línea base sustraída' : 'sobre espectro crudo (sin sustracción de línea base)';
            const satTxt = res.opticalDepthSaturated ? ' · Nota: T_B alcanza T_spin − T_bg en algún canal (τ truncada).' : '';
            foot.textContent = `Medición en [${this.currentROI[0].toFixed(1)}, ${this.currentROI[1].toFixed(1)}] km/s ${modeTxt}.${satTxt}`;
          }
        }
      } else {
        const naTxt = this._isEn() ? 'N/A (uncalibrated in K)' : 'N/A (sin calibrar en K)';
        setVal('resNHiThin', naTxt);
        setVal('resNHiThick', naTxt);
        if (foot) {
          foot.textContent = this._isEn()
            ? `Measured over [${this.currentROI[0].toFixed(1)}, ${this.currentROI[1].toFixed(1)}] km/s on relative scale. N_HI requires brightness temperature T_B [K] calibration.`
            : `Medición en [${this.currentROI[0].toFixed(1)}, ${this.currentROI[1].toFixed(1)}] km/s en escala relativa. N_HI requiere calibración a temperatura de brillo T_B [K].`;
        }
      }

      return res;
    }

    /* ======================== Gaussian Decomposition ======================== */

    fitGaussians(nComponents = 3) {
      if (!this.activeSpectrum) return null;
      const yTarget = this.isBaselineSubtracted ? this.displaySubtracted : this.displayRaw;
      const res = this.engine.fitGaussians(this.velAxis, yTarget, nComponents);
      this.gaussianFitResult = res;
      this._renderGaussianTable(res);
      this._pushToPlotter();
      return res;
    }

    clearGaussians() {
      this.gaussianFitResult = null;
      this._clearGaussianDOM();
      this._pushToPlotter();
    }

    _clearGaussianDOM() {
      const sumEl = document.getElementById('gaussSummary');
      const wrapEl = document.getElementById('gaussTableWrap');
      const bodyEl = document.getElementById('gaussTableBody');
      if (sumEl) sumEl.textContent = this._isEn() ? 'No active fit.' : 'Sin ajuste activo.';
      if (wrapEl) wrapEl.hidden = true;
      if (bodyEl) bodyEl.innerHTML = '';
    }

    _renderGaussianTable(res) {
      const sumEl = document.getElementById('gaussSummary');
      const wrapEl = document.getElementById('gaussTableWrap');
      const bodyEl = document.getElementById('gaussTableBody');
      if (!res || !res.components || res.components.length === 0) {
        this._clearGaussianDOM();
        if (sumEl) sumEl.textContent = this._isEn() ? 'No significant components detected.' : 'No se detectaron componentes significativas.';
        return;
      }

      const palette = this.plotter.getGaussianPalette();
      const uY = this.activeSpectrum ? (this.activeSpectrum.intensityUnit || 'u.a.') : 'K';

      if (sumEl) {
        const modeLbl = this._isEn() ? (this.isBaselineSubtracted ? 'subtracted' : 'raw') : (this.isBaselineSubtracted ? 'sustraído' : 'crudo');
        sumEl.textContent = `${res.components.length} comp. · χ²_red = ${res.reducedChi2.toFixed(3)} (${modeLbl})`;
      }
      if (bodyEl) {
        bodyEl.innerHTML = '';
        res.components.forEach((c, idx) => {
          const tr = document.createElement('tr');
          const color = palette[idx % palette.length];
          tr.innerHTML = `
            <td class="num"><span class="swatch" style="background:${color}"></span>${idx + 1}</td>
            <td class="num">${c.amplitude.toFixed(1)} ${uY}</td>
            <td class="num">${c.centroid.toFixed(1)}</td>
            <td class="num">${c.fwhm.toFixed(1)}</td>
            <td class="num">${c.sigma.toFixed(1)}</td>
          `;
          bodyEl.appendChild(tr);
        });
      }
      if (wrapEl) wrapEl.hidden = false;
    }

    /* ======================== Galactic Rotation ======================== */

    _syncRotationFromActive() {
      const noteEl = document.getElementById('rotNote');
      if (!this.activeSpectrum || !this._hasValidLsr()) {
        if (noteEl) noteEl.textContent = this._isEn() ? 'Active profile has no Galactic (l, b) coordinates.' : 'El perfil activo no tiene coordenadas galácticas (l, b).';
        return;
      }
      const l = this.activeSpectrum.coords.l;
      if (l <= 0 || l >= 90) {
        if (noteEl) {
          noteEl.textContent = this._isEn()
            ? `Active profile is at l = ${l.toFixed(1)}°, outside the first quadrant (0° < l < 90°) required by the tangent-point method.`
            : `El perfil activo está en l = ${l.toFixed(1)}°, fuera del primer cuadrante (0° < l < 90°) requerido por el método del punto tangente.`;
        }
        return;
      }
      const yTarget = this.isBaselineSubtracted ? this.displaySubtracted : this.displayRaw;
      const meas = this.engine.measureLine(this.velAxis, yTarget, this.currentROI[0], this.currentROI[1], null, 2.73, false);
      const vUse = Number.isFinite(this.activeSpectrum.suggestedTerminalV)
        ? this.activeSpectrum.suggestedTerminalV
        : (meas && meas.valid ? meas.peakVelocity : 100.0);

      const rotLInput = document.getElementById('rotLInput');
      const rotVmaxInput = document.getElementById('rotVmaxInput');
      if (rotLInput) rotLInput.value = l.toFixed(1);
      if (rotVmaxInput) rotVmaxInput.value = vUse.toFixed(1);
      this.computeGalacticRotation(l, vUse);
    }

    computeGalacticRotation(lDeg, vLsrMax) {
      const noteEl = document.getElementById('rotNote');
      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };

      if (!Number.isFinite(lDeg) || !Number.isFinite(vLsrMax)) {
        if (noteEl) noteEl.textContent = this._isEn() ? 'Enter valid numeric values for l and v_LSR,max.' : 'Ingresá valores numéricos válidos para l y v_LSR,max.';
        return null;
      }

      const res = this.engine.calculateTangentPoint(lDeg, vLsrMax);
      this.currentRotationPoint = res;

      if (!res.valid) {
        setVal('rotRtan', this._isEn() ? 'Out of range' : 'Fuera de rango');
        setVal('rotThetaObs', '—');
        setVal('rotThetaKep', '—');
        setVal('rotDarkMatterDiff', '—');
        if (noteEl) noteEl.textContent = this._isEn() ? 'The tangent-point method requires 0° < l < 90°.' : 'El método del punto tangente requiere 0° < l < 90°.';
        this.plotter.renderRotationCurve(res, this._getTangentCatalogPoints());
        return res;
      }

      const diff = res.thetaOrbitalKms - res.thetaKeplerKms;
      setVal('rotRtan', `${res.rTanKpc.toFixed(3)} kpc`);
      setVal('rotThetaObs', `${res.thetaOrbitalKms.toFixed(1)} km/s`);
      setVal('rotThetaKep', `${res.thetaKeplerKms.toFixed(1)} km/s`);
      setVal('rotDarkMatterDiff', `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} km/s`);
      if (noteEl) noteEl.textContent = '';

      this.plotter.renderRotationCurve(res, this._getTangentCatalogPoints());
      return res;
    }

    _getTangentCatalogPoints() {
      return [
        { r: 2.8, theta: 215.0 },
        { r: 3.5, theta: 224.0 },
        { r: 4.06, theta: 220.0 },
        { r: 4.8, theta: 218.0 },
        { r: 5.5, theta: 222.0 },
        { r: 6.2, theta: 226.0 },
        { r: 7.0, theta: 219.0 },
        { r: 7.7, theta: 221.0 },
        { r: 8.12, theta: 220.0 }
      ];
    }

    /* ======================== File Import & Export ======================== */

    loadFile(file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        try {
          if (file.name.toLowerCase().endsWith('.json')) {
            this._loadJsonText(text, file.name);
          } else {
            this._loadTabularText(text, file.name);
          }

          const catSelect = document.getElementById('catalogSelect');
          if (catSelect) {
            let customOpt = catSelect.querySelector('option[value="__custom__"]');
            if (!customOpt) {
              customOpt = document.createElement('option');
              customOpt.value = '__custom__';
              catSelect.appendChild(customOpt);
            }
            customOpt.textContent = `${this._isEn() ? 'Local file' : 'Archivo local'}: ${file.name}`;
            catSelect.value = '__custom__';
          }

          this.resetProcessing(false);
          this._recomputeAll({ preserveROI: false });
        } catch (err) {
          this._setNotice(`${this._isEn() ? 'Error importing' : 'Error al importar'} "${file.name}": ${err.message}`, true);
        }
      };
      reader.readAsText(file);
    }

    _loadJsonText(text, filename) {
      const data = JSON.parse(text);
      const axis = data.spectral_axis || data.velocities || data.frequencies;
      const intensity = data.intensity_raw || data.intensities;
      if (!Array.isArray(axis) || !Array.isArray(intensity) || axis.length < 5 || axis.length !== intensity.length) {
        throw new Error('JSON inválido: faltan arreglos numéricos compatibles de eje espectral e intensidad.');
      }

      const meta = data.metadata || {};
      const coords = (meta.coords && Number.isFinite(meta.coords.l) && Number.isFinite(meta.coords.b)) ? meta.coords : null;
      const deltaVLsr = coords ? this.engine.computeLsrOffset(coords.l, coords.b) : null;
      const isFreq = meta.spectralUnit === 'MHz' || (Math.abs(axis[0]) > 1000 && Math.abs(axis[0]) < 2000);
      const isCalibratedK = meta.isCalibratedK === true || meta.intensityUnit === 'K';

      let rawVelocities;
      let rawFrequenciesMhz;
      if (isFreq) {
        rawFrequenciesMhz = axis.map(Number);
        rawVelocities = this.engine.frequencyToVelocity(rawFrequenciesMhz, this.dopplerConvention);
      } else {
        rawVelocities = axis.map(Number);
        rawFrequenciesMhz = this.engine.velocityToFrequency(rawVelocities, this.dopplerConvention);
      }

      this.activeSpectrum = {
        id: 'custom-json',
        name: meta.name || filename,
        description: 'Espectro importado desde archivo JSON local.',
        descriptionEn: 'Spectrum imported from local JSON file.',
        source: `Archivo local (${filename})`,
        sourceEn: `Local file (${filename})`,
        isCalibratedK,
        intensityUnit: isCalibratedK ? 'K' : (meta.intensityUnit || 'u.a.'),
        originAxis: isFreq ? 'frequency' : 'velocity',
        coords,
        deltaVLsr,
        rawVelocities,
        rawFrequenciesMhz,
        rawIntensities: intensity.map(Number),
        recommendedWindows: []
      };
      this._setNotice(this._isEn() ? `File "${filename}" loaded (${axis.length} channels).` : `Archivo "${filename}" cargado (${axis.length} canales).`);
    }

    _loadTabularText(text, filename) {
      const lines = text.trim().split(/\r?\n/);
      const xs = [];
      const ys = [];
      let headerHint = '';

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        if (line.startsWith('#')) {
          headerHint += ' ' + line.toLowerCase();
          continue;
        }
        const parts = line.split(/[;,\t\s]+/).filter(Boolean);
        if (parts.length >= 2) {
          const x = Number(parts[0]);
          const y = Number(parts[1]);
          if (Number.isFinite(x) && Number.isFinite(y)) {
            xs.push(x);
            ys.push(y);
          } else if (xs.length === 0) {
            headerHint += ' ' + line.toLowerCase();
          }
        }
      }

      if (xs.length < 5) {
        throw new Error('Se necesitan al menos 5 pares numéricos válidos (x, y).');
      }

      const avgX = xs.reduce((a, b) => a + b, 0) / xs.length;
      let originAxis = 'velocity';
      let rawFrequenciesMhz;
      let rawVelocities;
      let detectedUnitLabel = 'velocidad [km/s]';

      if (avgX > 1e8 && avgX < 2e9) {
        originAxis = 'frequency';
        rawFrequenciesMhz = xs.map((f) => f / 1e6);
        rawVelocities = this.engine.frequencyToVelocity(rawFrequenciesMhz, this.dopplerConvention);
        detectedUnitLabel = 'frecuencia [Hz → MHz]';
      } else if (avgX > 1e5 && avgX < 2e6) {
        originAxis = 'frequency';
        rawFrequenciesMhz = xs.map((f) => f / 1e3);
        rawVelocities = this.engine.frequencyToVelocity(rawFrequenciesMhz, this.dopplerConvention);
        detectedUnitLabel = 'frecuencia [kHz → MHz]';
      } else if (avgX > 1200 && avgX < 1650) {
        originAxis = 'frequency';
        rawFrequenciesMhz = [...xs];
        rawVelocities = this.engine.frequencyToVelocity(rawFrequenciesMhz, this.dopplerConvention);
        detectedUnitLabel = 'frecuencia [MHz]';
      } else if (avgX > 1.2 && avgX < 1.65 && Math.abs(xs[xs.length - 1] - xs[0]) < 0.2) {
        originAxis = 'frequency';
        rawFrequenciesMhz = xs.map((f) => f * 1000.0);
        rawVelocities = this.engine.frequencyToVelocity(rawFrequenciesMhz, this.dopplerConvention);
        detectedUnitLabel = 'frecuencia [GHz → MHz]';
      } else {
        originAxis = 'velocity';
        rawVelocities = [...xs];
        rawFrequenciesMhz = this.engine.velocityToFrequency(rawVelocities, this.dopplerConvention);
      }

      const hasKelvinHeader = /\b(tb|t_b|kelvin|temp|\[k\]|\(k\))\b/.test(headerHint);

      this.activeSpectrum = {
        id: 'custom-csv',
        name: filename,
        description: `Archivo tabular local (${xs.length} canales). Eje X detectado como ${detectedUnitLabel}. Coordenadas galácticas no especificadas en el archivo.`,
        descriptionEn: `Local tabular file (${xs.length} channels). X axis detected as ${detectedUnitLabel}. Galactic coordinates not specified in file.`,
        source: `Archivo local (${filename})`,
        sourceEn: `Local file (${filename})`,
        isCalibratedK: hasKelvinHeader,
        intensityUnit: hasKelvinHeader ? 'K' : 'u.a.',
        originAxis,
        coords: null,
        deltaVLsr: null,
        rawVelocities,
        rawFrequenciesMhz,
        rawIntensities: ys,
        recommendedWindows: []
      };

      if (originAxis === 'frequency') {
        this.setSpectralUnit('MHz');
      } else {
        this.setSpectralUnit('km/s');
      }

      this._setNotice(this._isEn() ? `File "${filename}" loaded (${xs.length} channels, detected axis: ${detectedUnitLabel}).` : `Archivo "${filename}" cargado (${xs.length} canales, eje detectado: ${detectedUnitLabel}).`);
    }

    exportCSV() {
      if (!this.activeSpectrum) return;
      const xs = this.activeX;
      const raw = this.activeSpectrum.rawIntensities;
      const bl = this.baselineData || new Array(xs.length).fill(0);
      const sub = this.displaySubtracted || raw;
      const uY = this.activeSpectrum.intensityUnit || 'u.a.';

      let csv = `# h-line-workbench export\n`;
      csv += `# profile: ${this.activeSpectrum.name}\n`;
      csv += `# x_unit: ${this.spectralUnit}\n`;
      csv += `# y_unit: ${uY}\n`;
      csv += `# doppler_convention: ${this.dopplerConvention}\n`;
      csv += `# frame: ${this._hasValidLsr() && this.applyLsr ? 'LSR' : 'topocentric'}\n`;
      csv += `spectral_axis,intensity_raw,baseline,intensity_processed\n`;
      for (let i = 0; i < xs.length; i++) {
        csv += `${xs[i].toFixed(6)},${raw[i].toFixed(6)},${bl[i].toFixed(6)},${sub[i].toFixed(6)}\n`;
      }
      this._downloadFile(csv, `${this.activeSpectrum.id || 'spectrum'}_hline.csv`, 'text/csv;charset=utf-8');
    }

    exportJSON() {
      if (!this.activeSpectrum) return;
      const payload = {
        metadata: {
          name: this.activeSpectrum.name,
          source: this.activeSpectrum.source,
          coords: this.activeSpectrum.coords,
          deltaVLsr: this.activeSpectrum.deltaVLsr,
          spectralUnit: this.spectralUnit,
          intensityUnit: this.activeSpectrum.intensityUnit,
          isCalibratedK: this.activeSpectrum.isCalibratedK,
          dopplerConvention: this.dopplerConvention,
          frame: this._hasValidLsr() && this.applyLsr ? 'LSR' : 'topocentric',
          baselineOrder: this.baselineOrder,
          baselineSubtracted: this.isBaselineSubtracted,
          smoothing: { method: this.smoothMethod, window: this.smoothWindow }
        },
        spectral_axis: this.activeX,
        intensity_raw: this.activeSpectrum.rawIntensities,
        baseline: this.baselineData,
        intensity_processed: this.isBaselineSubtracted ? this.displaySubtracted : this.displayRaw,
        roi_kms: this.currentROI,
        roi_measurements: this.measureRegion(this.currentROI[0], this.currentROI[1]),
        gaussian_fit: this.gaussianFitResult
      };
      this._downloadFile(JSON.stringify(payload, null, 2), `${this.activeSpectrum.id || 'spectrum'}_hline.json`, 'application/json');
    }

    exportPNG() {
      if (!this.activeSpectrum) return;
      const dataUrl = this.plotter.exportPNG();
      if (!dataUrl) return;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${this.activeSpectrum.id || 'spectrum'}_hline.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    _downloadFile(content, filename, type) {
      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.app = new HLineApp();
  });
})(window);
