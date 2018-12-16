/**
 * H-Line Workbench - High-Precision Canvas & SVG Astrophysical Plotter
 */

(function (window) {
  'use strict';

  class HLinePlotter {
    constructor(canvasId, rotationCanvasId) {
      this.canvas = document.getElementById(canvasId);
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;

      this.rotCanvas = rotationCanvasId ? document.getElementById(rotationCanvasId) : null;
      this.rotCtx = this.rotCanvas ? this.rotCanvas.getContext('2d') : null;

      this.state = {
        xData: [],
        yData: [],
        xUnit: 'km/s', // 'km/s' or 'MHz'
        xLabel: 'Velocidad Radial LSR [km/s]',
        baselineData: null,
        subtractedData: null,
        gaussianFit: null,
        roi: null, // [xMin, xMax]
        cursor: null, // { x, y }
        audioPlayhead: null, // current velocity
        showBaseline: true,
        showSubtracted: false,
        showGaussians: true
      };

      this._initEvents();
    }

    _initEvents() {
      if (!this.canvas) return;

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        this._updateCursor(mouseX, mouseY);
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.state.cursor = null;
        this.render();
      });
    }

    _setupHiDPI(canvas, ctx) {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const displayWidth = Math.floor(rect.width);
      const displayHeight = Math.floor(rect.height);

      if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
        canvas.width = displayWidth * dpr;
        canvas.height = displayHeight * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width: displayWidth, height: displayHeight };
    }

    _updateCursor(mouseX, mouseY) {
      if (!this.plotBounds) return;
      const { left, right, top, bottom, minX, maxX, minY, maxY } = this.plotBounds;

      if (mouseX >= left && mouseX <= right && mouseY >= top && mouseY <= bottom) {
        const fracX = (mouseX - left) / (right - left);
        const dataX = minX + fracX * (maxX - minX);

        // Find nearest data point
        const xs = this.state.xData;
        const ys = this.state.showSubtracted && this.state.subtractedData ? this.state.subtractedData : this.state.yData;
        let nearestIdx = 0;
        let minDiff = 1e9;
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
      this.render();
    }

    setData(xData, yData, xUnit = 'km/s', xLabel = 'Velocidad Radial LSR [km/s]') {
      this.state.xData = xData;
      this.state.yData = yData;
      this.state.xUnit = xUnit;
      this.state.xLabel = xLabel;
      this.render();
    }

    setBaseline(baselineData, subtractedData) {
      this.state.baselineData = baselineData;
      this.state.subtractedData = subtractedData;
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

    setAudioPlayhead(velocity) {
      this.state.audioPlayhead = velocity;
      this.render();
    }

    render() {
      if (!this.canvas || !this.ctx) return;
      const { width, height } = this._setupHiDPI(this.canvas, this.ctx);
      const ctx = this.ctx;

      // Dark background
      ctx.fillStyle = '#080d1a';
      ctx.fillRect(0, 0, width, height);

      const xs = this.state.xData;
      let ys = this.state.yData;
      if (this.state.showSubtracted && this.state.subtractedData) {
        ys = this.state.subtractedData;
      }

      if (!xs || xs.length < 2 || !ys || ys.length < 2) {
        ctx.fillStyle = '#64748b';
        ctx.font = '14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Sin datos de observación cargados', width / 2, height / 2);
        return;
      }

      // Compute bounds
      const padLeft = 70;
      const padRight = 30;
      const padTop = 30;
      const padBottom = 50;

      const plotLeft = padLeft;
      const plotRight = width - padRight;
      const plotTop = padTop;
      const plotBottom = height - padBottom;
      const plotW = plotRight - plotLeft;
      const plotH = plotBottom - plotTop;

      let minX = xs[0];
      let maxX = xs[xs.length - 1];
      if (minX > maxX) {
        const t = minX; minX = maxX; maxX = t;
      }

      let minY = 0.0;
      let maxY = -1e9;
      for (let i = 0; i < ys.length; i++) {
        if (ys[i] > maxY) maxY = ys[i];
        if (ys[i] < minY) minY = ys[i];
      }
      if (this.state.baselineData && this.state.showBaseline) {
        for (let i = 0; i < this.state.baselineData.length; i++) {
          if (this.state.baselineData[i] > maxY) maxY = this.state.baselineData[i];
        }
      }
      maxY = Math.max(5.0, maxY * 1.15);
      minY = Math.min(-0.5, minY * 1.1);

      this.plotBounds = {
        left: plotLeft,
        right: plotRight,
        top: plotTop,
        bottom: plotBottom,
        minX,
        maxX,
        minY,
        maxY
      };

      const scaleX = (x) => plotLeft + ((x - minX) / (maxX - minX)) * plotW;
      const scaleY = (y) => plotBottom - ((y - minY) / (maxY - minY)) * plotH;

      // 1. Grid lines and ticks
      this._drawGrid(ctx, plotLeft, plotRight, plotTop, plotBottom, minX, maxX, minY, maxY, scaleX, scaleY);

      // 2. ROI shaded region
      if (this.state.roi) {
        const [r0, r1] = this.state.roi;
        const rx0 = Math.max(plotLeft, Math.min(plotRight, scaleX(Math.min(r0, r1))));
        const rx1 = Math.max(plotLeft, Math.min(plotRight, scaleX(Math.max(r0, r1))));
        ctx.fillStyle = 'rgba(6, 182, 212, 0.12)';
        ctx.fillRect(rx0, plotTop, rx1 - rx0, plotH);

        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(rx0, plotTop); ctx.lineTo(rx0, plotBottom);
        ctx.moveTo(rx1, plotTop); ctx.lineTo(rx1, plotBottom);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 3. Baseline overlay (if active and not in subtracted mode)
      if (this.state.showBaseline && !this.state.showSubtracted && this.state.baselineData) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.8;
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

      // 4. Gaussian decomposition components
      if (this.state.showGaussians && this.state.gaussianFit && this.state.gaussianFit.componentCurves) {
        const colors = ['#ec4899', '#a855f7', '#3b82f6', '#10b981'];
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

        // Total fit model (dashed bright white)
        if (this.state.gaussianFit.totalModel) {
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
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

      // 5. Main spectrum curve with gradient fill
      const grad = ctx.createLinearGradient(0, plotTop, 0, plotBottom);
      grad.addColorStop(0, 'rgba(14, 165, 233, 0.35)');
      grad.addColorStop(1, 'rgba(14, 165, 233, 0.0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(scaleX(xs[0]), plotBottom);
      for (let i = 0; i < xs.length; i++) {
        ctx.lineTo(scaleX(xs[i]), scaleY(ys[i]));
      }
      ctx.lineTo(scaleX(xs[xs.length - 1]), plotBottom);
      ctx.closePath();
      ctx.fill();

      // Main line
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let i = 0; i < xs.length; i++) {
        const px = scaleX(xs[i]);
        const py = scaleY(ys[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Zero baseline reference line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(plotLeft, scaleY(0));
      ctx.lineTo(plotRight, scaleY(0));
      ctx.stroke();

      // 6. Audio sweep playhead indicator
      if (this.state.audioPlayhead !== null && this.state.audioPlayhead !== undefined) {
        const playX = scaleX(this.state.audioPlayhead);
        if (playX >= plotLeft && playX <= plotRight) {
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(playX, plotTop);
          ctx.lineTo(playX, plotBottom);
          ctx.stroke();

          // Pulsing playhead orb
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(playX, plotTop + 10, 5, 0, 2 * Math.PI);
          ctx.fill();
        }
      }

      // 7. Cursor Crosshair & Tooltip
      if (this.state.cursor) {
        const c = this.state.cursor;
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.5)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(c.pixelX, plotTop); ctx.lineTo(c.pixelX, plotBottom);
        ctx.moveTo(plotLeft, c.pixelY); ctx.lineTo(plotRight, c.pixelY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Highlight marker
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(scaleX(c.dataX), scaleY(c.dataY), 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // Tooltip box
        const text1 = `${this.state.xUnit === 'km/s' ? 'v' : 'ν'}: ${c.dataX.toFixed(2)} ${this.state.xUnit}`;
        const text2 = `Tb: ${c.dataY.toFixed(2)} K`;
        ctx.font = '12px "JetBrains Mono", monospace';
        const w1 = ctx.measureText(text1).width;
        const w2 = ctx.measureText(text2).width;
        const boxW = Math.max(w1, w2) + 20;
        const boxH = 46;

        let boxX = c.pixelX + 12;
        let boxY = c.pixelY - 25;
        if (boxX + boxW > plotRight) boxX = c.pixelX - boxW - 12;
        if (boxY < plotTop) boxY = plotTop + 10;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'left';
        ctx.fillText(text1, boxX + 10, boxY + 18);
        ctx.fillText(text2, boxX + 10, boxY + 36);
      }
    }

    _drawGrid(ctx, left, right, top, bottom, minX, maxX, minY, maxY, scaleX, scaleY) {
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
      ctx.lineWidth = 1;

      // X ticks
      const nXTicks = 7;
      const stepX = (maxX - minX) / nXTicks;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';

      for (let i = 0; i <= nXTicks; i++) {
        const valX = minX + i * stepX;
        const px = scaleX(valX);
        ctx.beginPath();
        ctx.moveTo(px, top);
        ctx.lineTo(px, bottom);
        ctx.stroke();

        ctx.fillText(valX.toFixed(1), px, bottom + 18);
      }

      // Y ticks
      const nYTicks = 5;
      const stepY = (maxY - minY) / nYTicks;
      ctx.textAlign = 'right';

      for (let i = 0; i <= nYTicks; i++) {
        const valY = minY + i * stepY;
        const py = scaleY(valY);
        ctx.beginPath();
        ctx.moveTo(left, py);
        ctx.lineTo(right, py);
        ctx.stroke();

        ctx.fillText(valY.toFixed(1), left - 8, py + 4);
      }

      // Axis labels
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.state.xLabel, left + (right - left) / 2, bottom + 38);

      ctx.save();
      ctx.translate(left - 48, top + (bottom - top) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('Temperatura de Brillo Tb [K]', 0, 0);
      ctx.restore();
    }

    /**
     * Renders the Galactic Rotation Curve (R vs Theta).
     */
    renderRotationCurve(currentPoint, tangentCatalog = []) {
      if (!this.rotCanvas || !this.rotCtx) return;
      const { width, height } = this._setupHiDPI(this.rotCanvas, this.rotCtx);
      const ctx = this.rotCtx;

      ctx.fillStyle = '#080d1a';
      ctx.fillRect(0, 0, width, height);

      const padLeft = 60;
      const padRight = 30;
      const padTop = 30;
      const padBottom = 45;

      const pLeft = padLeft;
      const pRight = width - padRight;
      const pTop = padTop;
      const pBottom = height - padBottom;
      const pW = pRight - pLeft;
      const pH = pBottom - pTop;

      const minR = 0.0;
      const maxR = 16.0; // kpc
      const minTheta = 0.0;
      const maxTheta = 320.0; // km/s

      const sX = (r) => pLeft + ((r - minR) / (maxR - minR)) * pW;
      const sY = (th) => pBottom - ((th - minTheta) / (maxTheta - minTheta)) * pH;

      // Draw grid
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
      ctx.lineWidth = 1;
      for (let r = 2; r <= 16; r += 2) {
        const x = sX(r);
        ctx.beginPath();
        ctx.moveTo(x, pTop); ctx.lineTo(x, pBottom);
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(r.toString(), x, pBottom + 16);
      }
      for (let th = 50; th <= 300; th += 50) {
        const y = sY(th);
        ctx.beginPath();
        ctx.moveTo(pLeft, y); ctx.lineTo(pRight, y);
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(th.toString(), pLeft - 8, y + 4);
      }

      // Labels
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Radio Galactocéntrico R [kpc]', pLeft + pW / 2, pBottom + 34);

      ctx.save();
      ctx.translate(pLeft - 40, pTop + pH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('Θ(R) [km/s]', 0, 0);
      ctx.restore();

      const r0 = 8.122;
      const th0 = 220.0;

      // 1. Keplerian falloff: Theta = Theta0 * sqrt(R0 / R) for R >= R0
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let r = 3.0; r <= maxR; r += 0.2) {
        const thKep = th0 * Math.sqrt(r0 / r);
        const px = sX(r);
        const py = sY(thKep);
        if (r === 3.0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Flat Dark Matter Halo Model: Theta = Theta0
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(sX(2.0), sY(th0));
      ctx.lineTo(sX(maxR), sY(th0));
      ctx.stroke();

      // Sun position marker (R0, Theta0)
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(sX(r0), sY(th0), 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '10px monospace';
      ctx.fillText('Sol (R₀)', sX(r0), sY(th0) - 10);

      // Tangent catalog survey points
      if (tangentCatalog && tangentCatalog.length > 0) {
        ctx.fillStyle = '#38bdf8';
        tangentCatalog.forEach(pt => {
          ctx.beginPath();
          ctx.arc(sX(pt.r), sY(pt.theta), 4, 0, 2 * Math.PI);
          ctx.fill();
        });
      }

      // Current active point
      if (currentPoint && currentPoint.rTanKpc) {
        const curX = sX(currentPoint.rTanKpc);
        const curY = sY(currentPoint.thetaOrbitalKms);
        ctx.fillStyle = '#ec4899';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(curX, curY, 7, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ec4899';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`Punto Tangente (l=${currentPoint.lDeg}°)`, curX + 10, curY - 5);
      }

      // Legend
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pRight - 190, pTop + 10, 180, 75, 4);
      ctx.fill();
      ctx.stroke();

      // Legend items
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(pRight - 180, pTop + 24, 14, 3);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Modelo Halo Materia Oscura', pRight - 160, pTop + 28);

      ctx.strokeStyle = '#ef4444';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(pRight - 180, pTop + 44); ctx.lineTo(pRight - 166, pTop + 44);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Predicción Kepleriana (sin MO)', pRight - 160, pTop + 48);

      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(pRight - 173, pTop + 64, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Medición H I en Observación', pRight - 160, pTop + 67);
    }
  }

  window.HLinePlotter = HLinePlotter;
})(window);
