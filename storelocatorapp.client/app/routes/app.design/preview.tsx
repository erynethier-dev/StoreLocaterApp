import {useState, useEffect, useRef} from 'react';
import {
  Page,
  Layout,
  BlockStack,
  Box,
  Tabs,
  Card,
  Listbox,
  Icon,
  InlineStack,
  Text,
  Divider,
  Bleed,
  TextField,
  Select,
  Badge,
  Scrollable,
  Banner,
  Spinner,
} from "@shopify/polaris";

import {
  SearchIcon,
  FilterIcon,
} from "@shopify/polaris-icons";

import { MapPreviewerProps } from './defines';
import { useAppBridge } from '@shopify/app-bridge-react';
import { hexToRgb } from "@shopify/polaris";

import { MapPreviewerLeft } from "./preview_left";
import { MapPreviewerRight } from "./preview_right";
import { CustomPopupOverlay } from './custom_popup_overlay';

import { getSessionToken } from 'app/get-session-token';
import createApp from '@shopify/app-bridge';
const GOOGLE_MAPS_API_KEY = 'AIzaSyBmUUucBQ3RyqaUkW5GD7ywpl2b6tihUgg'; 

export const MapPreviewer = ({settings, locations = []} : MapPreviewerProps) => {
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchedLocation, setSearchedLocation] = useState(null);
  const [filteredLocations, setFilteredLocations] = useState(locations);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [activeMarker, setActiveMarker] = useState(null);
  const [geocodedLocations, setGeocodedLocations] = useState(new Map());
  const [isGeocodingComplete, setIsGeocodingComplete] = useState(false);
  const [isGeocodingInProgress, setIsGeocodingInProgress] = useState(false);
  
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const geocoderRef = useRef(null);
  const placesServiceRef = useRef(null);
  const popupOverlayRef = useRef<CustomPopupOverlay | null>(null);
  
  const formatAddressForGeocoding = (address) => {
    if (!address) return null;
    
    const parts = [];
    if (address.address1) parts.push(address.address1);
    if (address.address2) parts.push(address.address2);
    if (address.city) parts.push(address.city);
    if (address.state) parts.push(address.state);
    if (address.zipcode) parts.push(address.zipcode);
    
    return parts.join(', ');
  };

  const geocodeLocation = async (location) => {
    // Check if lat/lng already exists in the location data
    if (location.latitude && location.longitude) {
      const lat = parseFloat(location.latitude);
      const lng = parseFloat(location.longitude);
      
      if (!isNaN(lat) && !isNaN(lng)) {
        return {
          lat: lat,
          lng: lng,
          formatted_address: formatAddressForGeocoding(location.address)
        };
      }
    }

    // If no lat/lng or invalid values, geocode the address
    if (!geocoderRef.current || !location.address) {
      return null;
    }

    const addressString = formatAddressForGeocoding(location.address);
    if (!addressString) return null;

    try {
      const result = await new Promise((resolve, reject) => {
        geocoderRef.current.geocode(
          { address: addressString },
          (results, status) => {
            if (status === 'OK' && results[0]) {
              resolve(results[0]);
            } else {
              console.warn(`Geocoding failed for ${addressString}:`, status);
              reject(new Error(`Geocoding failed: ${status}`));
            }
          }
        );
      });

      const geocodedCoords = {
        lat: result.geometry.location.lat(),
        lng: result.geometry.location.lng(),
        formatted_address: result.formatted_address
      };

      // Update the location with geocoded coordinates
      updateLocationWithCoordinates(location, geocodedCoords.lat, geocodedCoords.lng);

      return geocodedCoords;
    } catch (error) {
      console.error(`Error geocoding location ${location.id}:`, error);
      return null;
    }
  };

  const updateLocationWithCoordinates = async (location, lat, lng) => {
    const shopify = useAppBridge();
    
    try {
      const token = await getSessionToken(createApp({ 
          apiKey: shopify.config.apiKey, 
          host: shopify.config?.host, 
          forceRedirect: true 
        }));
      
      const updatedLocation = {
        ...location,
        latitude: lat.toString(),
        longitude: lng.toString()
      };

      const response = await fetch(`${process.env.API_DOMAIN}/api/Locations`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updatedLocation)
      });

      if (!response) {
        console.log(`Updated location ${location.id} with coordinates: ${lat}, ${lng}`);
      } else {
        console.error(`Failed to update location ${location.id} with coordinates`);
      }
    } catch (error) {
      console.error(`Error updating location ${location.id} with coordinates:`, error);
    }
  };

  const geocodeAllLocations = async () => {
    if (!geocoderRef.current || locations.length === 0) {
      console.log('Geocoding skipped: no geocoder or no locations');
      setIsGeocodingComplete(true);
      return;
    }

    console.log('Starting to geocode locations...');
    setIsGeocodingInProgress(true);
    const geocodedMap = new Map();

    const batchSize = 5;
    for (let i = 0; i < locations.length; i += batchSize) {
      const batch = locations.slice(i, i + batchSize);

      const batchPromises = batch.map(async (location) => {
        const coords = await geocodeLocation(location);
        if (coords) {
          geocodedMap.set(location.id, coords);
        }
        return { locationId: location.id, coords };
      });

      await Promise.all(batchPromises);

      if (i + batchSize < locations.length) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }

    setGeocodedLocations(geocodedMap);
    setIsGeocodingComplete(true);
    setIsGeocodingInProgress(false);
    console.log('Geocoding complete:', geocodedMap);
  };
  
  useEffect(() => {
    if (locations && locations.length > 0 && !selectedLocation) {
      setSelectedLocation(locations[0]);
      setFilteredLocations(locations);
    } else if (locations && locations.length === 0) {
      setSelectedLocation(null);
      setFilteredLocations([]);
    }
  }, [locations]);
  
  // Load Google Maps
  useEffect(() => {
    // If Google Maps is already loaded
    if (window.google?.maps) {
      setIsMapLoaded(true);
      initMap();
      return;
    }
    
    // Function to initialize the map
    function initMap() {
      if (!mapRef.current) return;
      
      try {
        const mapOptions = {
          zoom: parseInt(settings.map.zoom) || 15,
          center: { lat: 39.7392, lng: -104.9903 }, // Default to Denver
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          zoomControl: true,
          zoomControlOptions: {
            position: window.google.maps.ControlPosition.RIGHT_CENTER
          },
          gestureHandling: 'cooperative'
        };
        
        mapInstanceRef.current = new window.google.maps.Map(mapRef.current, mapOptions);
        
        geocoderRef.current = new window.google.maps.Geocoder();
        placesServiceRef.current = new window.google.maps.places.PlacesService(mapInstanceRef.current);
        
        mapInstanceRef.current.addListener('click', (event) => {
          setShowPopup(false);
          setActiveMarker(null);
          
          if (popupOverlayRef.current) {
            popupOverlayRef.current.remove();
            popupOverlayRef.current = null;
          }
        });
        
        // Note: Geocoding is now handled in a separate useEffect that waits for locations
        
      } catch (err) {
        console.error('Error initializing map:', err);
        setError('Failed to initialize map. Please try again later.');
      }
    }
    
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,geometry`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      setIsMapLoaded(true);
      initMap();
    };
    script.onerror = () => {
      setError('Failed to load Google Maps. Please check your internet connection and try again.');
    };
    
    document.head.appendChild(script);
    
    return () => {
      // Clean up markers when component unmounts
      if (markersRef.current) {
        markersRef.current.forEach(marker => marker.setMap(null));
      }
      if (popupOverlayRef.current) {
        popupOverlayRef.current.remove();
        popupOverlayRef.current = null;
      }
    };
  }, []);

  // Start geocoding when both map is loaded and locations are available
  useEffect(() => {
    if (isMapLoaded && locations && locations.length > 0 && !isGeocodingComplete && !isGeocodingInProgress) {
      console.log('Map loaded and locations available, starting geocoding...');
      geocodeAllLocations();
    } else if (isMapLoaded && locations && locations.length === 0) {
      // If no locations, mark geocoding as complete to show the map
      console.log('No locations to geocode, marking as complete');
      setIsGeocodingComplete(true);
    }
  }, [isMapLoaded, locations, isGeocodingComplete, isGeocodingInProgress]);

  // Update markers when geocoding is complete
  useEffect(() => {
    if (isMapLoaded && isGeocodingComplete && filteredLocations.length > 0) {
      updateAllMarkers();
      
      // Always center map on first location with proper zoom
      if (filteredLocations.length > 0) {
        const firstLocationCoords = getLocationPosition(filteredLocations[0]);
        if (firstLocationCoords) {
          mapInstanceRef.current.setCenter(firstLocationCoords);
          mapInstanceRef.current.setZoom(parseInt(settings.map.zoom) || 15);
        }
      }
    }
  }, [isGeocodingComplete, filteredLocations, isMapLoaded, settings.map.zoom]);

  const getEffectiveMarkerSettings = (location) => {
    if (location && location.marker) {
      return {
        ...settings.marker,
        ...location.marker,
        width: location.marker.width || settings.marker.width,
        height: location.marker.height || settings.marker.height,
        color: location.marker.color || settings.marker.color,
        preset: location.marker.preset || settings.marker.preset,
        custom: location.marker.custom || settings.marker.custom
      };
    }
    return settings.marker;
  };

  const createMarkerIcon = (location) => {
    const markerSettings = getEffectiveMarkerSettings(location);

    if (markerSettings.preset === 'custom' && markerSettings.custom.trim() !== '') {
      return {
        url: markerSettings.custom,
        scaledSize: new window.google.maps.Size(
          parseInt(markerSettings.width) || 32,
          parseInt(markerSettings.height) || 32
        ),
        anchor: new window.google.maps.Point(
          (parseInt(markerSettings.width) || 32) / 2,
          parseInt(markerSettings.height) || 32
        )
      };
    } else {
      let svgPath;
      
      switch (markerSettings.preset) {
        case "default":
          svgPath = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M28.449 25.455c5.815-5.817 5.821-15.268 0-21.09-5.815-5.817-15.264-5.823-21.085 0-5.816 5.816-5.822 15.267 0 21.09L17.906 36 28.45 25.455Zm-5.682-5.715c2.485-2.76 2.665-6.994 0-9.66a6.83 6.83 0 0 0-9.659 0 6.835 6.835 0 0 0 0 9.66c2.666 2.666 7.173 2.76 9.659 0Z" fill="${markerSettings.color}"/></svg>`;
          break;
        case "pin":
          svgPath = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><circle cx="18" cy="8.25" r="8.25" fill="${markerSettings.color}"/><path d="M16.5 18h3v14.364L18 36l-1.5-3.636V18Z" fill="${markerSettings.color}"/></svg>`
          break;
        case "starred":
          svgPath = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M0 2.531A2.531 2.531 0 0 1 2.531 0H33.47A2.531 2.531 0 0 1 36 2.531V26.27a2.531 2.531 0 0 1-2.531 2.531H2.53A2.531 2.531 0 0 1 0 26.269V2.53ZM17.381 5.73a.747.747 0 0 1 1.238 0l2.757 4.054a.751.751 0 0 0 .407.298l4.679 1.39c.505.15.703.765.382 1.186l-2.975 3.895a.76.76 0 0 0-.155.482l.134 4.914a.751.751 0 0 1-1 .733l-4.597-1.647a.745.745 0 0 0-.502 0l-4.596 1.647a.751.751 0 0 1-1.001-.733l.134-4.914a.76.76 0 0 0-.155-.482l-2.975-3.895a.758.758 0 0 1 .382-1.186l4.68-1.39a.751.751 0 0 0 .406-.298L17.38 5.73Z" fill="${markerSettings.color}"/><path d="m19.364 35.444 6.35-6.644H10.286l6.35 6.644a1.95 1.95 0 0 0 2.728 0Z" fill="${markerSettings.color}"/></svg>`
          break;
        case "flag":
          svgPath = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path d="M29.143 10.286 12 18.857V1.714l17.143 8.572Z" fill="${markerSettings.color}"/><rect x="8.571" width="3.429" height="36" rx="1.714" fill="${markerSettings.color}"/></svg>`
          break;
        case "banner":
          svgPath = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path d="M6 2.25A2.25 2.25 0 0 1 8.25 0h19.5A2.25 2.25 0 0 1 30 2.25v19.886a4.5 4.5 0 0 1-1.318 3.182l-9.091 9.091a2.25 2.25 0 0 1-3.182 0l-9.091-9.091A4.5 4.5 0 0 1 6 22.136V2.25Z" fill="${markerSettings.color}"/></svg>`
          break;
        default:
          svgPath = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M28.449 25.455c5.815-5.817 5.821-15.268 0-21.09-5.815-5.817-15.264-5.823-21.085 0-5.816 5.816-5.822 15.267 0 21.09L17.906 36 28.45 25.455Zm-5.682-5.715c2.485-2.76 2.665-6.994 0-9.66a6.83 6.83 0 0 0-9.659 0 6.835 6.835 0 0 0 0 9.66c2.666 2.666 7.173 2.76 9.659 0Z" fill="${markerSettings.color}"/></svg>`
          break;
      }

      const svgIconUrl = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svgPath);

      return {
        url: svgIconUrl,
        scaledSize: new window.google.maps.Size(
          parseInt(markerSettings.width) || 36,
          parseInt(markerSettings.height) || 36
        ),
      }
    }
  };

  const handleMarkerClick = (location, marker, event) => {
    setSelectedLocation(location);
    setActiveMarker(marker);
    
    if (popupOverlayRef.current) {
      popupOverlayRef.current.remove();
      popupOverlayRef.current = null;
    }
    
    const markerPosition = marker.getPosition();
    const markerSettings = getEffectiveMarkerSettings(location);
    const markerHeight = parseInt(markerSettings.height) || 32;
    
    popupOverlayRef.current = new CustomPopupOverlay(
      markerPosition,
      settings,
      location,
      markerHeight,
      mapInstanceRef.current
    );
    
    setShowPopup(true);
  };

  const updateAllMarkers = () => {
    if (!mapInstanceRef.current || !isMapLoaded) return;

    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    filteredLocations.forEach((location, index) => {
      const position = getLocationPosition(location);
      
      if (!position) {
        console.warn(`No position found for location ${location.id}`);
        return;
      }

      const markerOptions = {
        position,
        map: mapInstanceRef.current,
        title: location.location,
        animation: window.google.maps.Animation.DROP,
      };

      const customIcon = createMarkerIcon(location);
      if (customIcon) {
        markerOptions.icon = customIcon;
      }

      const marker = new window.google.maps.Marker(markerOptions);
      
      marker.addListener('click', (event) => {
        handleMarkerClick(location, marker, event);
      });
      
      markersRef.current.push(marker);
    });
  };

  useEffect(() => {
    if (isMapLoaded && isGeocodingComplete) {
      updateAllMarkers();
    }
  }, [filteredLocations, isMapLoaded, settings.marker, isGeocodingComplete]);

  // Add this new useEffect to update popup when settings change
  useEffect(() => {
    if (popupOverlayRef.current && selectedLocation && showPopup) {
      // Update the existing popup with new settings
      popupOverlayRef.current.updateSettings(settings);
    }
  }, [settings, selectedLocation, showPopup]);
  
  useEffect(() => {
    if (!isMapLoaded || !mapInstanceRef.current || !selectedLocation || !isGeocodingComplete) return;
    
    const position = getLocationPosition(selectedLocation);
    if (!position) return;

    mapInstanceRef.current.setCenter(position);
    
    const markerIndex = filteredLocations.findIndex(loc => loc.id === selectedLocation.id);
    if (markerIndex !== -1 && markersRef.current[markerIndex]) {
      const marker = markersRef.current[markerIndex];
      setTimeout(() => {
        handleMarkerClick(selectedLocation, marker, null);
      }, 300);
    }
  }, [selectedLocation, isMapLoaded, isGeocodingComplete]);

  const searchForLocation = async (searchQuery) => {
    if (!searchQuery.trim() || !geocoderRef.current || !mapInstanceRef.current) {
      setFilteredLocations(locations);
      setSearchedLocation(null);
      setShowPopup(false);
      
      if (popupOverlayRef.current) {
        popupOverlayRef.current.remove();
        popupOverlayRef.current = null;
      }
      
      return;
    }

    setIsSearching(true);
    setShowPopup(false);
    
    if (popupOverlayRef.current) {
      popupOverlayRef.current.remove();
      popupOverlayRef.current = null;
    }
    
    try {
      const geocodeResult = await new Promise((resolve, reject) => {
        geocoderRef.current.geocode(
          { address: searchQuery },
          (results, status) => {
            if (status === 'OK' && results[0]) {
              resolve(results[0]);
            } else {
              reject(new Error('Location not found'));
            }
          }
        );
      });

      const searchCenter = geocodeResult.geometry.location;
      setSearchedLocation({
        lat: searchCenter.lat(),
        lng: searchCenter.lng(),
        address: geocodeResult.formatted_address
      });

      mapInstanceRef.current.setCenter(searchCenter);
      mapInstanceRef.current.setZoom(12);

      const filteredByDistance = locations.filter(location => {
        const locationPos = getLocationPosition(location);
        if (!locationPos) return false;
        
        const distance = window.google.maps.geometry.spherical.computeDistanceBetween(
          new window.google.maps.LatLng(locationPos.lat, locationPos.lng),
          searchCenter
        );
        
        const distanceInMiles = distance * 0.000621371;
        return distanceInMiles <= 50;
      });

      const sortedLocations = filteredByDistance.sort((a, b) => {
        const posA = getLocationPosition(a);
        const posB = getLocationPosition(b);
        if (!posA || !posB) return 0;
        
        const distanceA = window.google.maps.geometry.spherical.computeDistanceBetween(
          new window.google.maps.LatLng(posA.lat, posA.lng),
          searchCenter
        );
        const distanceB = window.google.maps.geometry.spherical.computeDistanceBetween(
          new window.google.maps.LatLng(posB.lat, posB.lng),
          searchCenter
        );
        return distanceA - distanceB;
      });

      setFilteredLocations(sortedLocations);
      
      if (sortedLocations.length > 0) {
        setSelectedLocation(sortedLocations[0]);
      }

    } catch (error) {
      console.error('Search error:', error);
      setFilteredLocations(locations);
      setSearchedLocation(null);
    } finally {
      setIsSearching(false);
    }
  };
  
  // Updated helper function to get location position from geocoded data
  const getLocationPosition = (location) => {
    // First try to get geocoded coordinates (which now includes both backend and API geocoded data)
    const geocodedCoords = geocodedLocations.get(location.id);

    if (geocodedCoords) {
      return {
        lat: geocodedCoords.lat,
        lng: geocodedCoords.lng
      };
    }
    
    // Second fallback: check if coordinates exist directly in location data
    if (location.latitude && location.longitude) {
      const lat = parseFloat(location.latitude);
      const lng = parseFloat(location.longitude);
      
      if (!isNaN(lat) && !isNaN(lng)) {
        return { lat, lng };
      }
    }
    
    // Final fallback to default coordinates if everything else failed
    console.warn(`No valid coordinates found for location ${location.id}, using fallback`);
    const id = location.id.startsWith('r_') ? location.id.slice(4) : location.id;
    const locationNum = Number(id) || 0;
    const offset = locationNum * 0.001;
    return {
      lat: 39.7392 + offset,
      lng: -104.9903 + offset,
    };
  };
  
  const handleSelectLocation = (location) => {
    setSelectedLocation(location);
  };
  
  const handleSearchChange = (value) => {
    setSearchTerm(value);

    clearTimeout(window.searchTimeout);
    window.searchTimeout = setTimeout(() => {
      if (value.trim()) {
        searchForLocation(value);
      } else {
        setFilteredLocations(locations);
        setSearchedLocation(null);
        setShowPopup(false);
        
        if (popupOverlayRef.current) {
          popupOverlayRef.current.remove();
          popupOverlayRef.current = null;
        }
        
        if (mapInstanceRef.current && locations.length > 0) {
          const position = getLocationPosition(locations[0]);
          if (position) {
            mapInstanceRef.current.setCenter(position);
          }
        }
      }
    }, 500);
  };

  const calculateDistance = (location) => {
    if (!searchedLocation || !window.google?.maps?.geometry) {
      return '25 miles away';
    }

    const locationPos = getLocationPosition(location);
    if (!locationPos) return '25 miles away';
    
    const distance = window.google.maps.geometry.spherical.computeDistanceBetween(
      new window.google.maps.LatLng(locationPos.lat, locationPos.lng),
      new window.google.maps.LatLng(searchedLocation.lat, searchedLocation.lng)
    );
    
    const distanceInMiles = Math.round(distance * 0.000621371);
    return `${distanceInMiles} miles away`;
  };

  // Determine if we should show loading state
  const shouldShowLoading = () => {
    // Show loading if map is not loaded
    if (!isMapLoaded) return true;
    
    // Show loading if we have locations but geocoding is in progress
    if (locations && locations.length > 0 && isGeocodingInProgress) return true;
    
    // Show loading if user is searching
    if (isSearching) return true;
    
    return false;
  };

  // Determine loading message
  const getLoadingMessage = () => {
    if (isSearching) return 'Searching locations...';
    if (!isMapLoaded) return 'Loading map...';
    if (isGeocodingInProgress) return 'Geocoding addresses...';
    return 'Loading...';
  };

  return (
    <Box background='bg-surface-secondary'>
      <div className='design-previewer-wrap'>
        <div className='design-previewer'>
          <MapPreviewerLeft 
            settings={settings} 
            locations={filteredLocations}
            selectedLocation={selectedLocation}
            onSelectLocation={handleSelectLocation}
            onSearchChange={handleSearchChange}
            searchTerm={searchTerm}
            isSearching={isSearching}
            calculateDistance={calculateDistance}
          />
          
          <div className='panel panel--map' style={{
            width: settings.map.width, 
            height: settings.map.height,
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div 
              ref={mapRef} 
              style={{
                width: '100%', 
                height: '100%',
                position: 'relative'
              }}
            />

            {shouldShowLoading() && (
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255, 255, 255, 0.7)',
                zIndex: 10
              }}>
                <InlineStack gap="400" align="center">
                  <Spinner size="large" />
                  <Text as="p" variant="bodyMd">
                    {getLoadingMessage()}
                  </Text>
                </InlineStack>
              </div>
            )}
            
            {error && (
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255, 255, 255, 0.9)',
                zIndex: 10
              }}>
                <Banner status="critical">
                  <p>{error}</p>
                </Banner>
              </div>
            )}
            
            {searchedLocation && (
              <div style={{
                position: 'absolute',
                top: '10px',
                left: '10px',
                background: 'white',
                padding: '10px',
                borderRadius: '5px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                zIndex: 5,
                maxWidth: '300px'
              }}>
                <Text as="p" variant="bodyXs">
                  <strong>Search location:</strong> {searchedLocation.address}
                </Text>
                <Text as="p" variant="bodyXs">
                  Showing {filteredLocations.length} location(s) nearby
                </Text>
              </div>
            )}
          </div>
        </div>
      </div>
    </Box>
  );
}