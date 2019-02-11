"""Ventana principal de h-line-workbench. / Main window for h-line-workbench."""

import sys
from pathlib import Path
from PySide6.QtWidgets import (
    QMainWindow, QWidget, QVBoxLayout, QHBoxLayout, 
    QPushButton, QLabel, QFileDialog, QDockWidget,
    QFormLayout, QComboBox, QCheckBox, QMessageBox,
    QTabWidget
)
from PySide6.QtCore import Qt
import pyqtgraph as pg
import numpy as np

from hline_workbench.core.io import read_spectrum
from hline_workbench.core.spectrum import HI_REST_FREQUENCY
from hline_workbench.core.baseline import apply_baseline
from hline_workbench.core.measurements import measure_line
from hline_workbench.ui.waterfall_plot import WaterfallWidget, SweepWidget

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("h-line-workbench — Espectroscopía H I 21 cm / 21 cm H I Spectroscopy")
        self.resize(1000, 600)
        
        self.spectra_list = []
        self.spectrum = None
        self.raw_spectrum = None
        
        self.is_baseline_active = False
        
        # Tabs
        self.tabs = QTabWidget()
        self.setCentralWidget(self.tabs)
        
        self.tab_spectrum = QWidget()
        self.layout = QVBoxLayout(self.tab_spectrum)
        self.tabs.addTab(self.tab_spectrum, "Espectro / Spectrum")
        
        self.waterfall_widget = WaterfallWidget()
        self.tabs.addTab(self.waterfall_widget, "Cascada / Waterfall")
        
        self.sweep_widget = SweepWidget()
        self.tabs.addTab(self.sweep_widget, "Barrido galáctico / Galactic Sweep")
        
        # Toolbar (simple buttons in a layout for now)
        self.toolbar_layout = QHBoxLayout()
        self.btn_open = QPushButton("Abrir… / Open...")
        self.btn_open.clicked.connect(self.open_file)
        
        self.btn_toggle_units = QPushButton("MHz ↔ km/s")
        self.btn_toggle_units.clicked.connect(self.toggle_units)
        self.btn_toggle_units.setEnabled(False)
        
        self.btn_baseline = QPushButton("Línea base: No / Baseline: Off")
        self.btn_baseline.clicked.connect(self.toggle_baseline)
        self.btn_baseline.setEnabled(False)
        
        self.toolbar_layout.addWidget(self.btn_open)
        self.toolbar_layout.addWidget(self.btn_toggle_units)
        self.toolbar_layout.addWidget(self.btn_baseline)
        self.toolbar_layout.addStretch()
        
        self.layout.addLayout(self.toolbar_layout)
        
        # Plot
        self.plot_widget = pg.PlotWidget()
        self.plot_widget.setBackground('k')
        self.plot_widget.showGrid(x=True, y=True, alpha=0.3)
        self.layout.addWidget(self.plot_widget)
        
        self.curve = self.plot_widget.plot(pen='y')
        
        # Cursor and vline
        self.vLine = pg.InfiniteLine(angle=90, movable=False)
        self.hLine = pg.InfiniteLine(angle=0, movable=False)
        self.plot_widget.addItem(self.vLine, ignoreBounds=True)
        self.plot_widget.addItem(self.hLine, ignoreBounds=True)
        
        self.proxy = pg.SignalProxy(self.plot_widget.scene().sigMouseMoved, rateLimit=60, slot=self.mouseMoved)
        
        # Status bar
        self.statusBar().showMessage("Listo. Arrastrá un archivo CSV/FITS. / Ready. Drag and drop a CSV/FITS file.")
        
        # Inspector Dock
        self.setup_inspector()
        
        # Drag and drop
        self.setAcceptDrops(True)
        
        # Region selection for baseline/measurements
        self.region = pg.LinearRegionItem()
        self.region.setZValue(10)
        self.region.sigRegionChangeFinished.connect(self.region_changed)
        self.plot_widget.addItem(self.region)
        self.region.hide()

    def setup_inspector(self):
        self.dock = QDockWidget("Inspector / Inspector", self)
        self.dock.setAllowedAreas(Qt.LeftDockWidgetArea | Qt.RightDockWidgetArea)
        
        widget = QWidget()
        layout = QFormLayout(widget)
        
        self.lbl_filename = QLabel("-")
        self.lbl_points = QLabel("-")
        self.lbl_mode = QLabel("-")
        self.lbl_cw = QLabel("-")
        
        layout.addRow("Archivo / File:", self.lbl_filename)
        layout.addRow("Puntos / Points:", self.lbl_points)
        layout.addRow("Eje / Axis:", self.lbl_mode)
        layout.addRow("Resolución / Resolution:", self.lbl_cw)
        
        self.dock.setWidget(widget)
        self.addDockWidget(Qt.RightDockWidgetArea, self.dock)

    def dragEnterEvent(self, event):
        if event.mimeData().hasUrls():
            event.accept()
        else:
            event.ignore()

    def dropEvent(self, event):
        urls = event.mimeData().urls()
        if urls:
            filepath = urls[0].toLocalFile()
            self.load_spectrum(filepath)
            
    def open_file(self):
        filepath, _ = QFileDialog.getOpenFileName(self, "Abrir espectro / Open Spectrum", "", "Archivos de datos / Data Files (*.csv *.txt *.tsv *.fits);;Todos / All Files (*)")
        if filepath:
            self.load_spectrum(filepath)
            
    def load_spectrum(self, filepath):
        try:
            self.raw_spectrum = read_spectrum(filepath)
            self.spectrum = self.raw_spectrum.clone()
            
            self.update_plot()
            self.update_inspector()
            
            self.btn_toggle_units.setEnabled(True)
            self.btn_baseline.setEnabled(True)
            self.statusBar().showMessage(f"Cargado / Loaded: {filepath}")
            
        except Exception as e:
            QMessageBox.critical(self, "Error", str(e))

    def update_plot(self):
        if not self.spectrum:
            return
            
        x = self.spectrum.spectral_axis.value
        y = self.spectrum.intensity
        
        # If axis is descending (like velocity often is in FITS), pyqtgraph handles it, but better to sort for line drawing
        idx = np.argsort(x)
        self.curve.setData(x[idx], y[idx])
        
        unit_str = str(self.spectrum.spectral_axis.unit)
        self.plot_widget.setLabel('bottom', "Eje / Axis", units=unit_str)
        self.plot_widget.setLabel('left', "Intensidad (relativa) / Intensity (relative)")
        
        self.region.hide() # hide region initially

    def update_inspector(self):
        if not self.spectrum:
            return
            
        self.lbl_filename.setText(self.spectrum.metadata.get('filename', '-'))
        self.lbl_points.setText(str(len(self.spectrum.intensity)))
        
        if self.spectrum.is_velocity:
            self.lbl_mode.setText(f"Velocidad / Velocity ({self.spectrum.metadata.get('doppler_convention', 'radio')})")
            cw = self.spectrum.get_channel_width()
            self.lbl_cw.setText(f"{cw.value:.2f} {cw.unit}")
        else:
            self.lbl_mode.setText("Frecuencia / Frequency")
            cw = self.spectrum.get_channel_width()
            self.lbl_cw.setText(f"{cw.value:.2f} {cw.unit}")

    def toggle_units(self):
        if not self.raw_spectrum:
            return
            
        if self.spectrum.is_frequency:
            self.spectrum = self.spectrum.to_velocity()
            # If we had a baseline active, we should theoretically re-apply it on the velocity axis 
            # or map the windows. For v1 simplicity, let's turn off baseline on axis change, or use raw.
            self.is_baseline_active = False
            self.btn_baseline.setText("Línea base: No / Baseline: Off")
        else:
            self.spectrum = self.spectrum.to_frequency()
            self.is_baseline_active = False
            self.btn_baseline.setText("Línea base: No / Baseline: Off")
            
        self.update_plot()
        self.update_inspector()
        self.plot_widget.autoRange()

    def toggle_baseline(self):
        if not self.spectrum:
            return
            
        self.is_baseline_active = not self.is_baseline_active
        
        if self.is_baseline_active:
            # For this quick v1 UI, let's just pick two 10% margins as baseline windows
            x = self.spectrum.spectral_axis.value
            x_min, x_max = np.min(x), np.max(x)
            span = x_max - x_min
            w1 = (x_min, x_min + span*0.1)
            w2 = (x_max - span*0.1, x_max)
            
            try:
                new_spec, bl = apply_baseline(self.spectrum, [w1, w2], order=1, robust=True)
                self.spectrum = new_spec
                self.update_plot()
                self.btn_baseline.setText("Línea base: Sí / Baseline: On")
                self.statusBar().showMessage("Línea base sustraída (márgenes automáticos). / Baseline removed (auto margins).")
            except Exception as e:
                self.is_baseline_active = False
                QMessageBox.warning(self, "Error de línea base / Baseline Error", str(e))
        else:
            # Revert to raw, but keep axis unit
            is_vel = self.spectrum.is_velocity
            self.spectrum = self.raw_spectrum.clone()
            if is_vel:
                self.spectrum = self.spectrum.to_velocity()
            self.update_plot()
            self.btn_baseline.setText("Línea base: No / Baseline: Off")
            self.statusBar().showMessage("Línea base restablecida. / Baseline reverted.")

    def mouseMoved(self, evt):
        pos = evt[0]
        if self.plot_widget.sceneBoundingRect().contains(pos):
            mousePoint = self.plot_widget.plotItem.vb.mapSceneToView(pos)
            self.vLine.setPos(mousePoint.x())
            self.hLine.setPos(mousePoint.y())
            
            if self.spectrum:
                unit = str(self.spectrum.spectral_axis.unit)
                self.statusBar().showMessage(f"X: {mousePoint.x():.3f} {unit}, Y: {mousePoint.y():.3f}")

    def region_changed(self):
        pass # Will implement manual region selection for measurements/baseline
