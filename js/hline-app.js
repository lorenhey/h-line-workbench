/**
 * H-Line Workbench - Main Application Controller
 */

(function (window) {
  'use strict';

  class HLineApp {
    constructor() {
      this.engine = new window.HLineEngine();
      this.catalog = window.HLineCatalog || [];
      this.activeSpectrum = null;
      this.spectralUnit = 'km/s'; // 'km/s' or 'MHz'
      this.dopplerConvention = 'radio';
      this.isBaselineSubtracted = false;
      this.applyLsr = true;

      // Current state arrays
      this.activeX = [];
      this.activeY = [];
      this.baselineData = null;
      this.subtractedData = null;
      this.gaussianFitResult = null;
      this.currentROI = [-100, 60];

      // Initialize components
      this.plotter = new window.HLinePlotter('spectrumCanvas', 'rotationCanvas');
      this.cli = new window.HLineCLI('cliContainer', this);

      this._initDOM();
      this._bindEvents();

      // Load initial default spectrum (Perseus & Outer Arms)
      this.loadCatalogSpectrum('mw-perseus-outer');
    }

    _initDOM() {
      // Populate catalog selector
      const catSelect = document.getElementById('catalogSelect');
      if (catSelect && this.catalog) {
        catSelect.innerHTML = '';
        this.catalog.forEach(item => {
          const opt = document.createElement('option');
          opt.value = item.id;
          opt.textContent = item.name;
          catSelect.appendChild(opt);
        });
      }
    }

    _bindEvents() {
      // Tab navigation
      const tabBtns = document.querySelectorAll('.tab-btn');
      tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const targetTab = btn.getAttribute('data-tab');
          this.switchTab(targetTab);
        });
      });

      // Catalog select
      const catSelect = document.getElementById('catalogSelect');
      if (catSelect) {
        catSelect.addEventListener('change', (e) => {
          this.loadCatalogSpectrum(e.target.value);
        });
      }

      // Unit switch
      const unitKmsBtn = document.getElementById('unitKmsBtn');
      const unitMhzBtn = document.getElementById('unitMhzBtn');
      if (unitKmsBtn && unitMhzBtn) {
        unitKmsBtn.addEventListener('click', () => this.setSpectralUnit('km/s'));
        unitMhzBtn.addEventListener('click', () => this.setSpectralUnit('MHz'));
      }

      // Doppler convention
      const dopplerSelect = document.getElementById('dopplerSelect');
      if (dopplerSelect) {
        dopplerSelect.addEventListener('change', (e) => {
          this.setDopplerConvention(e.target.value);
        });
      }

      // LSR toggle checkbox
      const lsrCheck = document.getElementById('lsrCheck');
      if (lsrCheck) {
        lsrCheck.addEventListener('change', (e) => {
          this.applyLsr = e.target.checked;
          this._updateSpectralAxes();
        });
      }

      // Baseline Controls
      const baselineOrderSlider = document.getElementById('baselineOrderSlider');
      const baselineOrderVal = document.getElementById('baselineOrderVal');
      if (baselineOrderSlider) {
        baselineOrderSlider.addEventListener('input', (e) => {
          if (baselineOrderVal) baselineOrderVal.textContent = e.target.value;
        });
        baselineOrderSlider.addEventListener('change', (e) => {
          this.fitBaseline(parseInt(e.target.value, 10));
        });
      }

      const fitBaselineBtn = document.getElementById('fitBaselineBtn');
      if (fitBaselineBtn) {
        fitBaselineBtn.addEventListener('click', () => {
          const order = parseInt(baselineOrderSlider ? baselineOrderSlider.value : '1', 10);
          this.fitBaseline(order);
        });
      }

      const toggleBaselineSubBtn = document.getElementById('toggleBaselineSubBtn');
      if (toggleBaselineSubBtn) {
        toggleBaselineSubBtn.addEventListener('click', () => {
          this.toggleBaselineSubtracted();
        });
      }

      // Smoothing Controls
      const smoothMethodSelect = document.getElementById('smoothMethodSelect');
      const smoothWindowSlider = document.getElementById('smoothWindowSlider');
      const smoothWindowVal = document.getElementById('smoothWindowVal');
      if (smoothWindowSlider) {
        smoothWindowSlider.addEventListener('input', (e) => {
          if (smoothWindowVal) smoothWindowVal.textContent = e.target.value;
        });
      }
      const applySmoothBtn = document.getElementById('applySmoothBtn');
      if (applySmoothBtn) {
        applySmoothBtn.addEventListener('click', () => {
          const method = smoothMethodSelect ? smoothMethodSelect.value : 'boxcar';
          const win = parseInt(smoothWindowSlider ? smoothWindowSlider.value : '5', 10);
          this.applySmoothing(method, win);
        });
      }

      // Measurement ROI inputs
      const roiStartInput = document.getElementById('roiStartInput');
      const roiEndInput = document.getElementById('roiEndInput');
      const measureRoiBtn = document.getElementById('measureRoiBtn');
      if (measureRoiBtn) {
        measureRoiBtn.addEventListener('click', () => {
          const s = parseFloat(roiStartInput.value);
          const e = parseFloat(roiEndInput.value);
          this.measureRegion(s, e);
        });
      }

      // Optical depth spin temperature
      const tSpinInput = document.getElementById('tSpinInput');
      const calcColumnDensityBtn = document.getElementById('calcColumnDensityBtn');
      if (calcColumnDensityBtn) {
        calcColumnDensityBtn.addEventListener('click', () => {
          const tSpin = tSpinInput && tSpinInput.value ? parseFloat(tSpinInput.value) : null;
          this.calculateColumnDensity(tSpin);
        });
      }

      // Galactic Rotation inputs
      const rotLInput = document.getElementById('rotLInput');
      const rotVmaxInput = document.getElementById('rotVmaxInput');
      const calcRotationBtn = document.getElementById('calcRotationBtn');
      if (calcRotationBtn) {
        calcRotationBtn.addEventListener('click', () => {
          const l = parseFloat(rotLInput.value);
          const vmax = parseFloat(rotVmaxInput.value);
          this.computeGalacticRotation(l, vmax);
        });
      }

      // Gaussian Decomposition
      const nGaussSlider = document.getElementById('nGaussSlider');
      const nGaussVal = document.getElementById('nGaussVal');
      if (nGaussSlider) {
        nGaussSlider.addEventListener('input', (e) => {
          if (nGaussVal) nGaussVal.textContent = e.target.value;
        });
      }
      const fitGaussBtn = document.getElementById('fitGaussBtn');
      if (fitGaussBtn) {
        fitGaussBtn.addEventListener('click', () => {
          const n = parseInt(nGaussSlider ? nGaussSlider.value : '3', 10);
          this.fitGaussians(n);
        });
      }

      // Audio Controls
      const playAudioBtn = document.getElementById('playAudioBtn');
      const stopAudioBtn = document.getElementById('stopAudioBtn');
      const audioDurationSlider = document.getElementById('audioDurationSlider');
      const audioDurationVal = document.getElementById('audioDurationVal');
      if (audioDurationSlider) {
        audioDurationSlider.addEventListener('input', (e) => {
          if (audioDurationVal) audioDurationVal.textContent = `${e.target.value}s`;
        });
      }
      if (playAudioBtn) {
        playAudioBtn.addEventListener('click', () => {
          const dur = parseFloat(audioDurationSlider ? audioDurationSlider.value : '8.0');
          this.playAudio(dur);
        });
      }
      if (stopAudioBtn) {
        stopAudioBtn.addEventListener('click', () => {
          this.engine.stopAudio();
          this.plotter.setAudioPlayhead(null);
          this._updateAudioStatus(false);
        });
      }

      // File Import / Drag & Drop
      const fileInput = document.getElementById('fileInput');
      if (fileInput) {
        fileInput.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (file) this.loadFile(file);
        });
      }

      const dropZone = document.getElementById('dropZone');
      if (dropZone) {
        ['dragenter', 'dragover'].forEach(name => {
          dropZone.addEventListener(name, (e) => {
            e.preventDefault();
            dropZone.classList.add('drag-active');
          });
        });
        ['dragleave', 'drop'].forEach(name => {
          dropZone.addEventListener(name, (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-active');
          });
        });
        dropZone.addEventListener('drop', (e) => {
          const file = e.dataTransfer.files[0];
          if (file) this.loadFile(file);
        });
      }

      // Export Buttons
      const exportCsvBtn = document.getElementById('exportCsvBtn');
      const exportJsonBtn = document.getElementById('exportJsonBtn');
      if (exportCsvBtn) exportCsvBtn.addEventListener('click', () => this.exportCSV());
      if (exportJsonBtn) exportJsonBtn.addEventListener('click', () => this.exportJSON());

      // Resize observer
      window.addEventListener('resize', () => {
        this.plotter.render();
        if (this.currentRotationPoint) {
          this.plotter.renderRotationCurve(this.currentRotationPoint, this._getTangentCatalogPoints());
        }
      });
    }

    switchTab(tabId) {
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
      });
      document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.toggle('active', pane.id === `tab-${tabId}`);
      });

      // Trigger renders if canvas became visible
      setTimeout(() => {
        this.plotter.render();
        if (tabId === 'rotation' && this.currentRotationPoint) {
          this.plotter.renderRotationCurve(this.currentRotationPoint, this._getTangentCatalogPoints());
        }
        if (window.renderMathInElement) {
          window.renderMathInElement(document.body, {
            delimiters: [
              { left: '$$', right: '$$', display: true },
              { left: '\\[', right: '\\]', display: true },
              { left: '\\(', right: '\\)', display: false },
              { left: '$', right: '$', display: false }
            ]
          });
        }
      }, 50);
    }

    loadCatalogSpectrum(catalogId) {
      const found = this.catalog.find(c => c.id === catalogId);
      if (!found) return false;

      this.activeSpectrum = JSON.parse(JSON.stringify(found));
      this.isBaselineSubtracted = false;
      this.baselineData = null;
      this.subtractedData = null;
      this.gaussianFitResult = null;

      // Update metadata card
      const titleEl = document.getElementById('metaTitle');
      const descEl = document.getElementById('metaDesc');
      const coordsEl = document.getElementById('metaCoords');
      const lsrEl = document.getElementById('metaLsr');

      if (titleEl) titleEl.textContent = this.activeSpectrum.name;
      if (descEl) descEl.textContent = this.activeSpectrum.description;
      if (coordsEl) coordsEl.textContent = `l = ${this.activeSpectrum.coords.l.toFixed(1)}°, b = ${this.activeSpectrum.coords.b.toFixed(1)}°`;
      if (lsrEl) lsrEl.textContent = `Δv_LSR = ${this.activeSpectrum.deltaVLsr >= 0 ? '+' : ''}${this.activeSpectrum.deltaVLsr.toFixed(2)} km/s`;

      // Update rotation tab inputs with catalog values
      const rotLInput = document.getElementById('rotLInput');
      const rotVmaxInput = document.getElementById('rotVmaxInput');
      if (rotLInput) rotLInput.value = this.activeSpectrum.coords.l;
      if (rotVmaxInput) {
        // Find peak or max velocity
        let maxV = 100.0;
        if (this.activeSpectrum.id === 'mw-tangent-scutum') maxV = 110.0;
        else if (this.activeSpectrum.id === 'mw-cygnus-local') maxV = 3.5;
        else if (this.activeSpectrum.id === 'mw-perseus-outer') maxV = 5.0;
        rotVmaxInput.value = maxV;
      }

      // Set initial ROI to cover emission
      const vSpan = this.activeSpectrum.vRange;
      this.currentROI = [vSpan[0] * 0.7, vSpan[1] * 0.8];
      const roiStartInput = document.getElementById('roiStartInput');
      const roiEndInput = document.getElementById('roiEndInput');
      if (roiStartInput) roiStartInput.value = this.currentROI[0].toFixed(1);
      if (roiEndInput) roiEndInput.value = this.currentROI[1].toFixed(1);

      this._updateSpectralAxes();
      this.fitBaseline(1);
      this.measureRegion(this.currentROI[0], this.currentROI[1]);
      this.computeGalacticRotation(this.activeSpectrum.coords.l, parseFloat(rotVmaxInput ? rotVmaxInput.value : '100'));

      return true;
    }

    _updateSpectralAxes() {
      if (!this.activeSpectrum) return;

      const rawV = this.activeSpectrum.velocities;
      const lsrOffset = this.applyLsr ? this.activeSpectrum.deltaVLsr : 0.0;

      if (this.spectralUnit === 'km/s') {
        // Apply LSR projection if active
        this.activeX = rawV.map(v => v + lsrOffset);
        const label = this.applyLsr ? 'Velocidad Radial LSR [km/s]' : 'Velocidad Radial Topocéntrica [km/s]';
        this.plotter.setData(this.activeX, this.activeSpectrum.intensities, 'km/s', label);
      } else {
        // MHz: convert from velocity
        this.activeX = this.activeSpectrum.frequencies;
        this.plotter.setData(this.activeX, this.activeSpectrum.intensities, 'MHz', 'Frecuencia de Radio [MHz]');
      }

      this.plotter.setROI(this.currentROI);
    }

    setSpectralUnit(unit) {
      this.spectralUnit = unit;
      const unitKmsBtn = document.getElementById('unitKmsBtn');
      const unitMhzBtn = document.getElementById('unitMhzBtn');
      if (unitKmsBtn) unitKmsBtn.classList.toggle('active', unit === 'km/s');
      if (unitMhzBtn) unitMhzBtn.classList.toggle('active', unit === 'MHz');

      this._updateSpectralAxes();
    }

    setDopplerConvention(convention) {
      this.dopplerConvention = convention;
      if (!this.activeSpectrum) return;
      // Recompute frequencies according to Doppler convention
      this.activeSpectrum.frequencies = this.engine.velocityToFrequency(this.activeSpectrum.velocities, convention);
      this._updateSpectralAxes();
    }

    fitBaseline(order = 1) {
      if (!this.activeSpectrum) return;
      const windows = this.activeSpectrum.recommendedWindows || [];
      const res = this.engine.fitBaseline(this.activeX, this.activeSpectrum.intensities, windows, order);
      this.baselineData = res.baseline;
      this.subtractedData = res.subtracted;
      this.plotter.setBaseline(this.baselineData, this.subtractedData);
    }

    toggleBaselineSubtracted() {
      this.isBaselineSubtracted = !this.isBaselineSubtracted;
      this.plotter.state.showSubtracted = this.isBaselineSubtracted;
      const btn = document.getElementById('toggleBaselineSubBtn');
      if (btn) {
        btn.classList.toggle('active', this.isBaselineSubtracted);
        btn.innerHTML = this.isBaselineSubtracted ? '<i class="fas fa-undo"></i> Mostrar Espectro Crudo' : '<i class="fas fa-chart-line"></i> Ver Línea Base Sustraída';
      }
      this.plotter.render();
    }

    applySmoothing(method = 'boxcar', windowSize = 5) {
      if (!this.activeSpectrum) return;
      const targetData = this.isBaselineSubtracted && this.subtractedData ? this.subtractedData : this.activeSpectrum.intensities;
      const smoothed = this.engine.smoothSpectrum(targetData, method, windowSize);
      if (this.isBaselineSubtracted) {
        this.subtractedData = smoothed;
      } else {
        this.activeSpectrum.intensities = smoothed;
      }
      this.plotter.setData(this.activeX, this.activeSpectrum.intensities, this.spectralUnit, this.plotter.state.xLabel);
    }

    measureRegion(startX, endX) {
      if (!this.activeSpectrum) return null;
      this.currentROI = [startX, endX];
      this.plotter.setROI(this.currentROI);

      const ys = this.isBaselineSubtracted && this.subtractedData ? this.subtractedData : this.activeSpectrum.intensities;
      const tSpinInput = document.getElementById('tSpinInput');
      const tSpin = tSpinInput && tSpinInput.value ? parseFloat(tSpinInput.value) : null;

      const res = this.engine.measureLine(this.activeX, ys, startX, endX, tSpin);
      if (res && res.valid) {
        // Update UI summary indicators
        const setVal = (id, val) => {
          const el = document.getElementById(id);
          if (el) el.textContent = val;
        };
        setVal('resPeakTb', `${res.peakIntensity.toFixed(2)} K`);
        setVal('resPeakV', `${res.peakVelocity.toFixed(2)} km/s`);
        setVal('resCentroid', `${res.centroidVelocity.toFixed(2)} km/s`);
        setVal('resFwhm', `${res.fwhm.toFixed(2)} km/s`);
        setVal('resSigmaV', `${res.sigmaV.toFixed(2)} km/s`);
        setVal('resTKinetic', `≤ ${res.tKineticMax.toFixed(1)} K`);
        setVal('resArea', `${res.area.toFixed(2)} K·km/s`);
        setVal('resNHiThin', `${res.nHiThin.toExponential(3)} cm⁻²`);
        if (res.nHiThick) {
          setVal('resNHiThick', `${res.nHiThick.toExponential(3)} cm⁻²`);
        } else {
          setVal('resNHiThick', 'N/A (T_spin no fijada)');
        }
      }
      return res;
    }

    calculateColumnDensity(tSpin = null) {
      return this.measureRegion(this.currentROI[0], this.currentROI[1]);
    }

    computeGalacticRotation(lDeg, vLsrMax) {
      if (vLsrMax === null || isNaN(vLsrMax)) {
        vLsrMax = 100.0;
      }
      const res = this.engine.calculateTangentPoint(lDeg, vLsrMax);
      this.currentRotationPoint = res;

      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };

      setVal('rotRtan', `${res.rTanKpc.toFixed(3)} kpc`);
      setVal('rotThetaObs', `${res.thetaOrbitalKms.toFixed(1)} km/s`);
      setVal('rotThetaKep', `${res.thetaKeplerKms.toFixed(1)} km/s`);
      setVal('rotDarkMatterDiff', `+${(res.thetaOrbitalKms - res.thetaKeplerKms).toFixed(1)} km/s`);

      this.plotter.renderRotationCurve(res, this._getTangentCatalogPoints());
      return res;
    }

    _getTangentCatalogPoints() {
      // Benchmark tangent points from classical galactic surveys (l in [20, 85] deg)
      return [
        { r: 2.8, theta: 215.0 },
        { r: 3.5, theta: 224.0 },
        { r: 4.06, theta: 220.0 }, // l = 30 deg
        { r: 4.8, theta: 218.0 },
        { r: 5.5, theta: 222.0 },
        { r: 6.2, theta: 226.0 },
        { r: 7.0, theta: 219.0 },
        { r: 7.7, theta: 221.0 },
        { r: 8.12, theta: 220.0 }  // Solar radius
      ];
    }

    fitGaussians(nComponents = 3) {
      if (!this.activeSpectrum) return null;
      const ys = this.isBaselineSubtracted && this.subtractedData ? this.subtractedData : this.activeSpectrum.intensities;
      const res = this.engine.fitGaussians(this.activeX, ys, nComponents);
      this.gaussianFitResult = res;
      this.plotter.setGaussianFit(res);

      // Render components in UI table
      const listEl = document.getElementById('gaussianComponentsList');
      if (listEl && res.components) {
        listEl.innerHTML = '';
        res.components.forEach((c, idx) => {
          const item = document.createElement('div');
          item.className = 'gauss-item';
          item.innerHTML = `
            <span class="gauss-badge comp-${idx + 1}">Comp ${idx + 1}</span>
            <div class="gauss-detail">
              <span><strong>A:</strong> ${c.amplitude.toFixed(2)} K</span>
              <span><strong>v₀:</strong> ${c.centroid.toFixed(2)} km/s</span>
              <span><strong>FWHM:</strong> ${c.fwhm.toFixed(2)} km/s</span>
              <span><strong>σ:</strong> ${c.sigma.toFixed(2)} km/s</span>
            </div>
          `;
          listEl.appendChild(item);
        });

        const chiEl = document.getElementById('gaussChi2');
        if (chiEl) chiEl.textContent = `χ²_red: ${res.reducedChi2.toFixed(3)}`;
      }
      return res;
    }

    playAudio(durationSec = 8.0) {
      if (!this.activeSpectrum) return;
      const ys = this.isBaselineSubtracted && this.subtractedData ? this.subtractedData : this.activeSpectrum.intensities;
      this._updateAudioStatus(true);

      this.engine.playSpectrumSweep(
        this.activeX,
        ys,
        durationSec,
        (progress, curV, curTb) => {
          this.plotter.setAudioPlayhead(curV);
          const progBar = document.getElementById('audioProgressBar');
          if (progBar) progBar.style.width = `${(progress * 100).toFixed(1)}%`;
          const freqDisplay = document.getElementById('audioCurrentFreq');
          if (freqDisplay) freqDisplay.textContent = `v: ${curV.toFixed(1)} km/s | Tb: ${curTb.toFixed(1)} K`;
        },
        () => {
          this.plotter.setAudioPlayhead(null);
          this._updateAudioStatus(false);
        }
      );
    }

    _updateAudioStatus(isPlaying) {
      const playBtn = document.getElementById('playAudioBtn');
      const statusText = document.getElementById('audioStatusText');
      if (playBtn) {
        playBtn.classList.toggle('playing', isPlaying);
        playBtn.innerHTML = isPlaying ? '<i class="fas fa-volume-up fa-spin"></i> Reproduciendo...' : '<i class="fas fa-play"></i> Escuchar Doppler de la Vía Láctea';
      }
      if (statusText) {
        statusText.textContent = isPlaying ? 'Sonificando perfil 21 cm en Web Audio...' : 'Listo';
      }
    }

    loadFile(file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        try {
          if (file.name.endsWith('.json')) {
            const data = JSON.parse(text);
            this.activeSpectrum = data;
          } else {
            // Parse CSV / TXT / TSV
            const lines = text.trim().split(/\r?\n/);
            const vs = [];
            const tbs = [];
            for (let i = 0; i < lines.length; i++) {
              const line = lines[i].trim();
              if (line.startsWith('#') || line.length === 0) continue;
              const parts = line.split(/[,\s\t]+/);
              if (parts.length >= 2) {
                const v = parseFloat(parts[0]);
                const tb = parseFloat(parts[1]);
                if (!isNaN(v) && !isNaN(tb)) {
                  vs.push(v);
                  tbs.push(tb);
                }
              }
            }
            if (vs.length < 5) throw new Error("Archivo sin suficientes pares (v, Tb)");

            this.activeSpectrum = {
              id: 'custom-upload',
              name: file.name,
              description: 'Observación personalizada importada desde archivo local.',
              coords: { l: 0.0, b: 0.0 },
              deltaVLsr: 0.0,
              vRange: [Math.min(...vs), Math.max(...vs)],
              nChannels: vs.length,
              velocities: vs,
              frequencies: vs.map(v => 1420.405751768 * (1.0 - v / 299792.458)),
              intensities: tbs,
              recommendedWindows: []
            };
          }

          this.isBaselineSubtracted = false;
          this.baselineData = null;
          this.subtractedData = null;
          this.gaussianFitResult = null;
          this._updateSpectralAxes();
          this.fitBaseline(1);
          this.cli.print(`Archivo '${file.name}' importado con éxito (${this.activeSpectrum.velocities.length} canales).`, 'cli-success');
        } catch (err) {
          alert(`Error al procesar archivo: ${err.message}`);
          this.cli.print(`Error cargando archivo: ${err.message}`, 'cli-error');
        }
      };
      reader.readAsText(file);
    }

    exportCSV() {
      if (!this.activeSpectrum) return;
      const xs = this.activeX;
      const ys = this.activeSpectrum.intensities;
      const bl = this.baselineData || new Array(xs.length).fill(0);
      const sub = this.subtractedData || ys;

      let csv = `# H-Line Workbench v2.0.0 Export\n# Observation: ${this.activeSpectrum.name}\n# Unit_X: ${this.spectralUnit}\nvelocity_or_freq,intensity_raw,baseline,intensity_subtracted\n`;
      for (let i = 0; i < xs.length; i++) {
        csv += `${xs[i].toFixed(6)},${ys[i].toFixed(6)},${bl[i].toFixed(6)},${sub[i].toFixed(6)}\n`;
      }

      this._downloadFile(csv, `${this.activeSpectrum.id || 'spectrum'}_hline.csv`, 'text/csv');
    }

    exportJSON() {
      if (!this.activeSpectrum) return;
      const payload = {
        metadata: {
          name: this.activeSpectrum.name,
          coords: this.activeSpectrum.coords,
          deltaVLsr: this.activeSpectrum.deltaVLsr,
          spectralUnit: this.spectralUnit,
          dopplerConvention: this.dopplerConvention
        },
        spectral_axis: this.activeX,
        intensity_raw: this.activeSpectrum.intensities,
        baseline: this.baselineData,
        intensity_subtracted: this.subtractedData,
        roi_measurements: this.measureRegion(this.currentROI[0], this.currentROI[1]),
        gaussian_fit: this.gaussianFitResult
      };

      const jsonStr = JSON.stringify(payload, null, 2);
      this._downloadFile(jsonStr, `${this.activeSpectrum.id || 'spectrum'}_hline.json`, 'application/json');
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
