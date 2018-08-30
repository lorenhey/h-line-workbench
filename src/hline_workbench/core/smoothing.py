import numpy as np
from scipy.ndimage import gaussian_filter1d, uniform_filter1d
from .spectrum import Spectrum

def smooth_spectrum(spectrum: Spectrum, method: str = 'boxcar', window: int = 3) -> Spectrum:
    """
    Aplica suavizado espectral.
    method: 'boxcar' (media móvil), 'gaussian'
    window: ancho de la ventana o sigma (en canales)
    """
    if window <= 1:
        return spectrum.clone()
        
    y = spectrum.intensity
    
    if method == 'boxcar':
        y_smooth = uniform_filter1d(y, size=window)
    elif method == 'gaussian':
        y_smooth = gaussian_filter1d(y, sigma=window)
    else:
        raise ValueError(f"Método de suavizado no soportado: {method}")
        
    new_spec = spectrum.clone()
    new_spec.intensity = y_smooth
    new_spec.add_history(f"smoothing applied: {method}, window={window}")
    new_spec.metadata['smoothed'] = True
    
    return new_spec
