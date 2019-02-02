/**
 * H-Line Workbench - Main Application Controller
 * Dedicated to the Public Domain under CC0 1.0 Universal.
 */

(function (window) {
  'use strict';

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

      this._initTheme();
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

    /* ======================== Initialization ======================== */

    _initCatalogDOM() {
      const catSelect = document.getElementById('catalogSelect');
      if (!catSelect) return;
      catSelect.innerHTML = '';
      this.catalog.forEach((item) => {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = item.name;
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
          lsrInlineStatus.textContent = '(no disp.)';
        } else if (this.applyLsr) {
          lsrInlineStatus.textContent = `${lsrOffset >= 0 ? '+' : ''}${lsrOffset.toFixed(2)} km/s`;
        } else {
          lsrInlineStatus.textContent = 'topocéntrico';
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
        blInfo.textContent = `Polinomio gr. ${this.baselineOrder} · ${blRes.usedPoints} canales · RMS base: ${blRes.rmsResidual.toFixed(3)} ${unitStr}`;
      }

      // Update smoothing resolution cost readout
      const dvChan = this._getChannelWidthKms();
      const smoothInfo = document.getElementById('smoothInfo');
      if (smoothInfo) {
        if (this.smoothMethod === 'none') {
          smoothInfo.textContent = `Resolución nativa: Δv = ${dvChan.toFixed(2)} km/s/canal`;
        } else if (this.smoothMethod === 'hanning') {
          smoothInfo.textContent = `Hanning (3 ch) · Δv efectiva ≈ ${(dvChan * 2.0).toFixed(2)} km/s (nativa ${dvChan.toFixed(2)} km/s)`;
        } else {
          smoothInfo.textContent = `${this.smoothMethod === 'boxcar' ? 'Boxcar' : 'Gaussiano'} (${this.smoothWindow} ch) · Δv efectiva ≈ ${(dvChan * this.smoothWindow).toFixed(2)} km/s`;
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
      const convLabel = { radio: 'radio', optical: 'óptica', relativistic: 'relativista' }[this.dopplerConvention] || 'radio';
      const frameLabel = (hasLsr && this.applyLsr) ? 'LSR' : 'topocéntrica';
      const yUnit = this.activeSpectrum.intensityUnit || 'u.a.';
      const yLabel = this.activeSpectrum.isCalibratedK
        ? 'Temperatura de brillo T_B [K]'
        : `Intensidad relativa [${yUnit}]`;

      let xLabel;
      let restRefX;
      let restRefLabel;
      let plotWindows;
      let plotROI;

      if (isKms) {
        this.activeX = this.velAxis;
        xLabel = `Velocidad radial (${frameLabel}, conv. ${convLabel}) [km/s]`;
        restRefX = 0.0;
        restRefLabel = 'v = 0 km/s';
        plotWindows = this.baselineWindowsKms;
        plotROI = this.currentROI;
      } else {
        this.activeX = this.freqAxis;
        xLabel = 'Frecuencia observada [MHz]';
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

      setText('metaTitle', s.name);
      setText('metaSource', s.source || 'Archivo local');
      setText('metaDesc', s.description || '');

      const hasLsr = this._hasValidLsr();
      if (hasLsr) {
        setText('metaCoords', `l = ${s.coords.l.toFixed(1)}°, b = ${s.coords.b >= 0 ? '+' : ''}${s.coords.b.toFixed(1)}°`);
        setText(
          'metaLsr',
          this.applyLsr
            ? `LSR (Δv = ${s.deltaVLsr >= 0 ? '+' : ''}${s.deltaVLsr.toFixed(2)} km/s)`
            : `Topocéntrico (Δv_LSR disp.: ${s.deltaVLsr >= 0 ? '+' : ''}${s.deltaVLsr.toFixed(2)} km/s)`
        );
      } else {
        setText('metaCoords', 'DESCONOCIDO');
        setText('metaLsr', 'Topocéntrico (LSR no disponible)');
      }

      setText('metaIntensityUnit', s.isCalibratedK ? 'T_B [K] (calibrado)' : `Potencia relativa [${s.intensityUnit || 'u.a.'}]`);
      const dv = this._getChannelWidthKms();
      const dfKhz = Math.abs(this.freqAxis[this.freqAxis.length - 1] - this.freqAxis[0]) / (this.freqAxis.length - 1) * 1000.0;
      setText('metaResolution', `${s.rawIntensities.length} ch · ${dv.toFixed(2)} km/s (${dfKhz.toFixed(1)} kHz)`);
    }

    _updateCursorReadout(cursor) {
      const el = document.getElementById('cursorReadout');
      if (!el) return;
      if (!cursor || !this.activeSpectrum) {
        el.textContent = 'Cursor: mové el puntero sobre el espectro';
        return;
      }
      const idx = cursor.index;
      const vVal = this.velAxis[idx];
      const fVal = this.freqAxis[idx];
      const yUnit = this.activeSpectrum.intensityUnit || 'u.a.';
      const ySym = this.activeSpectrum.isCalibratedK ? 'T_B' : 'I';
      el.textContent = `Canal ${idx + 1} · v = ${vVal.toFixed(2)} km/s · ν = ${fVal.toFixed(4)} MHz · ${ySym} = ${cursor.dataY.toFixed(2)} ${yUnit}`;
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
        btn.textContent = this.isBaselineSubtracted ? 'Mostrar espectro crudo' : 'Sustraer línea base';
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
      if (blSubBtn) blSubBtn.textContent = 'Sustraer línea base';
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
        if (foot) foot.textContent = res ? res.error : 'Sin datos suficientes.';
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
          setVal('resNHiThick', 'T_spin no fijada');
        }
        if (foot) {
          const modeTxt = this.isBaselineSubtracted ? 'sobre espectro con línea base sustraída' : 'sobre espectro crudo (sin sustracción de línea base)';
          const satTxt = res.opticalDepthSaturated ? ' · Nota: T_B alcanza T_spin − T_bg en algún canal (τ truncada).' : '';
          foot.textContent = `Medición en [${this.currentROI[0].toFixed(1)}, ${this.currentROI[1].toFixed(1)}] km/s ${modeTxt}.${satTxt}`;
        }
      } else {
        setVal('resNHiThin', 'N/A (sin calibrar en K)');
        setVal('resNHiThick', 'N/A (sin calibrar en K)');
        if (foot) {
          foot.textContent = `Medición en [${this.currentROI[0].toFixed(1)}, ${this.currentROI[1].toFixed(1)}] km/s en escala relativa. N_HI requiere calibración a temperatura de brillo T_B [K].`;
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
      if (sumEl) sumEl.textContent = 'Sin ajuste activo.';
      if (wrapEl) wrapEl.hidden = true;
      if (bodyEl) bodyEl.innerHTML = '';
    }

    _renderGaussianTable(res) {
      const sumEl = document.getElementById('gaussSummary');
      const wrapEl = document.getElementById('gaussTableWrap');
      const bodyEl = document.getElementById('gaussTableBody');
      if (!res || !res.components || res.components.length === 0) {
        this._clearGaussianDOM();
        if (sumEl) sumEl.textContent = 'No se detectaron componentes significativas.';
        return;
      }

      const palette = this.plotter.getGaussianPalette();
      const uY = this.activeSpectrum ? (this.activeSpectrum.intensityUnit || 'u.a.') : 'K';

      if (sumEl) {
        sumEl.textContent = `${res.components.length} comp. · χ²_red = ${res.reducedChi2.toFixed(3)} (${this.isBaselineSubtracted ? 'sustraído' : 'crudo'})`;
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
        if (noteEl) noteEl.textContent = 'El perfil activo no tiene coordenadas galácticas (l, b).';
        return;
      }
      const l = this.activeSpectrum.coords.l;
      if (l <= 0 || l >= 90) {
        if (noteEl) {
          noteEl.textContent = `El perfil activo está en l = ${l.toFixed(1)}°, fuera del primer cuadrante (0° < l < 90°) requerido por el método del punto tangente.`;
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
        if (noteEl) noteEl.textContent = 'Ingresá valores numéricos válidos para l y v_LSR,max.';
        return null;
      }

      const res = this.engine.calculateTangentPoint(lDeg, vLsrMax);
      this.currentRotationPoint = res;

      if (!res.valid) {
        setVal('rotRtan', 'Fuera de rango');
        setVal('rotThetaObs', '—');
        setVal('rotThetaKep', '—');
        setVal('rotDarkMatterDiff', '—');
        if (noteEl) noteEl.textContent = 'El método del punto tangente requiere 0° < l < 90°.';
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
            customOpt.textContent = `Archivo local: ${file.name}`;
            catSelect.value = '__custom__';
          }

          this.resetProcessing(false);
          this._recomputeAll({ preserveROI: false });
        } catch (err) {
          this._setNotice(`Error al importar "${file.name}": ${err.message}`, true);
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
        source: `Archivo local (${filename})`,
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
      this._setNotice(`Archivo "${filename}" cargado (${axis.length} canales).`);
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
        source: `Archivo local (${filename})`,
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

      this._setNotice(`Archivo "${filename}" cargado (${xs.length} canales, eje detectado: ${detectedUnitLabel}).`);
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
