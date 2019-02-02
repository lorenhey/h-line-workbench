/**
 * H-Line Workbench - Core Scientific & Astrophysical Engine
 * 21 cm Neutral Hydrogen (H I) Spectral Processing
 * Dedicated to the Public Domain under CC0 1.0 Universal.
 */

(function (window) {
  'use strict';

  const CONSTANTS = {
    C_KMS: 299792.458,                     // Speed of light in vacuum [km/s]
    HI_REST_FREQ_MHZ: 1420.405751768,      // H I hyperfine rest frequency [MHz]
    REST_WAVELENGTH_CM: 21.1061140542,     // Rest wavelength [cm]
    KB: 1.380649e-23,                      // Boltzmann constant [J/K]
    MASS_H_KG: 1.6735575e-27,              // Mass of neutral hydrogen atom [kg]
    N_HI_COEFF: 1.8224e18,                 // Optically thin column density factor [cm^-2 / (K km/s)]
    // IAU standard solar motion toward apex (alpha = 18h, delta = +30 deg, B1900):
    V_SOLAR_KMS: 20.0,                     // Solar speed relative to LSR [km/s]
    L_SOLAR_DEG: 56.2,                     // Solar apex galactic longitude [deg]
    B_SOLAR_DEG: 22.8,                     // Solar apex galactic latitude [deg]
    // Galactic rotation reference constants:
    R0_KPC: 8.122,                         // Galactocentric solar radius [kpc]
    THETA0_KMS: 220.0                      // Circular speed at solar circle [km/s]
  };

  class HLineEngine {
    constructor() {
      this.constants = CONSTANTS;
    }

    /**
     * Converts frequency in MHz to radial velocity in km/s.
     * @param {number|number[]} freqMhz
     * @param {'radio'|'optical'|'relativistic'} convention
     */
    frequencyToVelocity(freqMhz, convention = 'radio') {
      const nu0 = CONSTANTS.HI_REST_FREQ_MHZ;
      const c = CONSTANTS.C_KMS;

      const convertOne = (nu) => {
        if (convention === 'optical') {
          return c * (nu0 - nu) / nu;
        }
        if (convention === 'relativistic') {
          const nu0Sq = nu0 * nu0;
          const nuSq = nu * nu;
          return c * (nu0Sq - nuSq) / (nu0Sq + nuSq);
        }
        return c * (nu0 - nu) / nu0;
      };

      return Array.isArray(freqMhz) ? freqMhz.map(convertOne) : convertOne(freqMhz);
    }

    /**
     * Converts radial velocity in km/s to frequency in MHz.
     * @param {number|number[]} velKms
     * @param {'radio'|'optical'|'relativistic'} convention
     */
    velocityToFrequency(velKms, convention = 'radio') {
      const nu0 = CONSTANTS.HI_REST_FREQ_MHZ;
      const c = CONSTANTS.C_KMS;

      const convertOne = (v) => {
        if (convention === 'optical') {
          return nu0 / (1.0 + v / c);
        }
        if (convention === 'relativistic') {
          const beta = v / c;
          return nu0 * Math.sqrt((1.0 - beta) / (1.0 + beta));
        }
        return nu0 * (1.0 - v / c);
      };

      return Array.isArray(velKms) ? velKms.map(convertOne) : convertOne(velKms);
    }

    /**
     * Analytical projection of IAU standard solar motion onto (l, b):
     * v_LSR = v_topo + delta_v_LSR
     * Note: does not include diurnal/orbital Earth velocity without epoch + site.
     */
    computeLsrOffset(lDeg, bDeg) {
      if (!Number.isFinite(lDeg) || !Number.isFinite(bDeg)) return null;
      const deg2rad = Math.PI / 180.0;
      const l = lDeg * deg2rad;
      const b = bDeg * deg2rad;
      const lSol = CONSTANTS.L_SOLAR_DEG * deg2rad;
      const bSol = CONSTANTS.B_SOLAR_DEG * deg2rad;

      const proj = Math.cos(b) * Math.cos(bSol) * Math.cos(l - lSol) + Math.sin(b) * Math.sin(bSol);
      return CONSTANTS.V_SOLAR_KMS * proj;
    }

    /**
     * Fits and subtracts a polynomial baseline of degree deg (0..3).
     * Optionally applies iterative 3-sigma clipping inside line-free windows.
     */
    fitBaseline(x, y, windows, deg = 1, robust = false) {
      const n = x.length;
      if (n === 0) {
        return { subtracted: [], baseline: [], coeffs: [], usedPoints: 0, rmsResidual: 0 };
      }

      const xMinAll = Math.min(...x);
      const xMaxAll = Math.max(...x);
      const spanAll = xMaxAll - xMinAll || 1.0;

      let fitIndices = [];
      for (let i = 0; i < n; i++) {
        const xi = x[i];
        let inWindow = false;
        if (!windows || windows.length === 0) {
          if (xi <= xMinAll + 0.18 * spanAll || xi >= xMaxAll - 0.18 * spanAll) {
            inWindow = true;
          }
        } else {
          for (let w = 0; w < windows.length; w++) {
            const minW = Math.min(windows[w][0], windows[w][1]);
            const maxW = Math.max(windows[w][0], windows[w][1]);
            if (xi >= minW && xi <= maxW) {
              inWindow = true;
              break;
            }
          }
        }
        if (inWindow) fitIndices.push(i);
      }

      if (fitIndices.length <= deg) {
        // Fallback to outer edges if user windows were empty
        fitIndices = [];
        for (let i = 0; i < n; i++) {
          if (x[i] <= xMinAll + 0.18 * spanAll || x[i] >= xMaxAll - 0.18 * spanAll) {
            fitIndices.push(i);
          }
        }
      }

      if (fitIndices.length <= deg) {
        const avg = y.reduce((a, b) => a + b, 0) / n;
        const bl = new Array(n).fill(avg);
        return {
          subtracted: y.map((v) => v - avg),
          baseline: bl,
          coeffs: [avg],
          usedPoints: n,
          rmsResidual: 0
        };
      }

      const fitPoly = (indices) => {
        const m = indices.length;
        let minVal = x[indices[0]];
        let maxVal = x[indices[0]];
        for (let i = 1; i < m; i++) {
          const xv = x[indices[i]];
          if (xv < minVal) minVal = xv;
          if (xv > maxVal) maxVal = xv;
        }
        const xRange = maxVal - minVal || 1.0;
        const k = deg + 1;
        const ata = Array.from({ length: k }, () => new Float64Array(k));
        const aty = new Float64Array(k);

        for (let i = 0; i < m; i++) {
          const idx = indices[i];
          const u = 2.0 * (x[idx] - minVal) / xRange - 1.0;
          const val = y[idx];
          const pows = new Float64Array(k);
          pows[0] = 1.0;
          for (let p = 1; p < k; p++) pows[p] = pows[p - 1] * u;

          for (let r = 0; r < k; r++) {
            aty[r] += pows[r] * val;
            for (let c = 0; c < k; c++) {
              ata[r][c] += pows[r] * pows[c];
            }
          }
        }

        const coeffsNorm = this._solveLinearSystem(ata, aty);
        const evalAt = (xv) => {
          const u = 2.0 * (xv - minVal) / xRange - 1.0;
          let polyVal = 0.0;
          let uPow = 1.0;
          for (let p = 0; p < k; p++) {
            polyVal += coeffsNorm[p] * uPow;
            uPow *= u;
          }
          return polyVal;
        };

        return { coeffsNorm: Array.from(coeffsNorm), evalAt };
      };

      let activeIndices = fitIndices;
      let fit = fitPoly(activeIndices);

      if (robust && activeIndices.length > deg + 4) {
        for (let iter = 0; iter < 3; iter++) {
          const residuals = activeIndices.map((idx) => y[idx] - fit.evalAt(x[idx]));
          const sorted = [...residuals].sort((a, b) => a - b);
          const med = sorted[Math.floor(sorted.length / 2)];
          const absDevs = sorted.map((r) => Math.abs(r - med)).sort((a, b) => a - b);
          const mad = absDevs[Math.floor(absDevs.length / 2)];
          const sigma = 1.4826 * mad;
          if (sigma <= 1e-12) break;

          const kept = activeIndices.filter((idx, k) => Math.abs(residuals[k] - med) <= 3.0 * sigma);
          if (kept.length <= deg + 2 || kept.length === activeIndices.length) break;
          activeIndices = kept;
          fit = fitPoly(activeIndices);
        }
      }

      const baseline = new Array(n);
      const subtracted = new Array(n);
      for (let i = 0; i < n; i++) {
        const bv = fit.evalAt(x[i]);
        baseline[i] = bv;
        subtracted[i] = y[i] - bv;
      }

      let sqSum = 0.0;
      for (let i = 0; i < activeIndices.length; i++) {
        const r = subtracted[activeIndices[i]];
        sqSum += r * r;
      }
      const rmsResidual = activeIndices.length > 0 ? Math.sqrt(sqSum / activeIndices.length) : 0.0;

      return {
        subtracted,
        baseline,
        coeffs: fit.coeffsNorm,
        usedPoints: activeIndices.length,
        rmsResidual
      };
    }

    _solveLinearSystem(A, b) {
      const n = b.length;
      const M = A.map((row, i) => [...row, b[i]]);

      for (let i = 0; i < n; i++) {
        let maxRow = i;
        for (let k = i + 1; k < n; k++) {
          if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) {
            maxRow = k;
          }
        }
        const temp = M[i];
        M[i] = M[maxRow];
        M[maxRow] = temp;

        const pivot = Math.abs(M[i][i]) > 1e-15 ? M[i][i] : 1e-15;
        for (let k = i + 1; k < n; k++) {
          const factor = M[k][i] / pivot;
          for (let j = i; j <= n; j++) {
            M[k][j] -= factor * M[i][j];
          }
        }
      }

      const sol = new Float64Array(n);
      for (let i = n - 1; i >= 0; i--) {
        let sum = M[i][n];
        for (let j = i + 1; j < n; j++) {
          sum -= M[i][j] * sol[j];
        }
        const diag = Math.abs(M[i][i]) > 1e-15 ? M[i][i] : 1e-15;
        sol[i] = sum / diag;
      }
      return sol;
    }

    /**
     * Non-destructive spectral smoothing: 'none', 'boxcar', 'gaussian', 'hanning'.
     */
    smoothSpectrum(y, method = 'none', windowSize = 3) {
      const n = y.length;
      if (method === 'none' || n < 3) return [...y];

      const out = new Float64Array(n);

      if (method === 'hanning') {
        out[0] = 0.75 * y[0] + 0.25 * y[1];
        for (let i = 1; i < n - 1; i++) {
          out[i] = 0.25 * y[i - 1] + 0.5 * y[i] + 0.25 * y[i + 1];
        }
        out[n - 1] = 0.25 * y[n - 2] + 0.75 * y[n - 1];
        return Array.from(out);
      }

      if (windowSize <= 1) return [...y];

      if (method === 'boxcar') {
        const half = Math.floor(windowSize / 2);
        for (let i = 0; i < n; i++) {
          let sum = 0.0;
          let count = 0;
          for (let j = Math.max(0, i - half); j <= Math.min(n - 1, i + half); j++) {
            sum += y[j];
            count++;
          }
          out[i] = sum / count;
        }
        return Array.from(out);
      }

      // Gaussian smoothing: windowSize acts as FWHM-like or sigma in channels (sigma = windowSize / 2.35482, min 0.5)
      const sigma = Math.max(0.5, windowSize / 2.35482);
      const radius = Math.ceil(3 * sigma);
      const kernel = [];
      let kSum = 0.0;
      for (let i = -radius; i <= radius; i++) {
        const g = Math.exp(-0.5 * (i * i) / (sigma * sigma));
        kernel.push(g);
        kSum += g;
      }
      for (let k = 0; k < kernel.length; k++) kernel[k] /= kSum;

      for (let i = 0; i < n; i++) {
        let sum = 0.0;
        let wSum = 0.0;
        for (let k = -radius; k <= radius; k++) {
          const idx = i + k;
          if (idx >= 0 && idx < n) {
            const w = kernel[k + radius];
            sum += y[idx] * w;
            wSum += w;
          }
        }
        out[i] = sum / (wSum || 1.0);
      }
      return Array.from(out);
    }

    /**
     * Measures spectral parameters inside [startV, endV] (in km/s).
     * Column densities N_HI are computed only when isCalibratedK is true.
     */
    measureLine(vAxis, y, startV, endV, tSpinK = null, tBgK = 2.73, isCalibratedK = true, baselineWindows = null) {
      const minV = Math.min(startV, endV);
      const maxV = Math.max(startV, endV);

      const indices = [];
      for (let i = 0; i < vAxis.length; i++) {
        if (vAxis[i] >= minV && vAxis[i] <= maxV) {
          indices.push(i);
        }
      }

      if (indices.length < 2) {
        return {
          valid: false,
          error: 'Región sin canales suficientes'
        };
      }

      indices.sort((a, b) => vAxis[a] - vAxis[b]);
      const selX = indices.map((i) => vAxis[i]);
      const selY = indices.map((i) => y[i]);
      const m = selX.length;

      let peakIdx = 0;
      let peakVal = selY[0];
      for (let i = 1; i < m; i++) {
        if (selY[i] > peakVal) {
          peakVal = selY[i];
          peakIdx = i;
        }
      }
      const peakX = selX[peakIdx];

      // Trapezoidal area integral: int I dv
      let area = 0.0;
      for (let i = 0; i < m - 1; i++) {
        const dx = selX[i + 1] - selX[i];
        area += 0.5 * (selY[i] + selY[i + 1]) * dx;
      }

      // Intensity-weighted centroid over positive channels
      let mom1 = 0.0;
      let posArea = 0.0;
      for (let i = 0; i < m - 1; i++) {
        const dx = selX[i + 1] - selX[i];
        const y0 = Math.max(0.0, selY[i]);
        const y1 = Math.max(0.0, selY[i + 1]);
        const xMid = 0.5 * (selX[i] + selX[i + 1]);
        const subArea = 0.5 * (y0 + y1) * dx;
        posArea += subArea;
        mom1 += xMid * subArea;
      }
      const centroid = posArea > 0 ? mom1 / posArea : peakX;

      // Second central moment -> velocity dispersion sigma_v
      let mom2 = 0.0;
      for (let i = 0; i < m - 1; i++) {
        const dx = selX[i + 1] - selX[i];
        const y0 = Math.max(0.0, selY[i]);
        const y1 = Math.max(0.0, selY[i + 1]);
        const xMid = 0.5 * (selX[i] + selX[i + 1]);
        const subArea = 0.5 * (y0 + y1) * dx;
        mom2 += Math.pow(xMid - centroid, 2) * subArea;
      }
      const sigmaV = posArea > 0 ? Math.sqrt(mom2 / posArea) : 0.0;

      // FWHM (W50): outermost half-max crossings around peak
      const halfMax = peakVal * 0.5;
      let vLeft = selX[0];
      let vRight = selX[m - 1];

      for (let i = peakIdx; i > 0; i--) {
        if (selY[i] >= halfMax && selY[i - 1] < halfMax) {
          const frac = (halfMax - selY[i - 1]) / ((selY[i] - selY[i - 1]) || 1e-9);
          vLeft = selX[i - 1] + frac * (selX[i] - selX[i - 1]);
          break;
        }
      }
      for (let i = peakIdx; i < m - 1; i++) {
        if (selY[i] >= halfMax && selY[i + 1] < halfMax) {
          const frac = (halfMax - selY[i]) / ((selY[i + 1] - selY[i]) || 1e-9);
          vRight = selX[i] + frac * (selX[i + 1] - selX[i]);
          break;
        }
      }
      const fwhm = Math.abs(vRight - vLeft);

      // Estimate RMS outside ROI (preferring baseline windows if provided)
      const noiseSamples = [];
      if (baselineWindows && baselineWindows.length > 0) {
        for (let i = 0; i < vAxis.length; i++) {
          const xv = vAxis[i];
          for (let w = 0; w < baselineWindows.length; w++) {
            const w0 = Math.min(baselineWindows[w][0], baselineWindows[w][1]);
            const w1 = Math.max(baselineWindows[w][0], baselineWindows[w][1]);
            if (xv >= w0 && xv <= w1) {
              noiseSamples.push(y[i]);
              break;
            }
          }
        }
      }
      if (noiseSamples.length < 5) {
        for (let i = 0; i < vAxis.length; i++) {
          if (vAxis[i] < minV || vAxis[i] > maxV) noiseSamples.push(y[i]);
        }
      }

      let rmsNoise = null;
      let snr = null;
      if (noiseSamples.length >= 3) {
        const mean = noiseSamples.reduce((a, b) => a + b, 0) / noiseSamples.length;
        const variance = noiseSamples.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (noiseSamples.length - 1);
        rmsNoise = Math.sqrt(variance);
        if (rmsNoise > 1e-12) {
          snr = peakVal / rmsNoise;
        }
      }

      // Kinetic temperature upper limit: T_k <= (m_H * sigma_v^2) / k_B
      const sigmaMs = sigmaV * 1000.0;
      const tKineticMax = (CONSTANTS.MASS_H_KG * sigmaMs * sigmaMs) / CONSTANTS.KB;

      // Column densities require calibrated brightness temperature T_B [K]
      let nHiThin = null;
      let nHiThick = null;
      let opticalDepthSaturated = false;

      if (isCalibratedK) {
        nHiThin = CONSTANTS.N_HI_COEFF * Math.max(0.0, area);
        if (Number.isFinite(tSpinK) && tSpinK > tBgK) {
          const denom = tSpinK - tBgK;
          let tauIntegral = 0.0;
          for (let i = 0; i < m - 1; i++) {
            const dx = selX[i + 1] - selX[i];
            if (selY[i] >= denom || selY[i + 1] >= denom) {
              opticalDepthSaturated = true;
            }
            const ratio0 = Math.min(0.995, Math.max(0.0, selY[i] / denom));
            const ratio1 = Math.min(0.995, Math.max(0.0, selY[i + 1] / denom));
            const tau0 = -Math.log(1.0 - ratio0);
            const tau1 = -Math.log(1.0 - ratio1);
            tauIntegral += 0.5 * (tau0 + tau1) * dx;
          }
          nHiThick = CONSTANTS.N_HI_COEFF * tSpinK * tauIntegral;
        }
      }

      return {
        valid: true,
        nChannels: m,
        peakIntensity: peakVal,
        peakVelocity: peakX,
        centroidVelocity: centroid,
        area,
        fwhm,
        vLeft,
        vRight,
        sigmaV,
        rmsNoise,
        snr,
        tKineticMax,
        isCalibratedK,
        nHiThin,
        nHiThick,
        tSpinK,
        opticalDepthSaturated
      };
    }

    /**
     * Tangent Point Method for inner Milky Way rotation (Quadrant I: 0 < l < 90 deg).
     */
    calculateTangentPoint(lDeg, vLsrMax, r0 = CONSTANTS.R0_KPC, theta0 = CONSTANTS.THETA0_KMS) {
      const inQuadrantI = Number.isFinite(lDeg) && lDeg > 0 && lDeg < 90;
      const lRad = (lDeg * Math.PI) / 180.0;
      const sinL = Math.sin(lRad);

      const rTan = r0 * Math.abs(sinL);
      const thetaOrbital = vLsrMax + theta0 * sinL;
      const thetaKepler = theta0 * Math.sqrt(r0 / Math.max(rTan, 0.1));
      const thetaFlat = theta0;

      return {
        valid: inQuadrantI,
        lDeg,
        vLsrMax,
        rTanKpc: rTan,
        thetaOrbitalKms: thetaOrbital,
        thetaKeplerKms: thetaKepler,
        thetaFlatKms: thetaFlat,
        r0Kpc: r0,
        theta0Kms: theta0
      };
    }

    /**
     * Multi-component Gaussian decomposition:
     * T(v) = sum_i A_i exp(-(v - v0_i)^2 / (2 sigma_i^2))
     */
    fitGaussians(x, y, nComponents = 3) {
      const n = x.length;
      if (n < 5) {
        return { components: [], totalModel: [], componentCurves: [], reducedChi2: NaN };
      }

      const residual = [...y];
      const globalMax = Math.max(...y);
      const minAmpThreshold = Math.max(1e-6, globalMax * 0.03);
      const xSpan = Math.abs(x[n - 1] - x[0]) || 1.0;
      const dxAvg = xSpan / (n - 1);
      const components = [];

      for (let c = 0; c < nComponents; c++) {
        let maxIdx = 0;
        let maxVal = -Infinity;
        for (let i = 0; i < n; i++) {
          if (residual[i] > maxVal) {
            maxVal = residual[i];
            maxIdx = i;
          }
        }
        if (maxVal <= minAmpThreshold) break;

        const v0 = x[maxIdx];
        const amp = maxVal;
        const half = amp * 0.5;
        let leftIdx = maxIdx;
        let rightIdx = maxIdx;
        while (leftIdx > 0 && residual[leftIdx] > half) leftIdx--;
        while (rightIdx < n - 1 && residual[rightIdx] > half) rightIdx++;

        const fwhmEst = Math.max(dxAvg * 2.5, Math.abs(x[rightIdx] - x[leftIdx]));
        const sigmaEst = Math.max(dxAvg * 1.2, fwhmEst / 2.35482);

        components.push({
          amplitude: amp,
          centroid: v0,
          sigma: sigmaEst,
          fwhm: sigmaEst * 2.35482
        });

        for (let i = 0; i < n; i++) {
          residual[i] -= amp * Math.exp(-0.5 * Math.pow((x[i] - v0) / sigmaEst, 2));
        }
      }

      const refined = this._refineGaussians(x, y, components, dxAvg, globalMax);

      const model = new Float64Array(n);
      const curves = refined.map((comp) => {
        const cCurve = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          const val = comp.amplitude * Math.exp(-0.5 * Math.pow((x[i] - comp.centroid) / comp.sigma, 2));
          cCurve[i] = val;
          model[i] += val;
        }
        return Array.from(cCurve);
      });

      let sse = 0.0;
      for (let i = 0; i < n; i++) {
        sse += Math.pow(y[i] - model[i], 2);
      }
      const dof = Math.max(1, n - 3 * refined.length);
      const reducedChi2 = sse / dof;

      refined.forEach((comp) => {
        const sigMs = comp.sigma * 1000.0;
        comp.tKineticMax = (CONSTANTS.MASS_H_KG * sigMs * sigMs) / CONSTANTS.KB;
      });

      return {
        components: refined,
        totalModel: Array.from(model),
        componentCurves: curves,
        reducedChi2
      };
    }

    _refineGaussians(x, y, initialComps, dxAvg, yScale, iterations = 35) {
      const comps = initialComps.map((c) => ({ ...c }));
      const n = x.length;
      const k = comps.length;
      if (k === 0) return comps;

      const scaleY = Math.max(1e-9, yScale);
      const computeSSE = (cand) => {
        let sse = 0.0;
        for (let i = 0; i < n; i++) {
          let m = 0.0;
          for (let j = 0; j < k; j++) {
            const u = (x[i] - cand[j].centroid) / cand[j].sigma;
            m += cand[j].amplitude * Math.exp(-0.5 * u * u);
          }
          const d = m - y[i];
          sse += d * d;
        }
        return sse;
      };

      let currentSSE = computeSSE(comps);
      let lr = 0.15;

      for (let iter = 0; iter < iterations; iter++) {
        const next = comps.map((c) => ({ ...c }));

        for (let c = 0; c < k; c++) {
          let gradA = 0.0;
          let gradV0 = 0.0;
          let gradSig = 0.0;

          for (let i = 0; i < n; i++) {
            let modelVal = 0.0;
            for (let j = 0; j < k; j++) {
              const uj = (x[i] - comps[j].centroid) / comps[j].sigma;
              modelVal += comps[j].amplitude * Math.exp(-0.5 * uj * uj);
            }
            const diff = modelVal - y[i];
            const comp = comps[c];
            const u = (x[i] - comp.centroid) / comp.sigma;
            const expPart = Math.exp(-0.5 * u * u);

            gradA += diff * expPart;
            gradV0 += diff * (comp.amplitude * expPart * (u / comp.sigma));
            gradSig += diff * (comp.amplitude * expPart * (u * u / comp.sigma));
          }

          next[c].amplitude = Math.max(scaleY * 0.005, comps[c].amplitude - (lr * gradA) / n);
          next[c].centroid = comps[c].centroid - (lr * (comps[c].sigma / scaleY) * gradV0) / n;
          next[c].sigma = Math.max(dxAvg * 1.1, comps[c].sigma - (lr * (comps[c].sigma / scaleY) * gradSig) / n);
          next[c].fwhm = next[c].sigma * 2.35482;
        }

        const candSSE = computeSSE(next);
        if (candSSE < currentSSE) {
          for (let c = 0; c < k; c++) comps[c] = next[c];
          currentSSE = candSSE;
          lr = Math.min(0.4, lr * 1.05);
        } else {
          lr *= 0.5;
          if (lr < 1e-4) break;
        }
      }

      comps.sort((a, b) => a.centroid - b.centroid);
      return comps;
    }
  }

  window.HLineEngine = HLineEngine;
})(window);
