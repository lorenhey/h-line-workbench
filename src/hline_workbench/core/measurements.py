import numpy as np
from astropy import units as u
from .spectrum import Spectrum

def _trapezoid(y, x):
    """Compatibilidad de integración trapezoidal entre numpy antiguo y moderno."""
    if hasattr(np, 'trapezoid'):
        return np.trapezoid(y, x=x)
    return np.trapz(y, x=x)

def measure_line(spectrum: Spectrum, region: tuple[float, float], offline_windows: list[tuple[float, float]] = None) -> dict:
    """
    Realiza mediciones sobre una región de línea específica.
    """
    x = spectrum.spectral_axis.value
    y = spectrum.intensity
    
    start, end = sorted(region)
    mask = (x >= start) & (x <= end)
    
    if not np.any(mask):
        raise ValueError("La región especificada no contiene datos.")
        
    x_line = x[mask]
    y_line = y[mask]
    
    peak_idx = np.argmax(y_line)
    peak_intensity = y_line[peak_idx]
    peak_x = x_line[peak_idx]
    
    # Area (trapezoidal integration)
    area = _trapezoid(y_line, x=np.sort(x_line))
    
    # Centroid: Sum(x * y) / Sum(y) 
    # Only for positive intensities to make sense
    pos_mask = y_line > 0
    if np.any(pos_mask):
        centroid = np.sum(x_line[pos_mask] * y_line[pos_mask]) / np.sum(y_line[pos_mask])
    else:
        centroid = np.nan
        
    rms = np.nan
    if offline_windows:
        rms_mask = np.zeros_like(x, dtype=bool)
        for s, e in offline_windows:
            s, e = sorted([s, e])
            rms_mask |= (x >= s) & (x <= e)
        if np.any(rms_mask):
            rms = np.std(y[rms_mask])
            
    unit_x = spectrum.spectral_axis.unit
    
    # Column density in optically thin approximation: N_HI = 1.8224e18 * integral(T_B * dv) [cm^-2]
    # Valid when spectral axis is in km/s and intensity represents brightness temperature (K).
    col_density_thin = np.nan
    if spectrum.is_velocity:
        col_density_thin = 1.8224e18 * float(area)

    return {
        'peak_x': peak_x * unit_x,
        'peak_intensity': peak_intensity,
        'centroid': centroid * unit_x,
        'area': area,
        'rms': rms,
        'column_density_thin': col_density_thin
    }


def calculate_column_density(spectrum: Spectrum, region: tuple[float, float], t_spin: float = None, t_bg: float = 2.73) -> dict:
    """
    Calcula la densidad de columna de hidrógeno neutro N_HI (cm^-2).
    Si t_spin es None, utiliza la aproximación ópticamente delgada (tau << 1).
    Si se provee t_spin (K), aplica corrección por profundidad óptica:
        tau(v) = -ln(1 - T_B(v) / (T_spin - T_bg))
        N_HI = 1.8224e18 * T_spin * integral(tau(v) dv)
    """
    if not spectrum.is_velocity:
        spec_v = spectrum.to_velocity()
    else:
        spec_v = spectrum
        
    x = spec_v.spectral_axis.value
    y = np.maximum(spec_v.intensity, 0.0) # non-negative
    
    start, end = sorted(region)
    mask = (x >= start) & (x <= end)
    if not np.any(mask):
        raise ValueError("La región especificada no contiene datos.")
        
    x_sel = x[mask]
    y_sel = y[mask]
    
    # Sort by velocity
    sort_idx = np.argsort(x_sel)
    x_sorted = x_sel[sort_idx]
    y_sorted = y_sel[sort_idx]
    
    # Trapezoidal integral: int T_B dv
    integral_tb = _trapezoid(y_sorted, x=x_sorted)
    n_hi_thin = 1.8224e18 * integral_tb
    
    n_hi_thick = np.nan
    if t_spin is not None and t_spin > t_bg:
        denom = t_spin - t_bg
        ratio = np.clip(y_sorted / denom, 0.0, 0.999) # avoid log(0) or negative
        tau = -np.log(1.0 - ratio)
        integral_tau = _trapezoid(tau, x=x_sorted)
        n_hi_thick = 1.8224e18 * t_spin * integral_tau
        
    return {
        'integral_tb_k_kms': integral_tb,
        'column_density_thin_cm2': n_hi_thin,
        'column_density_thick_cm2': n_hi_thick,
        't_spin_k': t_spin
    }


def calculate_galactic_rotation(l_deg: float, v_lsr_max_kms: float, r0_kpc: float = 8.122, theta0_kms: float = 220.0) -> dict:
    """
    Calcula la distancia galactocéntrica y la velocidad de rotación orbital mediante el método del punto tangente.
    Válido para el plano galáctico (|b| ~ 0) en el cuadrante I (0 < l < 90) y IV (270 < l < 360).
    R_min = R_0 * |sin(l)|
    Theta(R_min) = v_lsr_max + Theta_0 * sin(l)
    """
    l_rad = np.radians(l_deg)
    sin_l = np.sin(l_rad)
    
    r_tan = r0_kpc * np.abs(sin_l)
    theta_tan = v_lsr_max_kms + theta0_kms * sin_l
    
    # Keplerian comparison assuming flat at R0: Theta_kep(R) = Theta_0 * sqrt(R0 / R)
    theta_kepler = theta0_kms * np.sqrt(r0_kpc / max(r_tan, 0.01))
    
    return {
        'l_deg': l_deg,
        'r_tan_kpc': r_tan,
        'theta_orbital_kms': theta_tan,
        'theta_kepler_kms': theta_kepler,
        'r0_kpc': r0_kpc,
        'theta0_kms': theta0_kms
    }

