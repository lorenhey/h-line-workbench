/**
 * H-Line Workbench - Scientific 2D Canvas Plotter (Spectrum & Galactic Rotation)
 * Classic monochrome light/dark observatory styling with crisp axes, inward ticks,
 * stepped channel trace, nice tick intervals, and drag-to-select ROI.
 * Dedicated to the Public Domain under CC0 1.0 Universal.
 */

(function (window) {
  'use strict';

  const THEMES = {
    light: {
      bg: '#ffffff',
      frame: '#111111',
      grid: '#e4e4e4',
      text: '#111111',
      textMuted: '#444444',
      zeroLine: '#8c8c8c',
      restLine: '#555555',
      spectrum: '#000000',
      baseline: '#9b1c1c',
      baselineWindowFill: 'rgba(0, 0, 0, 0.045)',
      baselineWindowBar: '#555555',
      roiFill: 'rgba(0, 51, 128, 0.085)',
      roiStroke: '#003380',
      crosshair: '#555555',
      cursorDot: '#003380',
      cursorDotInner: '#ffffff',
      gaussColors: ['#003380', '#9b1c1c', '#14532d', '#6b2158'],
      gaussTotal: '#444444',
      kepler: '#9b1c1c',
      flatModel: '#111111',
      sunStroke: '#000000',
      sunFill: '#ffffff',
      surveyPoints: '#555555',
      activePoint: '#003380',
      activePointRing: '#ffffff',
      legendBg: '#ffffff',
      legendBorder: '#111111'
    },
    dark: {
      bg: '#000000',
      frame: '#d4d4d4',
      grid: '#222222',
      text: '#f0f0f0',
      textMuted: '#a8a8a8',
      zeroLine: '#555555',
      restLine: '#888888',
      spectrum: '#ffffff',
      baseline: '#e06c65',
      baselineWindowFill: 'rgba(255, 255, 255, 0.065)',
      baselineWindowBar: '#999999',
      roiFill: 'rgba(127, 179, 245, 0.14)',
      roiStroke: '#7fb3f5',
      crosshair: '#888888',
      cursorDot: '#7fb3f5',
      cursorDotInner: '#000000',
      gaussColors: ['#7fb3f5', '#e06c65', '#6fbf8a', '#d094cf'],
      gaussTotal: '#cccccc',
      kepler: '#e06c65',
      flatModel: '#f0f0f0',
      sunStroke: '#f0f0f0',
      sunFill: '#000000',
      surveyPoints: '#999999',
      activePoint: '#7fb3f5',
      activePointRing: '#000000',
      legendBg: '#000000',
      legendBorder: '#777777'
    }
  };

  class HLinePlotter {
    constructor(canvasId, rotationCanvasId, callbacks = {}) {
      this.canvas = document.getElementById(canvasId);
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;

      this.rotCanvas = rotationCanvasId ? document.getElementById(rotationCanvasId) : null;
      this.rotCtx = this.rotCanvas ? this.rotCanvas.getContext('2d') : null;

      this.callbacks = callbacks;
      this.plotBounds = null;
      this.dragState = null;

      this.state = {
        xData: [],
        yData: [],
        xUnit: 'km/s',
        xLabel: 'Velocidad radial LSR [km/s]',
        yLabel: 'Temperatura de brillo T_B [K]',
        yUnit: 'K',
        restRefX: 0.0,
        restRefLabel: 'v = 0',
        baselineData: null,
        subtractedData: null,
        baselineWindows: [],
        gaussianFit: null,
        roi: null,
        cursor: null,
        showBaseline: true,
        showSubtracted: false,
        showGaussians: true
      };

      this._initEvents();
    }

    getTheme() {
      const resolved = document.documentElement.dataset.resolvedTheme === 'dark' ? 'dark' : 'light';
      return THEMES[resolved];
    }

    getGaussianPalette() {
      return this.getTheme().gaussColors;
    }

    _initEvents() {
      if (!this.canvas) return;

      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || !this.plotBounds) return;
        const { x, y } = this._eventToCanvas(e);
        const b = this.plotBounds;
        if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) {
          const dataX = this._pixelToDataX(x);
          this.dragState = { startPixelX: x, currentPixelX: x, startDataX: dataX, currentDataX: dataX };
          this.render();
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.dragState || !this.plotBounds) return;
        const { x } = this._eventToCanvas(e);
        const b = this.plotBounds;
        const clampedX = Math.max(b.left, Math.min(b.right, x));
        this.dragState.currentPixelX = clampedX;
        this.dragState.currentDataX = this._pixelToDataX(clampedX);
        this.render();
      });

      window.addEventListener('mouseup', () => {
        if (!this.dragState) return;
        const drag = this.dragState;
        this.dragState = null;
        if (Math.abs(drag.currentPixelX - drag.startPixelX) >= 6) {
          const x0 = Math.min(drag.startDataX, drag.currentDataX);
          const x1 = Math.max(drag.startDataX, drag.currentDataX);
          if (this.callbacks.onROISelect) {
            this.callbacks.onROISelect(x0, x1);
          }
        } else {
          this.render();
        }
      });

      this.canvas.addEventListener('mousemove', (e) => {
        if (this.dragState) return;
        const { x, y } = this._eventToCanvas(e);
        this._updateCursor(x, y);
      });

      this.canvas.addEventListener('mouseleave', () => {
        if (this.dragState) return;
        this.state.cursor = null;
        if (this.callbacks.onCursorMove) {
          this.callbacks.onCursorMove(null);
        }
        this.render();
      });
    }

    _eventToCanvas(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    _pixelToDataX(px) {
      const b = this.plotBounds;
      const frac = (px - b.left) / (b.right - b.left);
      return b.minX + frac * (b.maxX - b.minX);
    }

    _setupHiDPI(canvas, ctx, fallbackWidth, fallbackHeight) {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const displayWidth = Math.max(200, Math.floor(rect.width || fallbackWidth));
      const displayHeight = Math.max(200, Math.floor(rect.height || fallbackHeight));

      if (canvas.width !== Math.floor(displayWidth * dpr) || canvas.height !== Math.floor(displayHeight * dpr)) {
        canvas.width = Math.floor(displayWidth * dpr);
        canvas.height = Math.floor(displayHeight * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width: displayWidth, height: displayHeight };
    }

    _updateCursor(mouseX, mouseY) {
      if (!this.plotBounds) return;
      const { left, right, top, bottom } = this.plotBounds;
      const xs = this.state.xData;
      const ys = this.state.showSubtracted && this.state.subtractedData ? this.state.subtractedData : this.state.yData;

      if (xs.length >= 2 && mouseX >= left && mouseX <= right && mouseY >= top && mouseY <= bottom) {
        const dataX = this._pixelToDataX(mouseX);
        let nearestIdx = 0;
        let minDiff = Infinity;
        for (let i = 0; i < xs.length; i++) {
          const diff = Math.abs(xs[i] - dataX);
          if (diff < minDiff) {
            minDiff = diff;
            nearestIdx = i;
          }
        }
        this.state.cursor = {
          pixelX: mouseX,
          pixelY: mouseY,
          dataX: xs[nearestIdx],
          dataY: ys[nearestIdx],
          index: nearestIdx
        };
      } else {
        this.state.cursor = null;
      }

      if (this.callbacks.onCursorMove) {
        this.callbacks.onCursorMove(this.state.cursor);
      }
      this.render();
    }

    _niceTicks(min, max, maxTicks = 7) {
      const range = max - min;
      if (!Number.isFinite(range) || range <= 0) return [min];
      const roughStep = range / Math.max(2, maxTicks - 1);
      const pow10 = Math.pow(10, Math.floor(Math.log10(roughStep)));
      const norm = roughStep / pow10;
      let niceNorm;
      if (norm <= 1.2) niceNorm = 1;
      else if (norm <= 2.4) niceNorm = 2;
      else if (norm <= 3.5) niceNorm = 2.5;
      else if (norm <= 6.5) niceNorm = 5;
      else niceNorm = 10;

      const step = niceNorm * pow10;
      const first = Math.ceil((min - step * 1e-6) / step) * step;
      const ticks = [];
      for (let v = first; v <= max + step * 1e-6; v += step) {
        const cleaned = Math.abs(v) < step * 1e-9 ? 0 : v;
        ticks.push(cleaned);
        if (ticks.length > 30) break;
      }
      return { ticks, step };
    }

    _formatTick(value, step, isFreqMhz) {
      if (isFreqMhz) {
        if (step < 0.01) return value.toFixed(4);
        if (step < 0.1) return value.toFixed(3);
        return value.toFixed(2);
      }
      if (step >= 10) return Math.round(value).toString();
      if (step >= 1) return value.toFixed(0);
      if (step >= 0.1) return value.toFixed(1);
      return value.toFixed(2);
    }

    setData(xData, yData, options = {}) {
      this.state.xData = xData;
      this.state.yData = yData;
      if (options.xUnit !== undefined) this.state.xUnit = options.xUnit;
      if (options.xLabel !== undefined) this.state.xLabel = options.xLabel;
      if (options.yLabel !== undefined) this.state.yLabel = options.yLabel;
      if (options.yUnit !== undefined) this.state.yUnit = options.yUnit;
      if (options.restRefX !== undefined) this.state.restRefX = options.restRefX;
      if (options.restRefLabel !== undefined) this.state.restRefLabel = options.restRefLabel;
      this.render();
    }

    setBaseline(baselineData, subtractedData, windows = []) {
      this.state.baselineData = baselineData;
      this.state.subtractedData = subtractedData;
      this.state.baselineWindows = windows;
      this.render();
    }

    setGaussianFit(fitResult) {
      this.state.gaussianFit = fitResult;
      this.render();
    }

    setROI(roi) {
      this.state.roi = roi;
      this.render();
    }

    exportPNG() {
      if (!this.canvas) return null;
      this.render();
      return this.canvas.toDataURL('image/png');
    }

    render() {
      if (!this.canvas || !this.ctx) return;
      const { width, height } = this._setupHiDPI(this.canvas, this.ctx, 900, 440);
      const ctx = this.ctx;
      const pal = this.getTheme();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);

      const xs = this.state.xData;
      const ys = this.state.showSubtracted && this.state.subtractedData ? this.state.subtractedData : this.state.yData;

      if (!xs || xs.length < 2 || !ys || ys.length < 2) {
        ctx.fillStyle = pal.textMuted;
        ctx.font = '14px "Liberation Sans", Helvetica, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(document.documentElement.dataset.lang === 'en' ? 'No observation data loaded' : 'Sin datos de observación cargados', width / 2, height / 2);
        return;
      }

      const padLeft = 68;
      const padRight = 36;
      const padTop = 26;
      const padBottom = 48;

      const plotLeft = padLeft;
      const plotRight = width - padRight;
      const plotTop = padTop;
      const plotBottom = height - padBottom;
      const plotW = plotRight - plotLeft;
      const plotH = plotBottom - plotTop;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (let i = 0; i < xs.length; i++) {
        if (xs[i] < minX) minX = xs[i];
        if (xs[i] > maxX) maxX = xs[i];
        if (ys[i] < minY) minY = ys[i];
        if (ys[i] > maxY) maxY = ys[i];
      }
      if (this.state.showBaseline && !this.state.showSubtracted && this.state.baselineData) {
        for (let i = 0; i < this.state.baselineData.length; i++) {
          if (this.state.baselineData[i] < minY) minY = this.state.baselineData[i];
          if (this.state.baselineData[i] > maxY) maxY = this.state.baselineData[i];
        }
      }

      const ySpan = Math.max(1e-6, maxY - minY);
      const yPadTop = ySpan * 0.12;
      const yPadBottom = ySpan * 0.08;
      maxY = maxY + yPadTop;
      minY = Math.min(0, minY - yPadBottom);
      if (minY > 0 && minY < ySpan * 0.25) minY = 0;

      this.plotBounds = { left: plotLeft, right: plotRight, top: plotTop, bottom: plotBottom, minX, maxX, minY, maxY };

      const scaleX = (x) => plotLeft + ((x - minX) / (maxX - minX)) * plotW;
      const scaleY = (y) => plotBottom - ((y - minY) / (maxY - minY)) * plotH;

      // 1. Grid & axes labels
      this._drawSpectrumAxes(ctx, pal, plotLeft, plotRight, plotTop, plotBottom, minX, maxX, minY, maxY, scaleX, scaleY);

      // Clip inside plot box for data layers
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotLeft, plotTop, plotW, plotH);
      ctx.clip();

      // 2. Baseline windows shading
      if (this.state.showBaseline && this.state.baselineWindows && this.state.baselineWindows.length > 0) {
        this.state.baselineWindows.forEach((win) => {
          const x0 = scaleX(Math.min(win[0], win[1]));
          const x1 = scaleX(Math.max(win[0], win[1]));
          const rx0 = Math.max(plotLeft, Math.min(plotRight, x0));
          const rx1 = Math.max(plotLeft, Math.min(plotRight, x1));
          if (rx1 > rx0) {
            ctx.fillStyle = pal.baselineWindowFill;
            ctx.fillRect(rx0, plotTop, rx1 - rx0, plotH);
            ctx.fillStyle = pal.baselineWindowBar;
            ctx.fillRect(rx0, plotBottom - 4, rx1 - rx0, 4);
          }
        });
      }

      // 3. ROI shading (active or live drag preview)
      const activeRoi = this.dragState
        ? [Math.min(this.dragState.startDataX, this.dragState.currentDataX), Math.max(this.dragState.startDataX, this.dragState.currentDataX)]
        : this.state.roi;

      if (activeRoi) {
        const rx0 = Math.max(plotLeft, Math.min(plotRight, scaleX(Math.min(activeRoi[0], activeRoi[1]))));
        const rx1 = Math.max(plotLeft, Math.min(plotRight, scaleX(Math.max(activeRoi[0], activeRoi[1]))));
        if (rx1 > rx0) {
          ctx.fillStyle = pal.roiFill;
          ctx.fillRect(rx0, plotTop, rx1 - rx0, plotH);

          ctx.strokeStyle = pal.roiStroke;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(Math.round(rx0) + 0.5, plotTop);
          ctx.lineTo(Math.round(rx0) + 0.5, plotBottom);
          ctx.moveTo(Math.round(rx1) + 0.5, plotTop);
          ctx.lineTo(Math.round(rx1) + 0.5, plotBottom);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 4. Zero intensity reference line
      if (minY < 0 && maxY > 0) {
        const y0 = Math.round(scaleY(0)) + 0.5;
        ctx.strokeStyle = pal.zeroLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plotLeft, y0);
        ctx.lineTo(plotRight, y0);
        ctx.stroke();
      }

      // 5. H I rest line reference (v = 0 km/s or nu_0)
      if (Number.isFinite(this.state.restRefX) && this.state.restRefX >= minX && this.state.restRefX <= maxX) {
        const rx = Math.round(scaleX(this.state.restRefX)) + 0.5;
        ctx.strokeStyle = pal.restLine;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(rx, plotTop);
        ctx.lineTo(rx, plotBottom);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = pal.textMuted;
        ctx.font = '11px "Liberation Mono", "DejaVu Sans Mono", "Courier New", monospace';
        ctx.textAlign = rx > plotRight - 60 ? 'right' : 'left';
        ctx.fillText(this.state.restRefLabel || 'ν₀', rx + (rx > plotRight - 60 ? -5 : 5), plotTop + 14);
      }

      // 6. Baseline fit curve (when previewing raw spectrum)
      if (this.state.showBaseline && !this.state.showSubtracted && this.state.baselineData) {
        ctx.strokeStyle = pal.baseline;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        for (let i = 0; i < xs.length; i++) {
          const px = scaleX(xs[i]);
          const py = scaleY(this.state.baselineData[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 7. Main spectrum stepped channel histogram
      const order = xs[0] <= xs[xs.length - 1]
        ? xs.map((_, i) => i)
        : xs.map((_, i) => xs.length - 1 - i);

      ctx.strokeStyle = pal.spectrum;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 0; k < order.length; k++) {
        const i = order[k];
        const px = scaleX(xs[i]);
        const py = scaleY(ys[i]);
        if (k === 0) {
          ctx.moveTo(px, py);
        } else {
          const prevPx = scaleX(xs[order[k - 1]]);
          const midX = 0.5 * (prevPx + px);
          ctx.lineTo(midX, scaleY(ys[order[k - 1]]));
          ctx.lineTo(midX, py);
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // 8. Gaussian decomposition overlay (drawn above trace for visibility)
      if (this.state.showGaussians && this.state.gaussianFit && this.state.gaussianFit.componentCurves) {
        const colors = pal.gaussColors;
        this.state.gaussianFit.componentCurves.forEach((curve, idx) => {
          ctx.strokeStyle = colors[idx % colors.length];
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let i = 0; i < xs.length; i++) {
            const px = scaleX(xs[i]);
            const py = scaleY(curve[i]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        });

        if (this.state.gaussianFit.totalModel) {
          ctx.strokeStyle = pal.gaussTotal;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          for (let i = 0; i < xs.length; i++) {
            const px = scaleX(xs[i]);
            const py = scaleY(this.state.gaussianFit.totalModel[i]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 9. Cursor crosshair (readout lives cleanly in status bar below plot)
      if (this.state.cursor && !this.dragState) {
        const c = this.state.cursor;
        const cx = Math.round(scaleX(c.dataX)) + 0.5;
        const cy = Math.round(scaleY(c.dataY)) + 0.5;

        ctx.strokeStyle = pal.crosshair;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(cx, plotTop);
        ctx.lineTo(cx, plotBottom);
        ctx.moveTo(plotLeft, cy);
        ctx.lineTo(plotRight, cy);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = pal.cursorDot;
        ctx.beginPath();
        ctx.arc(scaleX(c.dataX), scaleY(c.dataY), 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = pal.cursorDotInner;
        ctx.beginPath();
        ctx.arc(scaleX(c.dataX), scaleY(c.dataY), 1.8, 0, 2 * Math.PI);
        ctx.fill();
      }

      ctx.restore();

      // 10. Crisp 4-sided scientific frame border on top
      ctx.strokeStyle = pal.frame;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(plotLeft) + 0.5, Math.round(plotTop) + 0.5, Math.round(plotW), Math.round(plotH));
    }

    _drawSpectrumAxes(ctx, pal, left, right, top, bottom, minX, maxX, minY, maxY, scaleX, scaleY) {
      const isFreqMhz = this.state.xUnit === 'MHz';
      const xTickObj = this._niceTicks(minX, maxX, isFreqMhz ? 6 : 8);
      const yTickObj = this._niceTicks(minY, maxY, 6);

      ctx.font = '12px "Liberation Mono", "DejaVu Sans Mono", "Courier New", monospace';

      // X grid + inward ticks + labels
      ctx.textAlign = 'center';
      xTickObj.ticks.forEach((valX) => {
        const px = Math.round(scaleX(valX)) + 0.5;
        if (px < left - 1 || px > right + 1) return;

        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, top);
        ctx.lineTo(px, bottom);
        ctx.stroke();

        ctx.strokeStyle = pal.frame;
        ctx.beginPath();
        ctx.moveTo(px, bottom);
        ctx.lineTo(px, bottom - 5);
        ctx.moveTo(px, top);
        ctx.lineTo(px, top + 5);
        ctx.stroke();

        ctx.fillStyle = pal.text;
        ctx.fillText(this._formatTick(valX, xTickObj.step, isFreqMhz), px, bottom + 17);
      });

      // Y grid + inward ticks + labels
      ctx.textAlign = 'right';
      yTickObj.ticks.forEach((valY) => {
        const py = Math.round(scaleY(valY)) + 0.5;
        if (py < top - 1 || py > bottom + 1) return;

        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, py);
        ctx.lineTo(right, py);
        ctx.stroke();

        ctx.strokeStyle = pal.frame;
        ctx.beginPath();
        ctx.moveTo(left, py);
        ctx.lineTo(left + 5, py);
        ctx.moveTo(right, py);
        ctx.lineTo(right - 5, py);
        ctx.stroke();

        ctx.fillStyle = pal.text;
        ctx.fillText(this._formatTick(valY, yTickObj.step, false), left - 8, py + 4);
      });

      // Axis titles
      ctx.fillStyle = pal.text;
      ctx.font = '13px "Liberation Sans", Helvetica, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.state.xLabel, left + (right - left) / 2, bottom + 38);

      ctx.save();
      ctx.translate(18, top + (bottom - top) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(this.state.yLabel, 0, 0);
      ctx.restore();
    }

    /**
     * Renders the Galactic Rotation Curve: R [kpc] vs Theta(R) [km/s].
     */
    renderRotationCurve(currentPoint, tangentCatalog = []) {
      if (!this.rotCanvas || !this.rotCtx) return;
      const { width, height } = this._setupHiDPI(this.rotCanvas, this.rotCtx, 760, 380);
      const ctx = this.rotCtx;
      const pal = this.getTheme();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);

      const padLeft = 64;
      const padRight = 22;
      const padTop = 22;
      const padBottom = 46;

      const pLeft = padLeft;
      const pRight = width - padRight;
      const pTop = padTop;
      const pBottom = height - padBottom;
      const pW = pRight - pLeft;
      const pH = pBottom - pTop;

      const minR = 0.0;
      const maxR = 16.0;
      const minTheta = 0.0;
      const maxTheta = 340.0;

      const sX = (r) => pLeft + ((r - minR) / (maxR - minR)) * pW;
      const sY = (th) => pBottom - ((th - minTheta) / (maxTheta - minTheta)) * pH;

      // Grid and ticks
      ctx.font = '12px "Liberation Mono", "DejaVu Sans Mono", "Courier New", monospace';
      for (let r = 0; r <= 16; r += 2) {
        const px = Math.round(sX(r)) + 0.5;
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, pTop);
        ctx.lineTo(px, pBottom);
        ctx.stroke();

        ctx.strokeStyle = pal.frame;
        ctx.beginPath();
        ctx.moveTo(px, pBottom);
        ctx.lineTo(px, pBottom - 5);
        ctx.moveTo(px, pTop);
        ctx.lineTo(px, pTop + 5);
        ctx.stroke();

        ctx.fillStyle = pal.text;
        ctx.textAlign = 'center';
        ctx.fillText(r.toString(), px, pBottom + 17);
      }

      for (let th = 0; th <= 300; th += 50) {
        const py = Math.round(sY(th)) + 0.5;
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pLeft, py);
        ctx.lineTo(pRight, py);
        ctx.stroke();

        ctx.strokeStyle = pal.frame;
        ctx.beginPath();
        ctx.moveTo(pLeft, py);
        ctx.lineTo(pLeft + 5, py);
        ctx.moveTo(pRight, py);
        ctx.lineTo(pRight - 5, py);
        ctx.stroke();

        ctx.fillStyle = pal.text;
        ctx.textAlign = 'right';
        ctx.fillText(th.toString(), pLeft - 8, py + 4);
      }

      const isEn = document.documentElement.dataset.lang === 'en';
      // Axis labels
      ctx.fillStyle = pal.text;
      ctx.font = '13px "Liberation Sans", Helvetica, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isEn ? 'Galactocentric radius R [kpc]' : 'Radio galactocéntrico R [kpc]', pLeft + pW / 2, pBottom + 37);

      ctx.save();
      ctx.translate(18, pTop + pH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(isEn ? 'Circular speed Θ(R) [km/s]' : 'Velocidad circular Θ(R) [km/s]', 0, 0);
      ctx.restore();

      const r0 = currentPoint && currentPoint.r0Kpc ? currentPoint.r0Kpc : 8.122;
      const th0 = currentPoint && currentPoint.theta0Kms ? currentPoint.theta0Kms : 220.0;

      ctx.save();
      ctx.beginPath();
      ctx.rect(pLeft, pTop, pW, pH);
      ctx.clip();

      // 1. Keplerian reference curve scaled at (R0, Theta0)
      ctx.strokeStyle = pal.kepler;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      let started = false;
      for (let r = 3.2; r <= maxR; r += 0.15) {
        const thKep = th0 * Math.sqrt(r0 / r);
        const px = sX(r);
        const py = sY(thKep);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Flat rotation curve reference
      ctx.strokeStyle = pal.flatModel;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sX(2.0), sY(th0));
      ctx.lineTo(sX(maxR), sY(th0));
      ctx.stroke();

      // 3. Reference tangent catalog points (inner disk)
      if (tangentCatalog && tangentCatalog.length > 0) {
        ctx.fillStyle = pal.surveyPoints;
        tangentCatalog.forEach((pt) => {
          ctx.fillRect(sX(pt.r) - 2.5, sY(pt.theta) - 2.5, 5, 5);
        });
      }

      // 4. Solar circle (R0, Theta0) astronomical symbol
      const sunX = sX(r0);
      const sunY = sY(th0);
      ctx.fillStyle = pal.sunFill;
      ctx.strokeStyle = pal.sunStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 5.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.sunStroke;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 1.5, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = pal.text;
      ctx.font = '11px "Liberation Mono", "DejaVu Sans Mono", "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isEn ? 'Sun (R₀)' : 'Sol (R₀)', sunX, sunY - 11);

      // 5. Active tangent point
      if (currentPoint && currentPoint.valid && Number.isFinite(currentPoint.rTanKpc)) {
        const curX = sX(currentPoint.rTanKpc);
        const curY = sY(currentPoint.thetaOrbitalKms);
        ctx.fillStyle = pal.activePoint;
        ctx.strokeStyle = pal.activePointRing;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(curX, curY, 6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pal.activePoint;
        ctx.font = 'bold 11px "Liberation Mono", "DejaVu Sans Mono", "Courier New", monospace';
        const alignRight = curX > pRight - 140;
        ctx.textAlign = alignRight ? 'right' : 'left';
        ctx.fillText(`l = ${currentPoint.lDeg.toFixed(1)}°`, curX + (alignRight ? -10 : 10), curY - 7);
      }

      // 6. Square scientific legend box (top-right inside plot)
      const legW = 205;
      const legH = 74;
      const legX = pRight - legW - 10;
      const legY = pTop + 10;

      ctx.fillStyle = pal.legendBg;
      ctx.strokeStyle = pal.legendBorder;
      ctx.lineWidth = 1;
      ctx.fillRect(legX, legY, legW, legH);
      ctx.strokeRect(Math.round(legX) + 0.5, Math.round(legY) + 0.5, legW, legH);

      ctx.font = '11px "Liberation Sans", Helvetica, Arial, sans-serif';
      ctx.textAlign = 'left';

      // Item 1: Flat curve
      ctx.strokeStyle = pal.flatModel;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(legX + 10, legY + 18);
      ctx.lineTo(legX + 28, legY + 18);
      ctx.stroke();
      ctx.fillStyle = pal.text;
      ctx.fillText(isEn ? 'Flat reference (Θ₀ = 220 km/s)' : 'Referencia plana (Θ₀ = 220 km/s)', legX + 34, legY + 22);

      // Item 2: Keplerian
      ctx.strokeStyle = pal.kepler;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(legX + 10, legY + 38);
      ctx.lineTo(legX + 28, legY + 38);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.text;
      ctx.fillText(isEn ? 'Keplerian decline (∝ R⁻¹/²)' : 'Decaimiento kepleriano (∝ R⁻¹/²)', legX + 34, legY + 42);

      // Item 3: Active point
      ctx.fillStyle = pal.activePoint;
      ctx.beginPath();
      ctx.arc(legX + 19, legY + 58, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = pal.text;
      ctx.fillText(isEn ? 'Computed tangent point' : 'Punto tangente calculado', legX + 34, legY + 62);

      ctx.restore();

      // Frame border on top
      ctx.strokeStyle = pal.frame;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(pLeft) + 0.5, Math.round(pTop) + 0.5, Math.round(pW), Math.round(pH));
    }
  }

  window.HLinePlotter = HLinePlotter;
})(window);
