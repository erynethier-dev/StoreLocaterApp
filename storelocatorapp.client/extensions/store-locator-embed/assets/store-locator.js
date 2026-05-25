(function() {
  'use strict';

  class StoreLocator {
    constructor(config = {}) {
      this.config = {
        googleMapsApiKey: config.googleMapsApiKey,
        defaultZoom: config.defaultZoom || 12,
        shopDomain: config.shopDomain || Shopify.shop,
        enableSearch: config.enableSearch !== false,
        enableFilters: config.enableFilters !== false,
        containerId: config.containerId || 'h1-store-locator',
        ...config
      };

      this.userLocation = null;
      this.hasMoreLocations = true;
      this.currentOffset = 0;
      this.initialLoad = true;
      this.totalLocationsCount = 0;

      this.map = null;
      this.geocoder = null;
      this.placesService = null;
      this.markers = [];
      this.locations = [];
      this.filteredLocations = [];
      this.selectedLocation = null;
      this.searchedLocation = null;
      this.currentInfoWindow = null;
      this.mapSettings = {};
      this.appUrl = '';

      this.isLoading = false;
      this.isMapLoaded = false;
      this.isGeocodingComplete = false;
      this.isGeocodingInProgress = false;

      this.init = this.init.bind(this);
      this.loadGoogleMaps = this.loadGoogleMaps.bind(this);
      this.initializeMap = this.initializeMap.bind(this);
      this.handleSearch = this.handleSearch.bind(this);
    }

    async init() {
      console.log('Initializing Store Locator...');
      await this.loadGoogleMaps();
    }

    async loadGoogleMaps() {
      if (window.google && window.google.maps) {
        await this.initializeMap();
        return;
      }

      if (window.storeLocatorLoadingMaps) {
        window.addEventListener('google-maps-loaded', async () => {
          await this.initializeMap();
        });
        return;
      }
      if (this.config.googleMapsApiKey == "") {
        const response = await fetch(`/apps/h1-store-locator?mapapi=true&shop=${this.config.shopDomain}`, {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch apikey');
        } else {
          const mapdata = await response.json();
          console.log(mapdata, this.config.googleMapsApiKey, "Status get map api key")
          if(mapdata.mapAPIKey != "" && mapdata.ok) this.config.googleMapsApiKey = mapdata.mapAPIKey;
        }
      }
      if(this.config.googleMapsApiKey=='') this.config.googleMapsApiKey = "AIzaSyBmjzIkjmS4_-NRI1eXb2d9QeakFrd5FnM";
      window.storeLocatorLoadingMaps = true;

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${this.config.googleMapsApiKey}&libraries=places,geometry&callback=initGoogleMapsCallback`;
      script.async = true;
      script.defer = true;

      window.initGoogleMapsCallback = async () => {
        window.storeLocatorLoadingMaps = false;
        window.dispatchEvent(new CustomEvent('google-maps-loaded'));
        await this.initializeMap();
      };

      script.onerror = () => {
        console.error('Failed to load Google Maps');
        this.showError('Failed to load Google Maps. Please check your API key.');
      };

      document.head.appendChild(script);
    }

    async getUserLocation() {
      return new Promise((resolve) => {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              this.userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              };
              resolve(this.userLocation);
            },
            () => {
              this.getUserLocationFromIP().then(resolve);
            }
          );
        } else {
          this.getUserLocationFromIP().then(resolve);
        }
      });
    }

    async getUserLocationFromIP() {
      try {
        const response = await fetch('https://ipapi.co/json/');
        const data = await response.json();
        this.userLocation = {
          lat: data.latitude,
          lng: data.longitude
        };
        return this.userLocation;
      } catch (error) {
        console.warn('Could not get user location:', error);
        this.userLocation = { lat: 39.7392, lng: -104.9903 };
        return this.userLocation;
      }
    }

    async initializeMap() {
      const mapElement = this.getElement('google-map');
      if (!mapElement) {
        console.error('Map element not found');
        return;
      }

      try {
        // Get user location first
        await this.getUserLocation();

        const designerZoom = this.config.mapDesignerSettings?.map?.zoom;
        const finalZoom = designerZoom ? parseInt(designerZoom) : this.config.defaultZoom;

        // Use user location as center, fallback to default if not available
        const mapCenter = this.userLocation || { lat: 39.7392, lng: -104.9903 };

        this.map = new google.maps.Map(mapElement, {
          zoom: finalZoom,
          center: mapCenter,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          zoomControl: true,
          gestureHandling: 'cooperative',
        });

        this.geocoder = new google.maps.Geocoder();

        // No longer using PlacesService directly; we'll fetch Place details as needed
        this.initializeAutocomplete();

        this.map.addListener('click', () => {
          this.closeInfoWindow();
        });

        this.isMapLoaded = true;
        this.hideMapLoading();
        this.loadData();
        this.bindEvents();
        this.viewEvent();

      } catch (error) {
        console.error('Error initializing map:', error);
        this.showError('Failed to initialize map. Please try again later.');
      }
    }

    /**
     * Fetch details for a given placeId using the new Place request
     */
    async fetchPlaceDetails(placeId, fields = ["name", "formatted_address", "geometry"]) {
      if (!this.map) return null;

      const service = new google.maps.places.PlacesService(this.map);

      return new Promise((resolve, reject) => {
        service.getDetails({ placeId, fields }, (place, status) => {
          if (status === google.maps.places.PlacesServiceStatus.OK) {
            resolve(place);
          } else {
            console.error("Place details error:", status);
            reject(status);
          }
        });
      });
    }

    initializeAutocomplete() {
      const searchInput = this.getElement('location-search');
      if (!searchInput) return;

      this.autocomplete = new google.maps.places.Autocomplete(searchInput, {
        types: ['address'],
        componentRestrictions: { country: 'us' },
        fields: ['place_id', 'formatted_address', 'geometry', 'name'], // include place_id to fetch extra fields if needed
      });

      this.autocompleteSelected = false;

      this.autocomplete.addListener('place_changed', async () => {
        const place = this.autocomplete.getPlace();

        if (!place.geometry || !place.geometry.location) {
          console.log("No details available for input: '" + place.name + "'");
          return;
        }

        this.autocompleteSelected = true;

        this.hideSearchError();
        this.showSearchSpinner();

        // Fetch additional Place details using place_id if needed
        const placeDetails = await this.fetchPlaceDetails(place.place_id);

        this.searchedLocation = {
          lat: placeDetails.geometry.location.lat(),
          lng: placeDetails.geometry.location.lng(),
          address: placeDetails.formatted_address,
        };

        this.map.setCenter(placeDetails.geometry.location);

        const designerZoom = this.config.mapDesignerSettings?.map?.zoom;
        const searchZoom = designerZoom ? parseInt(designerZoom) : 12;
        this.map.setZoom(searchZoom);

        this.filterLocationsByDistance();

        this.hideSearchSpinner();

        setTimeout(() => {
          this.autocompleteSelected = false;
        }, 100);
      });
    }

    filterLocationsByDistance() {
      if (!this.searchedLocation) return;

      const rangeFilter = this.getElement('range-filter');
      const maxDistance = rangeFilter ? parseInt(rangeFilter.value) : 25;
      
      const searchCenter = new google.maps.LatLng(
        this.searchedLocation.lat,
        this.searchedLocation.lng
      );

      const filteredByDistance = this.locations.filter(location => {
        if (!location.geocoded) return false;

        const distance = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(location.geocoded.lat, location.geocoded.lng),
          searchCenter
        );

        const distanceInMiles = distance * 0.000621371;
        return distanceInMiles <= maxDistance;
      });

      this.filteredLocations = filteredByDistance.sort((a, b) => {
        const distanceA = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(a.geocoded.lat, a.geocoded.lng),
          searchCenter
        );
        const distanceB = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(b.geocoded.lat, b.geocoded.lng),
          searchCenter
        );
        return distanceA - distanceB;
      });

      this.showSearchInfo();
      this.renderLocationsList();
      this.updateMarkers();

      if (this.filteredLocations.length > 0) {
        this.selectLocation(this.filteredLocations[0]);
        this.centerMapOnLocation(this.filteredLocations[0]);
      }
    }

    async viewEvent() {
      const response = await fetch(`/apps/h1-store-locator?viewd=true&shop=${this.config.shopDomain}`)

      const responseData = await response.json();

      if (responseData?.data?.success) {
        console.log('The view Event has been tracked successfully');
      }
    }

    async handleClickEventTracking() {
      const response = await fetch(`/apps/h1-store-locator?clicked=true&shop=${this.config.shopDomain}`)

      const responseData = await response.json();

      if (responseData?.data?.success) {
        console.log('The click Event has been tracked successfully')
      }
    }

    async loadData() {
      try {
        await this.getUserLocation();
        
        const [locations, settings] = await Promise.all([
          this.fetchLocations(100, 0, this.userLocation, 50),
          this.fetchSettings()
        ]);

        let allLocations = locations.locations || [];
        this.totalLocationsCount = locations.totalCount || allLocations.length;
        this.hasMoreLocations = this.totalLocationsCount > allLocations.length;
        console.log(locations, "locations")
        
        this.locations = allLocations;
        this.currentOffset = allLocations.length;
        this.mapSettings = settings.settings || {};
        this.filteredLocations = [...this.locations];
        this.appUrl = locations.appUrl;
        
        // Set initial searchedLocation to user's location for distance calculations
        this.searchedLocation = this.userLocation;

        this.populateTagFilter();
        this.renderLocationsList();

        this.showGeocodingProgress();

        // Only geocode initial 5-mile locations for faster startup
        await this.geocodeNearbyLocations(50);
        this.hideGeocodingProgress();

        // Force update markers and locations list after geocoding is complete
        this.updateMarkers();
        this.renderLocationsList();

        if (this.userLocation) {
          this.map.setCenter(this.userLocation);
          this.map.setZoom(9);
          
          // Fit map to show user location and nearby locations
          if (this.filteredLocations.length > 0) {
            const bounds = new google.maps.LatLngBounds();
            
            // Include user location in bounds
            bounds.extend(this.userLocation);
            
            // Include all filtered locations in bounds
            this.filteredLocations.forEach(location => {
              if (location.geocoded) {
                bounds.extend(location.geocoded);
              }
            });
            
            // Fit the map to show all points, but don't zoom out too much
            this.map.fitBounds(bounds);
            
            // Ensure minimum zoom level for better visibility
            const listener = google.maps.event.addListener(this.map, 'bounds_changed', () => {
              if (this.map.getZoom() > 15) {
                this.map.setZoom(15);
              } else if (this.map.getZoom() < 10) {
                this.map.setZoom(10);
              }
              google.maps.event.removeListener(listener);
            });
            
            // Select the closest location
            this.selectLocation(this.filteredLocations[0]);
          }
        } else {
          // Fallback if no user location
          if (this.locations.length > 0) {
            this.selectLocation(this.locations[0]);
            this.centerMapOnLocation(this.locations[0]);
          }
        }

        this.updateLoadMoreButton();
        this.initialLoad = false;

      } catch (error) {
        console.error('Error loading data:', error);
        this.showError('Failed to load store locations. Please try again later.');
        this.hideGeocodingProgress();
        this.initialLoad = false;
      }
    }

    centerMapOnLocation(location) {
      if (!location || !location.geocoded) return;

      const designerZoom = this.config.mapDesignerSettings?.map?.zoom;
      const finalZoom = designerZoom ? parseInt(designerZoom) : this.config.defaultZoom;

      this.map.setCenter(location.geocoded);
      this.map.setZoom(finalZoom);
    }

    showGeocodingProgress() {
      const listContainer = this.getElement('locations-list');
      if (listContainer) {
        listContainer.innerHTML = `
          <div class="loading-placeholder">
            <div class="spinner"></div>
            <div class="loading-text">Geocoding locations...</div>
          </div>
        `;
      }
    }

    async geocodeNearbyLocations(radiusInMiles) {
      if (!this.geocoder || this.locations.length === 0 || !this.userLocation) {
        this.isGeocodingComplete = true;
        return;
      }

      console.log(`Geocoding locations within ${radiusInMiles} miles...`);
      this.isGeocodingInProgress = true;

      const userLatLng = new google.maps.LatLng(this.userLocation.lat, this.userLocation.lng);
      const locationsToGeocode = [];

      // First, geocode locations that already have coordinates
      this.locations.forEach(location => {
        if (location.latitude !== null && location.longitude !== null) {
          location.geocoded = {
            lat: parseFloat(location.latitude),
            lng: parseFloat(location.longitude),
            formatted_address: this.buildFormattedAddress(location.address)
          };
        } else {
          locationsToGeocode.push(location);
        }
      });

      // Filter locations within radius using existing coordinates
      const nearbyLocations = this.locations.filter(location => {
        if (!location.geocoded) return true; // Include locations that need geocoding
        
        const distance = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(location.geocoded.lat, location.geocoded.lng),
          userLatLng
        );
        const distanceInMiles = distance * 0.000621371;
        return distanceInMiles <= radiusInMiles;
      });

      // Only geocode locations that don't have coordinates and might be nearby
      const batchSize = 3; // Smaller batch for faster initial load
      for (let i = 0; i < locationsToGeocode.length; i += batchSize) {
        const batch = locationsToGeocode.slice(i, i + batchSize);
        await Promise.all(batch.map(location => this.geocodeLocation(location)));
        
        if (i + batchSize < locationsToGeocode.length) {
          await new Promise(resolve => setTimeout(resolve, 100)); // Shorter delay
        }
      }

      // Update filtered locations to only show nearby ones
      this.filteredLocations = this.locations.filter(location => {
        if (!location.geocoded) return false;
        
        const distance = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(location.geocoded.lat, location.geocoded.lng),
          userLatLng
        );
        const distanceInMiles = distance * 0.000621371;
        return distanceInMiles <= radiusInMiles;
      }).sort((a, b) => {
        const distanceA = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(a.geocoded.lat, a.geocoded.lng),
          userLatLng
        );
        const distanceB = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(b.geocoded.lat, b.geocoded.lng),
          userLatLng
        );
        return distanceA - distanceB;
      });

      this.isGeocodingComplete = true;
      this.isGeocodingInProgress = false;
      console.log(`Geocoding complete for ${radiusInMiles} mile radius`);
    }

    hideGeocodingProgress() {
      this.renderLocationsList();
    }

    async fetchLocations(limit = 100, offset = 0, userLocation = null, radius = 25) {
      let url = `/apps/h1-store-locator?locations=true&shop=${this.config.shopDomain}&limit=${limit}&offset=${offset}`;
      
      if (userLocation && this.initialLoad) {
        url += `&userLat=${userLocation.lat}&userLng=${userLocation.lng}&radius=${radius}`;
      }
      const testURL = `/apps/h1-store-locator?locations=true`;
      const response = await fetch(url, {
      // const response = await fetch(testURL, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Cache-Control': this.initialLoad ? 'no-cache' : 'public, max-age=300'
        }
      });

      if (!response) {
        throw new Error('Failed to fetch locations');
      }

      const locations = await response.json();
      return locations;
    }

    async loadMoreLocations() {
      if (!this.hasMoreLocations) return;
      
      const loadMoreBtn = this.getElement('load-more')?.querySelector('.load-more-btn');
      if (loadMoreBtn) {
        loadMoreBtn.textContent = 'Loading...';
        loadMoreBtn.disabled = true;
      }
      
      try {
        const rangeFilter = this.getElement('range-filter');
        const radius = rangeFilter ? parseInt(rangeFilter.value) : 25;
        
        const moreLocations = await this.fetchLocations(100, this.currentOffset, this.userLocation, radius);
        const newLocations = moreLocations.locations || [];
        
        if (newLocations.length > 0) {
          this.locations = [...this.locations, ...newLocations];
          this.currentOffset += newLocations.length;
          this.hasMoreLocations = this.currentOffset < this.totalLocationsCount;
          
          await this.geocodeNewLocations(newLocations);
          this.filteredLocations = [...this.locations];
          this.renderLocationsList();
          this.updateMarkers();
          this.updateLoadMoreButton();
        } else {
          this.hasMoreLocations = false;
          this.updateLoadMoreButton();
        }
      } catch (error) {
        console.error('Error loading more locations:', error);
      } finally {
        if (loadMoreBtn) {
          loadMoreBtn.textContent = 'Load More Locations';
          loadMoreBtn.disabled = false;
        }
      }
    }

    async geocodeNewLocations(newLocations) {
      for (const location of newLocations) {
        if (!location.latitude || !location.longitude) {
          await this.geocodeLocation(location);
        } else {
          location.geocoded = {
            lat: parseFloat(location.latitude),
            lng: parseFloat(location.longitude)
          };
        }
      }
    }

    updateLoadMoreButton() {
      const loadMoreContainer = this.getElement('load-more');
      const countElement = loadMoreContainer?.querySelector('.locations-count');
      
      if (loadMoreContainer) {
        if (this.hasMoreLocations && this.locations.length > 0) {
          loadMoreContainer.style.display = 'block';
          if (countElement) {
            countElement.textContent = `Showing ${this.locations.length} of ${this.totalLocationsCount} locations`;
          }
        } else {
          loadMoreContainer.style.display = 'none';
        }
      }
    }

    async fetchSettings() {
      const response = await fetch(`/apps/h1-store-locator?settings=true&shop=${this.config.shopDomain}`, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch settings');
      }

      const settings = await response.json();
      return settings;
    }

    async geocodeAllLocations() {
      if (!this.geocoder || this.locations.length === 0) {
        this.isGeocodingComplete = true;
        return;
      }

      console.log('Geocoding locations...');
      this.isGeocodingInProgress = true;

      const batchSize = 5;
      for (let i = 0; i < this.locations.length; i += batchSize) {
        const batch = this.locations.slice(i, i + batchSize);

        await Promise.all(batch.map(location => this.geocodeLocation(location)));

        if (i + batchSize < this.locations.length) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      this.isGeocodingComplete = true;
      this.isGeocodingInProgress = false;
      console.log('Geocoding complete');
    }

    async geocodeLocation(location) {
      // Use existing coordinates if available (faster)
      if (location.latitude !== null && location.longitude !== null && 
          location.latitude !== undefined && location.longitude !== undefined) {
        location.geocoded = {
          lat: parseFloat(location.latitude),
          lng: parseFloat(location.longitude),
          formatted_address: this.buildFormattedAddress(location.address)
        };
        return;
      }

      // Only geocode if we don't have coordinates
      if (!location.address) {
        this.setFallbackCoordinates(location);
        return;
      }

      // Only geocode if we don't have coordinates
      if (!location.address) {
        this.setFallbackCoordinates(location);
        return;
      }

      const addressString = [
        location.address.address1,
        location.address.address2,
        location.address.city,
        location.address.state,
        location.address.zipcode
      ].filter(part => part).join(', ');

      try {
        const result = await new Promise((resolve, reject) => {
          this.geocoder.geocode({ address: addressString }, (results, status) => {
            if (status === 'OK' && results[0]) {
              resolve(results[0]);
            } else {
              reject(new Error(`Geocoding failed: ${status}`));
            }
          });
        });

        const lat = result.geometry.location.lat();
        const lng = result.geometry.location.lng();

        location.geocoded = {
          lat: lat,
          lng: lng,
          formatted_address: result.formatted_address
        };

        await this.updateLocationCoordinates(location.id, lat, lng);

      } catch (error) {
        console.warn(`Geocoding failed for ${addressString}:`, error);
        this.setFallbackCoordinates(location);
      }
    }

    buildFormattedAddress(address) {
      if (!address) return '';

      return [
        address.address1,
        address.address2,
        `${address.city}, ${address.state} ${address.zipcode}`
      ].filter(part => part).join(', ');
    }

    async updateLocationCoordinates(locationId, latitude, longitude) {
      try {
        const response = await fetch(`/apps/h1-store-locator?updateCoordinates=true&locationId=${locationId}&latitude=${latitude}&longitude=${longitude}&shop=${this.config.shopDomain}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        });

        if (response.ok) {
          console.log(`Updated coordinates for location ${locationId}`);
        } else {
          console.warn(`Failed to update coordinates for location ${locationId}:`, response.status);
        }
      } catch (error) {
        console.warn(`Error updating coordinates for location ${locationId}:`, error);
      }
    }

    setFallbackCoordinates(location) {
      const id = location.id.toString().replace(/^r_/, '');
      const offset = (parseInt(id) || 0) * 0.001;
      location.geocoded = {
        lat: 39.7392 + offset,
        lng: -104.9903 + offset
      };
    }

    updateMarkers() {
      this.markers.forEach(marker => marker.setMap(null));
      this.markers = [];

      this.filteredLocations.forEach(location => {
        if (!location.geocoded) return;

        const marker = new google.maps.Marker({
          position: location.geocoded,
          map: this.map,
          title: location.location,
          icon: this.createMarkerIcon(location),
          animation: google.maps.Animation.DROP
        });

        marker.addListener('click', () => {
          this.selectLocation(location);
          this.showInfoWindow(location, marker);
        });

        this.markers.push(marker);
      });
    }

    createMarkerIcon(location) {
      const locationMarker = location.marker || {};
      const globalMarker = this.mapSettings?.marker || {};

      const markerSettings = {
        preset: locationMarker.preset || globalMarker.preset || 'default',
        color: locationMarker.color || globalMarker.color || '#5230f9',
        width: locationMarker.width || globalMarker.width || '36',
        height: locationMarker.height || globalMarker.height || '36',
        custom: locationMarker.custom || globalMarker.custom || ''
      };

      const width = parseInt(markerSettings.width.toString().replace('px', '')) || 36;
      const height = parseInt(markerSettings.height.toString().replace('px', '')) || 36;

      if (markerSettings.preset === 'custom' && markerSettings.custom.trim()) {
        return {
          url: markerSettings.custom,
          scaledSize: new google.maps.Size(width, height),
          anchor: new google.maps.Point(width / 2, height)
        };
      }

      const svgPath = this.getMarkerSvg(markerSettings.preset, markerSettings.color);
      const svgIconUrl = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svgPath);

      return {
        url: svgIconUrl,
        scaledSize: new google.maps.Size(width, height)
      };
    }

    getMarkerSvg(preset, color) {
      const svgPaths = {
        pin: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><circle cx="18" cy="8.25" r="8.25" fill="${color}"/><path d="M16.5 18h3v14.364L18 36l-1.5-3.636V18Z" fill="${color}"/></svg>`,
        starred: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M0 2.531A2.531 2.531 0 0 1 2.531 0H33.47A2.531 2.531 0 0 1 36 2.531V26.27a2.531 2.531 0 0 1-2.531 2.531H2.53A2.531 2.531 0 0 1 0 26.269V2.53ZM17.381 5.73a.747.747 0 0 1 1.238 0l2.757 4.054a.751.751 0 0 0 .407.298l4.679 1.39c.505.15.703.765.382 1.186l-2.975 3.895a.76.76 0 0 0-.155.482l.134 4.914a.751.751 0 0 1-1 .733l-4.597-1.647a.745.745 0 0 0-.502 0l-4.596 1.647a.751.751 0 0 1-1.001-.733l.134-4.914a.76.76 0 0 0-.155-.482l-2.975-3.895a.758.758 0 0 1 .382-1.186l4.68-1.39a.751.751 0 0 0 .406-.298L17.38 5.73Z" fill="${color}"/><path d="m19.364 35.444 6.35-6.644H10.286l6.35 6.644a1.95 1.95 0 0 0 2.728 0Z" fill="${color}"/></svg>`,
        flag: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path d="M29.143 10.286 12 18.857V1.714l17.143 8.572Z" fill="${color}"/><rect x="8.571" width="3.429" height="36" rx="1.714" fill="${color}"/></svg>`,
        banner: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path d="M6 2.25A2.25 2.25 0 0 1 8.25 0h19.5A2.25 2.25 0 0 1 30 2.25v19.886a4.5 4.5 0 0 1-1.318 3.182l-9.091 9.091a2.25 2.25 0 0 1-3.182 0l-9.091-9.091A4.5 4.5 0 0 1 6 22.136V2.25Z" fill="${color}"/></svg>`,
        default: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M28.449 25.455c5.815-5.817 5.821-15.268 0-21.09-5.815-5.817-15.264-5.823-21.085 0-5.816 5.816-5.822 15.267 0 21.09L17.906 36 28.45 25.455Zm-5.682-5.715c2.485-2.76 2.665-6.994 0-9.66a6.83 6.83 0 0 0-9.659 0 6.835 6.835 0 0 0 0 9.66c2.666 2.666 7.173 2.76 9.659 0Z" fill="${color}"/></svg>`
      };

      return svgPaths[preset] || svgPaths.default;
    }

    showInfoWindow(location, marker) {
      this.closeInfoWindow();
      const content = this.createInfoWindowContent(location);

      this.currentInfoWindow = new google.maps.InfoWindow({
        content: content,
        position: marker.getPosition(),
        maxWidth: 350,
        disableAutoPan: false,
        pixelOffset: new google.maps.Size(0, -10)
      });

      this.currentInfoWindow.open(this.map);

      google.maps.event.addListener(this.currentInfoWindow, 'domready', () => {
        const infoWindowContainer = document.querySelector('.gm-style-iw');
        if (infoWindowContainer) {
          infoWindowContainer.style.padding = '0';
          infoWindowContainer.style.borderRadius = '8px';
          infoWindowContainer.style.overflow = 'hidden';
          infoWindowContainer.style.boxShadow = '0 8px 25px rgba(0,0,0,0.15)';
          infoWindowContainer.style.border = 'none';
          infoWindowContainer.style.backgroundColor = this.mapSettings?.popup?.background_color || '#ffffff';
        }

        const infoWindowDiv = document.querySelector('.gm-style-iw-d');
        if (infoWindowDiv) {
          infoWindowDiv.style.overflow = 'hidden';
          infoWindowDiv.style.maxHeight = 'none';
          infoWindowDiv.style.padding = '0';
          infoWindowDiv.style.margin = '0';
        }

        const infoWindowBorder = document.querySelector('.gm-style-iw-c');
        if (infoWindowBorder) {
          infoWindowBorder.style.padding = '0';
          infoWindowBorder.style.border = 'none';
          infoWindowBorder.style.borderRadius = '8px';
          infoWindowBorder.style.overflow = 'hidden';
        }

        const infoWindowTail = document.querySelector('.gm-style-iw-t');
        // if (infoWindowTail) {
        //   infoWindowTail.style.display = 'none';
        // }
      });
    }

    to12Hour(time24) {
      const [hourStr, minute] = time24.split(':');
      const hour = parseInt(hourStr, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour % 12 === 0 ? 12 : hour % 12;
      return `${hour12}:${minute} ${ampm}`;
    }

    createInfoWindowContent(location) {
      const formattedHours = location.hrs.map(([day, hours, visible]) => {
        if (hours.includes('null') && visible) return;
        if (hours.includes('null') || hours.toLowerCase() == 'closed') return [day, 'Closed'];
        const [open, close] = hours.split('–').map(t => t.trim());
        return [day, `${this.to12Hour(open)} – ${this.to12Hour(close)}`];
      });

      const popupSettings = this.mapSettings?.popup || {};
      const formattedAddress = location.geocoded?.formatted_address || this.buildFormattedAddress(location.address);
      const directions = location.directions;
      const logoSrc = location.logo;
      const phone = location.phone;
      const website = location.website ? this.formatWebsite(location.website) : null;

      const backgroundColor = popupSettings.background_color || '#ffffff';
      const borderRadius = popupSettings.border_radius || 8;
      const primaryColor = popupSettings.font_color?.primary || '#111827';
      const secondaryColor = popupSettings.font_color?.secondary || '#6b7280';

      const boxShadow = popupSettings.shadow?.enabled ?
        `${popupSettings.shadow.x || 0}px ${popupSettings.shadow.y || 4}px ${popupSettings.shadow.blur || 12}px rgba(0,0,0,${(popupSettings.shadow.transparency || 15) / 100})` : 
        '0 8px 25px rgba(0,0,0,0.15)';

      const getSocialIconSVG = (type) => {
        const iconSVGs = {
          'linkedin': `<svg width="17" height="17" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x=".5" y=".5" width="16" height="16" rx="8" fill="${secondaryColor}"/><path d="M12.485 12.485V9.562c0-1.437-.307-2.53-1.983-2.53-.804 0-1.345.436-1.566.86h-.018v-.73H7.334v5.323H8.99V9.851c0-.7.13-1.363.995-1.363.866 0 .86.798.86 1.412v2.591l1.64-.006ZM4.644 7.161h1.652v5.324H4.644V7.161ZM5.473 4.509a.964.964 0 0 0-.964.958c0 .528.43.964.958.964s.964-.43.964-.958V5.46a.958.958 0 0 0-.958-.952Z" fill="#fff"/></svg>`,
          'in': `<svg width="17" height="17" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x=".5" y=".5" width="16" height="16" rx="8" fill="${secondaryColor}"/><path d="M12.485 12.485V9.562c0-1.437-.307-2.53-1.983-2.53-.804 0-1.345.436-1.566.86h-.018v-.73H7.334v5.323H8.99V9.851c0-.7.13-1.363.995-1.363.866 0 .86.798.86 1.412v2.591l1.64-.006ZM4.644 7.161h1.652v5.324H4.644V7.161ZM5.473 4.509a.964.964 0 0 0-.964.958c0 .528.43.964.958.964s.964-.43.964-.958V5.46a.958.958 0 0 0-.958-.952Z" fill="#fff"/></svg>`,
          'facebook': `<svg width="17" height="17" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x=".5" y=".5" width="16" height="16" rx="8" fill="${secondaryColor}"/><path d="M7.542 9.022h-.989c-.16 0-.208-.061-.208-.209v-1.21c0-.16.061-.22.208-.22h.99v-.879c-.013-.386.079-.78.27-1.13.202-.35.521-.607.89-.736.251-.092.497-.13.761-.13h.976c.142 0 .203.062.203.203v1.136c0 .142-.061.203-.203.203-.27 0-.54 0-.81.012-.27.013-.412.13-.412.412-.012.3 0 .59 0 .896h1.149c.16 0 .22.062.22.221v1.21c0 .16-.048.221-.22.221H9.23v3.248c0 .172-.062.227-.227.227H7.757c-.147 0-.209-.061-.209-.208l-.006-3.267Z" fill="#fff"/></svg>`,
          'instagram': `<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 128 128" fill="none"><path fill="${secondaryColor}" fill-rule="evenodd" d="M64 128c35.346 0 64-28.654 64-64 0-35.346-28.654-64-64-64C28.654 0 0 28.654 0 64c0 35.346 28.654 64 64 64ZM28.079 47.863A19.694 19.694 0 0 1 47.863 28.08h32.274c10.997 0 19.784 8.787 19.84 19.784v32.33a19.73 19.73 0 0 1-19.785 19.783H47.863A19.73 19.73 0 0 1 28.08 80.192V47.863Zm49.184 45.813c9.063 0 16.358-7.405 16.358-16.358h.166V50.737c0-9.063-7.405-16.358-16.358-16.358H50.737c-9.063 0-16.358 7.405-16.358 16.358v26.581c0 9.064 7.405 16.358 16.358 16.358h26.526Zm-.166-42.608-.165-.165-.166-.166A18.032 18.032 0 0 0 64 45.432c-10.168.055-18.403 8.4-18.347 18.568 0 4.918 1.99 9.616 5.415 13.097A18.102 18.102 0 0 0 64 82.513c10.224-.166 18.403-8.731 18.237-19.066-.11-4.587-1.88-9.063-5.14-12.379ZM64 76.213c-6.742.11-12.213-5.305-12.324-12.047-.11-6.742 5.306-12.213 12.048-12.324 6.742-.11 12.213 5.305 12.323 12.047v.166c0 6.577-5.415 12.048-12.047 12.158Zm19.397-27.19c2.432 0 4.31-1.989 4.31-4.42 0-1.05-.386-2.045-.828-2.819l-.11-.11a2.201 2.201 0 0 1-.107-.118 1.429 1.429 0 0 0-.28-.27l-.111-.11c-.774-.608-1.768-.994-2.763-.994-1.16 0-2.21.442-3.04 1.27-1.823 1.714-1.823 4.587-.11 6.3.774.83 1.879 1.272 3.04 1.272Z" clip-rule="evenodd"/></svg>`,
          'twitter': `<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 128 128"><path fill="${secondaryColor}" fill-rule="evenodd" d="M64 128c35.346 0 64-28.654 64-64 0-35.346-28.654-64-64-64C28.654 0 0 28.654 0 64c0 35.346 28.654 64 64 64ZM49.666 27.906H28.563l.006.003v.036c.073.104.148.206.222.31.17.233.338.466.501.704l4.274 6.197 4.286 6.216c1.337 1.938 2.673 3.876 4.008 5.815l4.006 5.81a16310.577 16310.577 0 0 0 8.182 11.869l.771 1.118c.468.68.938 1.362 1.413 2.049a7.319 7.319 0 0 0-.136.165c-2.76 3.199-5.523 6.398-8.285 9.596l-8.285 9.597-5.411 6.266-5.396 6.249a1.014 1.014 0 0 1-.096.096l-.058.054a.465.465 0 0 1 .048.015c.034.01.068.021.1.021h6.129l.168-.209c.11-.14.222-.279.339-.413l7.072-8.192 7.076-8.198 4.701-5.445 4.682-5.425c.036-.042.073-.08.13-.144l.091.13.102.144 2.16 3.131c2.303 3.34 4.607 6.68 6.91 10.022l8.514 12.353 1.402 2.03c.034.046.063.095.092.144l.044.072h20.947l.048.001c.034.001.067.001.1-.001.005 0 .011-.024.017-.036a.528.528 0 0 0-.028-.028c-.015-.016-.03-.031-.044-.05a19093.04 19093.04 0 0 1-6.753-9.79l-5.168-7.497-5.156-7.479-5.736-8.319-5.728-8.308c-.023-.033-.042-.068-.061-.105a2.256 2.256 0 0 0-.012-.021l11.854-13.73L97.12 27.911H90.87L79.33 41.277 67.965 54.444 49.848 28.17l-.182-.264Zm-.579 21.826L37.074 32.607h9.603C61.4 53.59 76.127 74.581 90.866 95.6h-9.603c-10.72-15.284-21.444-30.57-32.176-45.867Z" clip-rule="evenodd"/></svg>`,
          'x': `<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 128 128"><path fill="${secondaryColor}" fill-rule="evenodd" d="M64 128c35.346 0 64-28.654 64-64 0-35.346-28.654-64-64-64C28.654 0 0 28.654 0 64c0 35.346 28.654 64 64 64ZM49.666 27.906H28.563l.006.003v.036c.073.104.148.206.222.31.17.233.338.466.501.704l4.274 6.197 4.286 6.216c1.337 1.938 2.673 3.876 4.008 5.815l4.006 5.81a16310.577 16310.577 0 0 0 8.182 11.869l.771 1.118c.468.68.938 1.362 1.413 2.049a7.319 7.319 0 0 0-.136.165c-2.76 3.199-5.523 6.398-8.285 9.596l-8.285 9.597-5.411 6.266-5.396 6.249a1.014 1.014 0 0 1-.096.096l-.058.054a.465.465 0 0 1 .048.015c.034.01.068.021.1.021h6.129l.168-.209c.11-.14.222-.279.339-.413l7.072-8.192 7.076-8.198 4.701-5.445 4.682-5.425c.036-.042.073-.08.13-.144l.091.13.102.144 2.16 3.131c2.303 3.34 4.607 6.68 6.91 10.022l8.514 12.353 1.402 2.03c.034.046.063.095.092.144l.044.072h20.947l.048.001c.034.001.067.001.1-.001.005 0 .011-.024.017-.036a.528.528 0 0 0-.028-.028c-.015-.016-.03-.031-.044-.05a19093.04 19093.04 0 0 1-6.753-9.79l-5.168-7.497-5.156-7.479-5.736-8.319-5.728-8.308c-.023-.033-.042-.068-.061-.105a2.256 2.256 0 0 0-.012-.021l11.854-13.73L97.12 27.911H90.87L79.33 41.277 67.965 54.444 49.848 28.17l-.182-.264Zm-.579 21.826L37.074 32.607h9.603C61.4 53.59 76.127 74.581 90.866 95.6h-9.603c-10.72-15.284-21.444-30.57-32.176-45.867Z" clip-rule="evenodd"/></svg>`,
          'pinterest': `<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 128 128"><path fill="${secondaryColor}" fill-rule="evenodd" d="M64 128c35.346 0 64-28.654 64-64 0-35.346-28.654-64-64-64C28.654 0 0 28.654 0 64c0 35.346 28.654 64 64 64Zm4.324-99.925c-.444-.055-.888-.109-1.33-.169l-.002.003h-4.534a4.56 4.56 0 0 0-.169.041c-.125.032-.25.064-.376.072-5.99.391-11.352 2.453-16.064 6.124-8.689 6.767-11.651 16.601-9.283 26.54 1.175 4.925 4.464 7.834 9.462 8.938 1.152-2.06 1.847-4.145.73-6.426-.194-.398-.419-.78-.643-1.163-.239-.409-.478-.817-.68-1.242l-.227-.469c-.388-.795-.781-1.601-.962-2.445-.526-2.462-.432-4.95.151-7.406 2.494-10.504 14.194-17.947 24.776-15.595 6.18 1.373 10.608 4.871 12.222 11.246 1.106 4.366.957 8.753-.038 13.115-.816 3.584-2.15 6.954-4.566 9.801-2.593 3.055-5.809 4.59-9.893 3.813-2.273-.434-4.193-1.455-4.643-3.915-.244-1.328-.25-2.797.052-4.107.509-2.201 1.15-4.371 1.792-6.541.236-.799.472-1.597.7-2.397l.06-.204c.641-2.236 1.283-4.473 1.142-6.837-.095-1.6-.681-2.96-2.048-3.91-2.397-1.665-5.497-1.591-7.776.214-1.722 1.364-2.762 3.197-3.409 5.244-1.186 3.749-1.285 7.468.5 11.1.12.242.118.597.05.869a2156.19 2156.19 0 0 1-3.39 13.365c-1.664 6.46-2.814 12.983-2.468 19.69.052 1.024.148 2.046.247 3.114.048.507.096 1.023.141 1.556l.387-.298c.184-.141.332-.255.476-.373 2.337-1.917 4.05-4.313 5.383-6.992 2.133-4.282 3.272-8.878 4.255-13.52.158-.746.309-1.493.466-2.275l.208-1.027c.348.234.682.468 1.01.696.726.506 1.417.989 2.147 1.404.26.147.52.3.78.454 1.066.629 2.147 1.266 3.306 1.57 4.971 1.3 9.701.427 14.054-2.228 4.701-2.864 7.658-7.16 9.606-12.187 2.104-5.424 2.71-11.043 2.022-16.813-.556-4.667-2.341-8.775-5.573-12.216-4.123-4.393-9.34-6.727-15.189-7.805-.947-.175-1.905-.292-2.862-.41Z" clip-rule="evenodd"/></svg>`,
          'youtube': `<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 128 128" fill="none"><path fill="${secondaryColor}" fill-rule="evenodd" clip-rule="evenodd" d="M64 128C99.3462 128 128 99.3462 128 64C128 28.6538 99.3462 0 64 0C28.6538 0 0 28.6538 0 64C0 99.3462 28.6538 128 64 128ZM28.0789 51.8974C28.0789 44.4368 34.1026 38.3026 41.6184 38.3026H86.3816C93.8421 38.3026 99.9763 44.4368 99.9763 51.8974V76.1026C99.9763 83.5632 93.9526 89.6974 86.3816 89.6974H41.6737C34.2132 89.6974 28.0789 83.6737 28.0789 76.1026V51.8974ZM73.45 64L54.55 52.9474V75.0526L73.45 64Z"/></svg>`,
          'tiktok': `<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 128 128"><path fill="${secondaryColor}" fill-rule="evenodd" d="M64 128c35.346 0 64-28.654 64-64 0-35.346-28.654-64-64-64C28.654 0 0 28.654 0 64c0 35.346 28.654 64 64 64Zm20.685-85.692a18.188 18.188 0 0 0 10.99 3.673l.025-.001c.004 0 .008 0 .009-.002V57.712a29.794 29.794 0 0 1-11.655-2.35 29.774 29.774 0 0 1-6.62-3.86l.06 26.343c-.025 5.932-2.371 11.505-6.619 15.704a22.526 22.526 0 0 1-12.584 6.293c-1.116.165-2.25.25-3.399.25-5.082 0-9.907-1.646-13.854-4.684a22.992 22.992 0 0 1-2.129-1.86c-4.603-4.55-6.977-10.716-6.577-17.203a22.11 22.11 0 0 1 5.577-13.338c4.36-4.884 10.46-7.595 16.983-7.595 1.148 0 2.283.086 3.399.251V67.63a10.717 10.717 0 0 0-3.364-.54c-5.959 0-10.78 4.861-10.69 10.824.056 3.816 2.14 7.15 5.214 8.99 1.445.864 3.107 1.399 4.88 1.496 1.39.076 2.724-.117 3.96-.525 4.257-1.406 7.329-5.405 7.329-10.122l.014-17.64V27.905H77.42c.011 1.168.13 2.308.35 3.412a18.23 18.23 0 0 0 6.915 10.99Zm11.024 3.67Z" clip-rule="evenodd"/></svg>`
        };
        return iconSVGs[type.toLowerCase()] || iconSVGs['linkedin'];
      };

      const borderStyle = popupSettings.show_border ? 
        `2px solid ${popupSettings.border_color || '#e5e7eb'}` : 
        '2px solid transparent';

      return `
        <div class="polaris-popup-container" style="
          background: ${backgroundColor} !important;
          border-radius: ${borderRadius}px;
          color: ${primaryColor};
          width: 250px;
          padding: 0;
          margin: 0;
          font-family: ${this.mapSettings?.theme.secondary_font};
          line-height: 1.5;
          position: relative;
          overflow: hidden;
          border: 2px solid ${backgroundColor} !important;
        ">
          ${location.logo ? `
            <!-- Logo Section -->
            <div class="polaris-popup-logo-section" style="
              display: flex;
              justify-content: center;
              align-items: center;
              padding: 16px 16px 0 16px;
            ">
              <img src="${logoSrc.includes('https') ? logoSrc : this.appUrl.concat(logoSrc)}" alt="${location.location}" style="
                height: 38px;
                object-fit: contain;
              " />
            </div>
          ` : ''}
          <!-- Location Name -->
          <div class="polaris-popup-title" style="
            text-align: center;
            padding: 8px 16px;
            color: ${primaryColor};
            font-weight: bold;
            font-family: ${this.mapSettings?.theme.primary_font};
            font-size: 14px;
            line-height: 1.3;
          ">
            ${location.retailerName ? location.retailerName + ' - ' : ''}${location.location || 'H1 Web Development\nDenver (Main Office)'}
          </div>

          <!-- Address -->
          <div class="polaris-popup-address" style="
            text-align: center;
            padding: 0 16px 10px 16px;
            color: ${primaryColor};
            font-size: 12px;
            line-height: 1.4;
          "> 
            ${directions ? `<a href="${directions}" target="_blank" style="
            color: ${primaryColor} !important;
            font-size: 12px !important;
            line-height: 1.4 !important;
            text-decoration: underline !important;
          ">${formattedAddress}</a>` : formattedAddress}
          </div>

          <!-- Contact Information -->
          <div class="polaris-popup-contact-section" style="
            padding: 0 16px 16px 16px;
            display: flex;
            flex-direction: column;
            gap: 8px;
          ">
            ${location.phone ? `
              <!-- Phone -->
              <div style="
                display: flex;
                align-items: center;
                gap: 8px;
              ">
                <div style="
                  width: 8px;
                  height: 18px;
                  flex-shrink: 0;
                ">
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M7.35808 5.25108C6.86829 5.25108 6.38737 5.17448 5.93165 5.02388C5.70833 4.94771 5.43381 5.01758 5.29752 5.15756L4.398 5.8366C3.35481 5.27975 2.71223 4.63738 2.16298 3.60202L2.82204 2.72594C2.99327 2.55494 3.05469 2.30515 2.9811 2.07077C2.82985 1.61265 2.75302 1.13196 2.75302 0.641958C2.75304 0.287979 2.46506 0 2.1111 0H0.641937C0.287979 0 0 0.287979 0 0.641937C0 4.69923 3.30079 8 7.35808 8C7.71204 8 8.00002 7.71202 8.00002 7.35806V5.893C8 5.53906 7.71202 5.25108 7.35808 5.25108Z" fill="${secondaryColor}"/>
                  </svg>
                </div>
                <a href="tel:${phone.replace(/\D/g, '')}" style="
                  color: ${primaryColor};
                  text-decoration: none;
                  font-size: 12px;
                " onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">
                  ${phone}
                </a>
              </div>
            ` : ''}

            ${location.website ? `
              <!-- Website -->
              <div style="
                display: flex;
                align-items: center;
                gap: 8px;
              ">
                <div style="
                  width: 8px;
                  height: 18px;
                  flex-shrink: 0;
                ">
                  <svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" fill="none">
                    <g clip-path="url(#a)">
                      <path d="M7.5 3.39a.52.52 0 0 1-.39.485l-2.523.692a.028.028 0 0 0-.02.02L3.875 7.11a.52.52 0 0 1-.485.39h-.028a.558.558 0 0 1-.52-.358L.537 1.232a.535.535 0 0 1 .695-.695l5.91 2.305a.558.558 0 0 1 .358.548Z" fill="${secondaryColor}"/>
                    </g>
                    <defs><clipPath id="a"><path fill="#fff" d="M0 0h8v8H0z"/></clipPath></defs>
                  </svg>
                </div>
                <a href="https://${website}" target="_blank" rel="noopener noreferrer" style="
                  color: ${primaryColor};
                  text-decoration: none;
                  font-size: 12px;
                " onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">
                  ${website}
                </a>
              </div>
            ` : ''}

            ${(formattedHours.filter(Boolean).length > 0) ? `
            <!-- Hours -->
            <div style="
              display: flex;
              gap: 8px;
              align-items: flex-start;
            ">
              <div style="
                width: 8px;
                height: 18px;
                flex-shrink: 0;
                margin-top: 2px;
              ">
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4 8C6.20857 8 8 6.20857 8 4C8 1.79142 6.20857 0 4 0C1.79142 0 0 1.79142 0 4C0 6.20857 1.79142 8 4 8ZM3.71428 1.71429C3.71428 1.55714 3.84285 1.42857 4 1.42857C4.15715 1.42857 4.28572 1.55714 4.28572 1.71429V3.86286L5.60715 4.92C5.73001 5.01858 5.75 5.19857 5.65143 5.32143C5.59571 5.39143 5.51286 5.42857 5.42857 5.42857C5.36571 5.42857 5.30285 5.40856 5.25 5.36571L3.82144 4.22286C3.7543 4.16857 3.7143 4.08715 3.7143 4V1.71429H3.71428Z" fill="${secondaryColor}"/>
                </svg>
              </div>
              <div style="flex: 1;">
                <table style="
                  width: 100%;
                  border-spacing: 0;
                  font-size: 12px;
                  box-shadow: none;
                ">
                  <tbody>
                    ${formattedHours
                      .filter(Boolean) // filters out null/undefined
                      .map(([day, time]) => `
                        <tr>
                          <td style="
                            color: ${primaryColor};
                            padding: 1px 4px 1px 0;
                            vertical-align: top;
                            font-size: 12px;
                            width: 30px;
                            border: none;
                          ">
                            ${day ?? ''}
                          </td>
                          <td style="
                            color: ${primaryColor};
                            padding: 1px 0;
                            vertical-align: top;
                            font-size: 12px;
                            border: none;
                          ">
                            ${time ?? ''}
                          </td>
                        </tr>
                      `)
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}

            ${location.socials && location.socials.length > 0 ? `
              <!-- Social Media -->
              <div style="
                display: flex;
                justify-content: center;
                gap: 8px;
                margin-top: 8px;
                flex-wrap: wrap;
              ">
                ${location.socials.filter(social => social.url && social.url.trim() !== '').map(social => `
                  <a href="${social.url}" target="_blank" style="
                    display: inline-block;
                    width: 17px;
                    height: 17px;
                    text-decoration: none;
                    transition: transform 0.2s;
                  " onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
                    ${getSocialIconSVG(social.type)}
                  </a>
                `).join('')}
              </div>
            ` : ``}
            ${location.customPopupMessage ? `
              <div style="
                display: flex;
                margin-top: 4px;
                border-top: solid 1px gray;
                justify-content: center;
                padding-top: 12px;
                color: ${secondaryColor};
                ">
                ${location.customPopupMessage}
            ` : ``}
          </div>
        </div>
      `;
    }

    getSocialIcon(type) {
      const icons = {
        facebook: '📘',
        twitter: '🐦',
        x: '🐦',
        instagram: '📷',
        linkedin: '💼',
        in: '💼',
        tiktok: '🎵',
        pinterest: '📌'
      };
      return icons[type.toLowerCase()] || '🔗';
    }

    formatWebsite(url) {
      if (!url) return '';
      return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    }

    closeInfoWindow() {
      if (this.currentInfoWindow) {
        this.currentInfoWindow.close();
        this.currentInfoWindow = null;
      }
    }

    fitMapToLocations() {
      if (this.filteredLocations.length === 0) return;

      if (this.filteredLocations.length > 1) {
        const bounds = new google.maps.LatLngBounds();
        this.filteredLocations.forEach(location => {
          if (location.geocoded) {
            bounds.extend(location.geocoded);
          }
        });

        this.map.fitBounds(bounds);
      }
    }

    populateTagFilter() {
      if (!this.config.enableFilters) return;

      const tagFilter = this.getElement('tag-filter');
      if (!tagFilter) return;

      const tagCounts = {};
      this.locations.forEach(location => {
        if (location.tags) {
          location.tags.forEach(tag => {
            tagCounts[tag] = (tagCounts[tag] || 0) + 1;
          });
        }
      });

      const sortedTags = Object.keys(tagCounts).sort();

      tagFilter.innerHTML = '<option value="all">All Tags</option>';

      sortedTags.forEach(tag => {
        const option = document.createElement('option');
        option.value = tag;
        option.textContent = `${tag} (${tagCounts[tag]})`;
        tagFilter.appendChild(option);
      });

      tagFilter.disabled = sortedTags.length === 0;
    }

    renderLocationsList() {
      const listContainer = this.getElement('locations-list');
      if (!listContainer) return;

      if (this.filteredLocations.length === 0) {
        listContainer.innerHTML = `
          <div class="no-locations">
            <div>No locations found</div>
            <div style="font-size: 12px; margin-top: 8px;">Try adjusting your search or filters</div>
          </div>
        `;
        return;
      }

      const themeSettings = this.mapSettings?.theme || {};
      const primaryColor = themeSettings.color?.primary || '#111827';
      const secondaryColor = themeSettings.color?.secondary || '#6b7280';
      const primaryFont = themeSettings.primary_font || 'inherit';
      const secondaryFont = themeSettings.secondary_font || 'inherit';

      listContainer.innerHTML = this.filteredLocations.map(location => {
        const distance = this.calculateDistance(location);
        const fullAddress = [
          location.address?.address1,
          location.address?.address2,
          location.address?.city,
          location.address?.state,
          location.address?.zipcode
        ].filter(part => part).join(', ');

        const tagsHtml = location.tags && location.tags.length > 0
          ? `<div class="location-tags">
              ${location.tags.map(tag => `
                <span class="tag-badge" style="
                  display: inline-block;
                  background-color: #f3f4f6;
                  color: #374151;
                  padding: 2px 8px;
                  border-radius: 12px;
                  font-size: 11px;
                  margin-right: 4px;
                  margin-bottom: 2px;
                  border: 1px solid #e5e7eb;
                  font-weight: 500;
                  font-family: ${secondaryFont};
                ">${tag}</span>
              `).join('')}
          </div>`
        : '';

        return `
          <div class="location-item" data-location-id="${location.id}" style="
            padding: 12px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            margin-bottom: 8px;
            cursor: pointer;
            transition: all 0.2s ease;
            background: white;
          ">
            <div class="location-name" style="
              font-weight: 600;
              font-size: 14px;
              color: ${primaryColor};
              margin-bottom: 4px;
              font-family: ${primaryFont};
            ">${location.retailerName ? location.retailerName + ' - ' : ''}${location.location}</div>

            <div class="location-address" style="
              font-size: 12px;
              color: ${primaryColor};
              margin-bottom: 4px;
              line-height: 1.4;
              font-family: ${secondaryFont};
            ">${fullAddress}</div>

            <div class="location-phone" style="
              font-size: 12px;
              color: ${primaryColor};
              margin-bottom: ${location.tags && location.tags.length > 0 ? '6px' : '0'};
              font-family: ${secondaryFont};
            ">${location.phone || ''}</div>

            ${tagsHtml}
          </div>
        `;
      }).join('');
    }

    calculateDistance(location) {
      if (!this.searchedLocation || !location.geocoded || !window.google?.maps?.geometry) {
        return '25 miles away';
      }

      const distance = google.maps.geometry.spherical.computeDistanceBetween(
        new google.maps.LatLng(location.geocoded.lat, location.geocoded.lng),
        new google.maps.LatLng(this.searchedLocation.lat, this.searchedLocation.lng)
      );

      const distanceInMiles = Math.round(distance * 0.000621371);
      return `${distanceInMiles} miles away`;
    }

    selectLocation(location) {
      this.selectedLocation = location;

      document.querySelectorAll('.location-item').forEach(item => {
        item.classList.remove('selected');
        item.style.borderColor = '#e5e7eb';
        item.style.backgroundColor = 'white';
        item.style.boxShadow = 'none';
        item.style.transform = 'translateY(0)';
      });

      const selectedItem = document.querySelector(`[data-location-id="${location.id}"]`);
      if (selectedItem) {
        selectedItem.classList.add('selected');
        selectedItem.style.borderColor = this.mapSettings?.theme.color?.secondary;
        selectedItem.style.backgroundColor = '#f8faff';
        selectedItem.style.boxShadow = '0 2px 8px rgba(82, 48, 249, 0.1)';
      }

      if (location.geocoded) {
        this.map.setCenter(location.geocoded);
      }
    }

    bindEvents() {
      if (this.config.enableSearch) {
        const searchInput = this.getElement('location-search');
        if (searchInput) {
          let searchTimeout;
          searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            const query = e.target.value.trim();

            if (!this.autocompleteSelected) {
              if (query.length === 0) {
                this.handleSearch('');
              } else if (query.length >= 1) {
                const delay = query.length < 3 ? 300 : 1000;
                searchTimeout = setTimeout(() => {
                  this.handleSearch(query);
                }, delay);
              }
            }
          });

          searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              clearTimeout(searchTimeout);
              this.handleSearch(e.target.value.trim());
            }
          });
        }
      }

      if (this.config.enableFilters) {
        const tagFilter = this.getElement('tag-filter');
        if (tagFilter) {
          tagFilter.addEventListener('change', (e) => {
            this.handleTagFilter(e.target.value);
          });
        }

        const rangeFilter = this.getElement('range-filter');
        if (rangeFilter) {
          rangeFilter.addEventListener('change', (e) => {
            this.handleRangeFilter(e.target.value);
          });
        }
      }

      document.addEventListener('click', (e) => {
        const locationItem = e.target.closest('.location-item');
        const loadMoreBtn = e.target.closest('.load-more-btn');
        
        if (loadMoreBtn) {
          this.loadMoreLocations();
          return;
        }
        
        this.handleClickEventTracking();

        if (locationItem) {
          const locationId = locationItem.dataset.locationId;
          const location = this.locations.find(loc => loc.id.toString() === locationId);
          if (location) {
            this.selectLocation(location);

            const markerIndex = this.filteredLocations.findIndex(loc => loc.id === location.id);
            if (markerIndex !== -1 && this.markers[markerIndex]) {
              google.maps.event.trigger(this.markers[markerIndex], 'click');
            }
          }
        }
      });
    }

    async handleSearch(searchTerm) {
      if (this.autocompleteSelected) {
        return;
      }

      if (!searchTerm.trim()) {
        this.filteredLocations = [...this.locations];
        this.searchedLocation = null;
        this.hideSearchInfo();
        this.hideSearchError();
        this.renderLocationsList();
        this.updateMarkers();
        this.fitMapToLocations();
        return;
      }

      if (searchTerm.length < 3) {
        this.performTextSearch(searchTerm);
        return;
      }

      if (this.isGeocodingInProgress) {
        console.log('Geocoding in progress, waiting...');
        setTimeout(() => this.handleSearch(searchTerm), 1000);
        return;
      }

      this.showSearchSpinner();
      this.hideSearchError();

      const textResults = this.performTextSearch(searchTerm);

      if (textResults.length > 0) {
        this.hideSearchSpinner();
        return;
      }

      try {
        const result = await new Promise((resolve, reject) => {
          this.geocoder.geocode({ address: searchTerm }, (results, status) => {
            if (status === 'OK' && results[0]) {
              resolve(results[0]);
            } else {
              console.log('Geocoding status:', status);
              reject(new Error('Location not found'));
            }
          });
        });

        const searchCenter = result.geometry.location;
        this.searchedLocation = {
          lat: searchCenter.lat(),
          lng: searchCenter.lng(),
          address: result.formatted_address
        };

        this.map.setCenter(searchCenter);
        const designerZoom = this.config.mapDesignerSettings?.map?.zoom;
        const searchZoom = designerZoom ? parseInt(designerZoom) : 12;
        this.map.setZoom(searchZoom);

        const filteredByDistance = this.locations.filter(location => {
          if (!location.geocoded) return false;

          const distance = google.maps.geometry.spherical.computeDistanceBetween(
            new google.maps.LatLng(location.geocoded.lat, location.geocoded.lng),
            searchCenter
          );

          const distanceInMiles = distance * 0.000621371;
          return distanceInMiles <= 50;
        });

        this.filteredLocations = filteredByDistance.sort((a, b) => {
          const distanceA = google.maps.geometry.spherical.computeDistanceBetween(
            new google.maps.LatLng(a.geocoded.lat, a.geocoded.lng),
            searchCenter
          );
          const distanceB = google.maps.geometry.spherical.computeDistanceBetween(
            new google.maps.LatLng(b.geocoded.lat, b.geocoded.lng),
            searchCenter
          );
          return distanceA - distanceB;
        });

        this.showSearchInfo();
        this.renderLocationsList();
        this.updateMarkers();

        if (this.filteredLocations.length > 0) {
          this.selectLocation(this.filteredLocations[0]);
          this.centerMapOnLocation(this.filteredLocations[0]);
        }

      } catch (error) {
        console.error('Search error:', error);
        this.showSearchError('Location not found. Please try a different address.');
      } finally {
        this.hideSearchSpinner();
      }
    }

    hideSearchError() {
      const existingError = document.querySelector('.search-error');
      if (existingError) {
        existingError.remove();
      }
    }

    showSearchError(message) {
      this.hideSearchError();
      
      const searchError = document.createElement('div');
      searchError.className = 'search-error';
      searchError.innerHTML = `
        <div style="
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
          padding: 6px 10px;
          border-radius: 4px;
          margin-top: 6px;
          font-size: 11px;
          display: flex;
          align-items: center;
          gap: 4px;
        ">
          <span>⚠️</span>
          <span>${message}</span>
          <button onclick="this.parentElement.parentElement.remove()" style="
            background: none;
            border: none;
            color: #dc2626;
            cursor: pointer;
            margin-left: auto;
            padding: 0;
            font-size: 14px;
          ">×</button>
        </div>
      `;

      const searchControls = this.getElement('search-controls') || document.querySelector('.search-controls');
      if (searchControls) {
        searchControls.appendChild(searchError);
        
        setTimeout(() => {
          if (searchError.parentElement) {
            searchError.remove();
          }
        }, 5000);
      }
    }

    performTextSearch(searchTerm) {
      const query = searchTerm.toLowerCase();
      
      const textFilteredLocations = this.locations.filter(location => {
        const searchText = [
          location.location,
          location.address?.address1,
          location.address?.address2,
          location.address?.city,
          location.address?.state,
          location.address?.zipcode,
          ...(location.tags || [])
        ].filter(Boolean).join(' ').toLowerCase();
        
        return searchText.includes(query);
      });

      this.filteredLocations = textFilteredLocations;
      this.renderLocationsList();
      this.updateMarkers();

      if (textFilteredLocations.length > 0) {
        this.selectLocation(textFilteredLocations[0]);
        this.centerMapOnLocation(textFilteredLocations[0]);
        this.hideSearchError();
      }

      return textFilteredLocations;
    }

    handleTagFilter(tagValue) {
      const baseLocations = this.searchedLocation ? this.getLocationsInSearchRadius() : this.locations;

      if (tagValue === 'all') {
        this.filteredLocations = [...baseLocations];
      } else {
        this.filteredLocations = baseLocations.filter(location =>
          location.tags && location.tags.includes(tagValue)
        );
      }

      this.renderLocationsList();
      this.updateMarkers();

      if (this.filteredLocations.length > 0) {
        this.selectLocation(this.filteredLocations[0]);
        this.centerMapOnLocation(this.filteredLocations[0]);
      }

      this.updateLocationCount();
    }

    getLocationsInSearchRadius() {
      if (!this.searchedLocation) return this.locations;

      const searchCenter = new google.maps.LatLng(
        this.searchedLocation.lat,
        this.searchedLocation.lng
      );

      return this.locations.filter(location => {
        if (!location.geocoded) return false;

        const distance = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(location.geocoded.lat, location.geocoded.lng),
          searchCenter
        );

        const distanceInMiles = distance * 0.000621371;
        return distanceInMiles <= 50;
      });
    }

    updateLocationCount() {
      const countElement = document.querySelector('.locations-count');
      if (countElement) {
        const count = this.filteredLocations.length;
        countElement.textContent = `${count} location${count !== 1 ? 's' : ''} found`;
      }
    }

    async handleRangeFilter(rangeValue) {
      if (!this.userLocation) return;

      const maxDistance = parseInt(rangeValue);
      const searchCenter = this.searchedLocation || this.userLocation;
      const searchLatLng = new google.maps.LatLng(searchCenter.lat, searchCenter.lng);

      this.showGeocodingProgress();

      // Load more locations if needed for larger radius
      if (maxDistance > 5) {
        try {
          const moreLocations = await this.fetchLocations(200, 0, searchCenter, maxDistance);
          const newLocations = moreLocations.locations || [];

          // Filter out locations we already have
          const existingIds = new Set(this.locations.map(loc => loc.id));
          const uniqueNewLocations = newLocations.filter(loc => !existingIds.has(loc.id));

          if (uniqueNewLocations.length > 0) {
            this.locations = [...this.locations, ...uniqueNewLocations];
            await this.geocodeNewLocations(uniqueNewLocations);
          }
        } catch (error) {
          console.error('Error loading more locations for radius filter:', error);
        }
      }

      // Filter locations within the selected radius
      this.filteredLocations = this.locations.filter(location => {
        if (!location.geocoded) return false;

        const distance = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(location.geocoded.lat, location.geocoded.lng),
          searchLatLng
        );

        const distanceInMiles = distance * 0.000621371;
        return distanceInMiles <= maxDistance;
      });

      // Sort by distance
      this.filteredLocations.sort((a, b) => {
        const distanceA = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(a.geocoded.lat, a.geocoded.lng),
          searchLatLng
        );
        const distanceB = google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(b.geocoded.lat, b.geocoded.lng),
          searchLatLng
        );
        return distanceA - distanceB;
      });

      this.hideGeocodingProgress();
      this.renderLocationsList();
      this.updateMarkers();
      this.updateLoadMoreButton();

      // Adjust map zoom based on radius
      const zoomLevels = {
        5: 13,
        10: 12,
        25: 10,
        50: 9,
        100: 8
      };
      
      this.map.setCenter(searchCenter);
      this.map.setZoom(zoomLevels[maxDistance] || 10);

      if (this.filteredLocations.length > 0) {
        this.selectLocation(this.filteredLocations[0]);
      }
    }

    showSearchSpinner() {
      const spinner = this.getElement('search-spinner');
      if (spinner) spinner.style.display = 'block';
    }

    hideSearchSpinner() {
      const spinner = this.getElement('search-spinner');
      if (spinner) spinner.style.display = 'none';
    }

    showSearchInfo() {
      const searchInfo = document.createElement('div');
      searchInfo.className = 'search-info';
      searchInfo.innerHTML = `
        <div><strong>Search location:</strong> ${this.searchedLocation.address}</div>
        <div>Showing ${this.filteredLocations.length} location(s) nearby</div>
      `;

      const mapContainer = this.getElement('google-map');
      if (mapContainer) {
        const existingInfo = mapContainer.querySelector('.search-info');
        if (existingInfo) {
          existingInfo.remove();
        }
        mapContainer.appendChild(searchInfo);
      }
    }

    hideSearchInfo() {
      const searchInfo = document.querySelector('.search-info');
      if (searchInfo) {
        searchInfo.remove();
      }
    }

    hideMapLoading() {
      const loading = this.getElement('map-loading');
      if (loading) {
        loading.style.display = 'none';
      }
    }

    showError(message) {
      console.error('Store Locator Error:', message);
    }

    getElement(id) {
      const fullId = this.config.blockId ? `${this.config.blockId}-${id}` : id;
      return document.getElementById(fullId);
    }

    async makeProxyRequest(endpoint) {
      try {
        const response = await fetch(`/apps/h1-store-locator/${endpoint}`, {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error('Authentication failed. Please ensure the app is properly installed.');
          } else if (response.status === 404) {
            throw new Error('Endpoint not found. Please check your app configuration.');
          } else {
            throw new Error(`Server error: ${response.status}`);
          }
        }

        return await response.json();
      } catch (error) {
        console.error(`Proxy request failed for ${endpoint}:`, error);
        throw error;
      }
    }

    shouldShowLoading() {
      if (!this.isMapLoaded) return true;

      if (this.locations && this.locations.length > 0 && this.isGeocodingInProgress) return true;

      if (this.isSearching) return true;

      return false;
    }

    getLoadingMessage() {
      if (this.isSearching) return 'Searching locations...';
      if (!this.isMapLoaded) return 'Loading map...';
      if (this.isGeocodingInProgress) return 'Geocoding locations...';
      return 'Loading...';
    }

    mapApiToAppFormat(apiData) {
      if (!apiData) return {};

      return {
        theme: {
          color: {
            primary: apiData.themePrimaryColor || '#000000',
            secondary: apiData.themeSecondaryColor || '#5230f9'
          },
          primary_font: apiData.themePrimaryFont || 'Menlo',
          secondary_font: apiData.themeSecondaryFont || 'Menlo'
        },
        map: {
          width: apiData.mapWidth || '800px',
          height: apiData.mapHeight || '600px',
          zoom: apiData.mapZoomLevel || 12,
          center: apiData.mapCenter || '39.7392,-104.9903'
        },
        marker: {
          custom: apiData.markerCustom || '',
          preset: apiData.markerPreset || 'default',
          width: apiData.markerWidth || '36',
          height: apiData.markerHeight || '36',
          color: apiData.markerColor || '#5230f9'
        },
        popup: {
          background_color: apiData.popupBackgroundColor || '#ffffff',
          show_border: apiData.popupShowBorder !== false,
          border_color: apiData.popupBorderColor || '#e5e7eb',
          border_radius: apiData.popupBorderRadius || 8,
          font_color: {
            primary: apiData.popupPrimaryColor || '#111827',
            secondary: apiData.popupSecondaryColor || '#6b7280'
          },
          shadow: {
            enabled: apiData.popupShadowEnabled !== false,
            color: apiData.popupShadowColor || '#000000',
            transparency: apiData.popupShadowtransparency || 15,
            blur: apiData.popupShadowBlurRadius || 12,
            x: apiData.popupShadowX || 0,
            y: apiData.popupShadowY || 4
          }
        }
      };
    }
  }

  window.StoreLocator = StoreLocator;

  if (window.StoreLocator) {
    document.addEventListener('DOMContentLoaded', function() {
      const locatorElement = document.getElementById('dynamic-store-locator');
      if (locatorElement) {
        locatorElement.style.display = 'block';
      }
    });
  }
})();