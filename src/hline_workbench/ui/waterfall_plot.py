import pyqtgraph as pg
from PySide6.QtWidgets import QWidget, QVBoxLayout, QLabel
import numpy as np

class WaterfallWidget(QWidget):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.layout = QVBoxLayout(self)
        
        self.lbl_info = QLabel("Waterfall View (Time vs Spectral Axis)")
        self.layout.addWidget(self.lbl_info)
        
        self.plot_widget = pg.PlotWidget()
        self.layout.addWidget(self.plot_widget)
        
        self.image_item = pg.ImageItem()
        self.plot_widget.addItem(self.image_item)
        
        # Color map
        colormap = pg.colormap.get('viridis')
        self.image_item.setColorMap(colormap)
        
    def set_data(self, spectra):
        if not spectra:
            return
            
        # Asumimos que los grids están alineados para V1
        n_spectra = len(spectra)
        n_channels = len(spectra[0].intensity)
        
        data_2d = np.zeros((n_spectra, n_channels))
        for i, s in enumerate(spectra):
            data_2d[i, :] = s.intensity
            
        # Orientación de ImageItem es (X, Y), por lo que queremos (Time/Index, Frequency)
        # o (Frequency, Time). Vamos a poner Spectral Axis en X y Time en Y.
        data_2d = data_2d.T
        
        self.image_item.setImage(data_2d)
        
        x_min = np.min(spectra[0].spectral_axis.value)
        x_max = np.max(spectra[0].spectral_axis.value)
        
        # Escalar la imagen al rango de frecuencias
        # setRect(x, y, w, h)
        w = x_max - x_min
        h = n_spectra
        self.image_item.setRect(pg.QtCore.QRectF(x_min, 0, w, h))
        
        self.plot_widget.setLabel('bottom', "Spectral Axis", units=str(spectra[0].spectral_axis.unit))
        self.plot_widget.setLabel('left', "Observation Index (Time)")
        self.plot_widget.autoRange()

class SweepWidget(QWidget):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.layout = QVBoxLayout(self)
        
        self.lbl_info = QLabel("Galactic Sweep (Longitude vs Velocity)")
        self.layout.addWidget(self.lbl_info)
        
        self.plot_widget = pg.PlotWidget()
        self.layout.addWidget(self.plot_widget)
        
        self.image_item = pg.ImageItem()
        self.plot_widget.addItem(self.image_item)
        
        colormap = pg.colormap.get('magma')
        self.image_item.setColorMap(colormap)
        
    def set_data(self, spectra_dict):
        """
        spectra_dict: dict of {longitude_deg: Spectrum}
        """
        if not spectra_dict:
            return
            
        # Sort by longitude
        lons = sorted(spectra_dict.keys())
        first_s = spectra_dict[lons[0]]
        n_channels = len(first_s.intensity)
        
        data_2d = np.zeros((len(lons), n_channels))
        for i, lon in enumerate(lons):
            data_2d[i, :] = spectra_dict[lon].intensity
            
        # (Velocity, Longitude)
        data_2d = data_2d.T
        
        self.image_item.setImage(data_2d)
        
        x_min = np.min(first_s.spectral_axis.value)
        x_max = np.max(first_s.spectral_axis.value)
        
        w = x_max - x_min
        
        # Para que los rectángulos se mapeen a lons:
        y_min = lons[0]
        y_max = lons[-1]
        h = max(y_max - y_min, 1) # if 1 spectra, avoid 0
        
        self.image_item.setRect(pg.QtCore.QRectF(x_min, y_min, w, h))
        
        self.plot_widget.setLabel('bottom', "Velocity", units=str(first_s.spectral_axis.unit))
        self.plot_widget.setLabel('left', "Galactic Longitude (deg)")
        self.plot_widget.autoRange()
