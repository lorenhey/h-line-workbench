import numpy as np
import pandas as pd
from astropy.io import fits
from astropy import units as u
from pathlib import Path
from .spectrum import Spectrum, HI_REST_FREQUENCY

def read_csv(filepath: str | Path) -> Spectrum:
    """
    Intenta autodetectar un CSV/TSV de 2 columnas (frecuencia, intensidad).
    """
    path = Path(filepath)
    # Detect separator
    with open(path, 'r') as f:
        first_line = f.readline()
        if '\t' in first_line:
            sep = '\t'
        elif ',' in first_line:
            sep = ','
        elif ';' in first_line:
            sep = ';'
        else:
            sep = r'\s+'

    try:
        df = pd.read_csv(path, sep=sep, comment='#')
        if len(df.columns) < 2:
            raise ValueError("No se encontraron al menos 2 columnas.")
            
        # Asumimos que si no hay headers numéricos es un header de texto
        # Si pandas lee strings, intentará convertir o lo deja como string.
        df = df.apply(pd.to_numeric, errors='coerce').dropna()
        
        freq = df.iloc[:, 0].values
        intensity = df.iloc[:, 1].values
        
        # heuristic: if freq values are ~1420, it's MHz. If > 1e6, it's Hz.
        if np.mean(freq) > 1e6:
            freq_u = freq * u.Hz
            freq_mhz = freq_u.to(u.MHz)
        else:
            freq_mhz = freq * u.MHz

        return Spectrum(freq_mhz, intensity, metadata={'filename': path.name, 'source_file': str(path)})
        
    except Exception as e:
        raise RuntimeError(f"Error leyendo {path}: {e}")

def read_fits(filepath: str | Path) -> Spectrum:
    """
    Lee un FITS 1D e intenta inferir el eje espectral usando WCS o keywords estándar.
    """
    path = Path(filepath)
    with fits.open(path) as hdul:
        # Buscamos un HDU con datos 1D
        data = None
        header = None
        for hdu in hdul:
            if hdu.data is not None and hdu.data.ndim == 1:
                data = hdu.data
                header = hdu.header
                break
                
        if data is None:
            raise ValueError("No se encontró un espectro 1D en el archivo FITS.")
            
        # Generar eje
        crval = header.get('CRVAL1', 0.0)
        cdelt = header.get('CDELT1', 1.0)
        crpix = header.get('CRPIX1', 1.0)
        cunit = header.get('CUNIT1', 'Hz')
        
        n_pixels = len(data)
        pixels = np.arange(1, n_pixels + 1)
        freq_values = crval + (pixels - crpix) * cdelt
        
        # Asignar unidades
        unit = u.Unit(cunit)
        freq_q = (freq_values * unit).to(u.MHz)
        
        metadata = {'filename': path.name, 'source_file': str(path), 'header': dict(header)}
        
        return Spectrum(freq_q, data, metadata=metadata)

def read_spectrum(filepath: str | Path) -> Spectrum:
    path = Path(filepath)
    if path.suffix.lower() in ['.csv', '.txt', '.tsv', '.dat']:
        return read_csv(path)
    elif path.suffix.lower() in ['.fits', '.fit']:
        return read_fits(path)
    else:
        raise ValueError(f"Formato no soportado para {filepath}")
