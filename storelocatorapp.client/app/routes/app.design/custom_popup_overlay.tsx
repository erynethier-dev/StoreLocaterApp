import React, { useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import { PopupContent } from './PopupContent';

export class CustomPopupOverlay {
  private overlay: google.maps.OverlayView | null = null;
  private position: google.maps.LatLng;
  private settings: any;
  private data: any;
  private markerHeight: number;
  private map: google.maps.Map;
  private div: HTMLDivElement | null = null;
  private root: ReactDOM.Root | null = null;
  private isDestroyed: boolean = false;

  constructor(
    position: google.maps.LatLng,
    settings: any,
    data: any,
    markerHeight: number,
    map: google.maps.Map
  ) {
    this.position = position;
    this.settings = settings;
    this.data = data;
    this.markerHeight = markerHeight;
    this.map = map;
    this.createOverlay();
  }

  private createOverlay() {
    const self = this;
    
    class PopupOverlay extends window.google.maps.OverlayView {
      onAdd() {
        self.div = document.createElement('div');
        self.div.style.position = 'absolute';
        self.div.style.cursor = 'auto';
        self.div.style.zIndex = '1000';

        self.div.addEventListener('mousedown', (e) => e.stopPropagation());
        self.div.addEventListener('click', (e) => e.stopPropagation());
        self.div.addEventListener('dblclick', (e) => e.stopPropagation());
        self.div.addEventListener('contextmenu', (e) => e.stopPropagation());
        self.div.addEventListener('wheel', (e) => e.stopPropagation());
        self.div.addEventListener('touchstart', (e) => e.stopPropagation());
        self.div.addEventListener('touchmove', (e) => e.stopPropagation());
        
        const panes = this.getPanes();
        if (panes) {
          panes.floatPane.appendChild(self.div);
        }

        if (self.div) {
          self.root = ReactDOM.createRoot(self.div);
          self.renderContent();
        }
      }

      draw() {
        if (!self.div) return;
        
        const projection = this.getProjection();
        if (!projection) return;
        
        const point = projection.fromLatLngToDivPixel(self.position);
        if (!point) return;

        const popupHeight = 280;
        const popupWidth = 200;
        const offsetY = self.markerHeight + 15;
        self.div.style.left = (point.x - popupWidth / 2) + 'px';
        self.div.style.top = (point.y - offsetY - popupHeight) + 'px';
        self.div.style.display = 'block';

        setTimeout(() => {
          if (!self.div) return;
          
          const mapDiv = this.getMap()?.getDiv();
          if (!mapDiv) return;
          
          const mapBounds = mapDiv.getBoundingClientRect();
          const popupBounds = self.div.getBoundingClientRect();

          if (popupBounds.left < mapBounds.left) {
            self.div.style.left = (point.x - 10) + 'px';
          } else if (popupBounds.right > mapBounds.right) {
            self.div.style.left = (point.x - popupWidth + 10) + 'px';
          }
        }, 0);
      }

      onRemove() {
        self.isDestroyed = true;
        
        if (self.root) {
          try {
            self.root.unmount();
          } catch (error) {
            console.warn('Error unmounting popup root in onRemove:', error);
          }
          self.root = null;
        }
        if (self.div) {
          try {
            if (self.div.parentElement) {
              self.div.parentElement.removeChild(self.div);
            }
          } catch (error) {
            console.warn('Error removing popup div in onRemove:', error);
          }
          self.div = null;
        }
      }
    }
    
    this.overlay = new PopupOverlay();
    this.overlay.setMap(this.map);
  }

  private renderContent() {
    if (!this.root || !this.div || this.isDestroyed) return;

    try {
      const content = (
        <div style={{ position: 'relative' }}>
          <div style={{
            background: this.settings.popup.background_color,
            borderRadius: this.settings.popup.border_radius + 'px',
            boxShadow: this.settings.popup.shadow.enabled ? 
              `${this.settings.popup.shadow.x}px ${this.settings.popup.shadow.y}px ${this.settings.popup.shadow.blur}px ${this.getBoxShadowColor()}` : 
              'none',
            padding: '12px',
            width: '180px',
          }}>
            <PopupContent settings={this.settings} data={this.data} />
          </div>

          <div style={{
            position: 'absolute',
            bottom: '-8px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 0,
            height: 0,
            borderLeft: '8px solid transparent',
            borderRight: '8px solid transparent',
            borderTop: `8px solid ${this.settings.popup.show_border ? this.settings.popup.border_color : this.settings.popup.background_color}`,
          }} />
        </div>
      );

      this.root.render(content);
    } catch (error) {
      console.warn('Error rendering popup content:', error);
    }
  }

  private getBoxShadowColor() {
    const hex = this.settings.popup.shadow.color;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${this.settings.popup.shadow.transparency / 100})`;
  }

  remove() {
    this.isDestroyed = true;
    
    if (this.root) {
      try {
        this.root.unmount();
      } catch (error) {
        console.warn('Error unmounting popup root:', error);
      }
      this.root = null;
    }
    
    if (this.div && this.div.parentElement) {
      try {
        this.div.parentElement.removeChild(this.div);
      } catch (error) {
        console.warn('Error removing popup div:', error);
      }
      this.div = null;
    }
    
    if (this.overlay) {
      this.overlay.setMap(null);
      this.overlay = null;
    }
  }

  updateData(data: any) {
    if (this.isDestroyed) return;
    this.data = data;
    this.renderContent();
  }

  updateSettings(settings: any) {
    if (this.isDestroyed) return;
    this.settings = settings;
    this.renderContent();
  }
}