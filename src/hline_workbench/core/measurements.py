import numpy as np
from astropy import units as u
from .spectrum import Spectrum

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
    # Be careful with absolute values of diffs, as x might be descending
    dx = np.abs(np.diff(x_line))
    area = np.trapz(y_line, x=np.sort(x_line))
    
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
    
    return {
        'peak_x': peak_x * unit_x,
        'peak_intensity': peak_intensity,
        'centroid': centroid * unit_x,
        'area': area,
        'rms': rms
    }
