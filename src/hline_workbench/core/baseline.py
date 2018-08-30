import numpy as np
from astropy.stats import sigma_clip
from numpy.polynomial import Polynomial
from .spectrum import Spectrum

def apply_baseline(spectrum: Spectrum, windows: list[tuple[float, float]], order: int = 1, robust: bool = False) -> tuple[Spectrum, np.ndarray]:
    """
    Estima y sustrae un baseline polinomial del espectro usando ventanas libres de línea.
    
    windows: Lista de tuplas (start, end) en las unidades actuales del eje espectral.
    order: Orden del polinomio (0=constante, 1=lineal, etc).
    robust: Si es True, aplica sigma clipping para evitar outliers/RFI angosto.
    
    Retorna:
        - Nuevo Spectrum con baseline sustraído.
        - El array del baseline estimado (para visualización).
    """
    x = spectrum.spectral_axis.value
    y = spectrum.intensity
    
    # Crear máscara para las ventanas
    mask = np.zeros_like(x, dtype=bool)
    for start, end in windows:
        # Sort to handle both frequency (often ascending) and velocity (sometimes descending) safely
        s, e = sorted([start, end])
        mask |= (x >= s) & (x <= e)
        
    if not np.any(mask):
        raise ValueError("Las ventanas proporcionadas no contienen datos.")
        
    x_fit = x[mask]
    y_fit = y[mask]
    
    if robust:
        # Aplicar sigma clipping a los datos dentro de las ventanas
        clipped = sigma_clip(y_fit, sigma=3.0, maxiters=5)
        # La máscara de sigma_clip es True para los valores RECHAZADOS.
        # Queremos los valores NO rechazados (~clipped.mask)
        valid = ~clipped.mask
        x_fit = x_fit[valid]
        y_fit = y_fit[valid]
    
    if len(x_fit) <= order:
        raise ValueError("No hay suficientes puntos en las ventanas para el orden del polinomio solicitado.")
        
    # Ajuste polinomial
    poly = Polynomial.fit(x_fit, y_fit, deg=order)
    
    # Evaluar sobre todo el eje
    baseline_eval = poly(x)
    
    # Sustraer
    new_intensity = y - baseline_eval
    
    new_spec = spectrum.clone()
    new_spec.intensity = new_intensity
    new_spec.add_history(f"baseline removed: windows={windows}, order={order}, robust={robust}")
    
    return new_spec, baseline_eval
