import { useAppBridge } from "@shopify/app-bridge-react";
import {
  Layout,
  Button,
  Card,
  FormLayout,
  Text,
  TextField,
  Select,
  BlockStack,
  Divider,
  Box,
  Tabs,
  InlineGrid,
  InlineStack,
  Icon,
} from "@shopify/polaris";

import {
  InfoIcon,
  ClipboardIcon,
} from '@shopify/polaris-icons';

interface PrimaryDomain {
  primaryDomain: string;
  mapDesignerSettings: any;
}

export function Installation({ primaryDomain, mapDesignerSettings }: PrimaryDomain) {
  const shopify = useAppBridge();
  const shopDomain = shopify?.config.shop;

  const codeObj = `
    <div class="store-locator-block page-width" data-block-id="embed-locator" data-google-api-key="AIzaSyBmjzIkjmS4_-NRI1eXb2d9QeakFrd5FnM" data-enable-search="true" data-enable-filters="true" data-default-zoom="12" data-shop-domain="${primaryDomain}">
    <div class="store-locator-container" style="max-width:1200px;width:100%;height:600px;margin:20px auto;border-radius:12px;overflow:hidden;background:#f8f9fa;box-shadow:0 4px 6px rgba(0,0,0,0.1);font-family:${mapDesignerSettings?.theme?.primary_font || "'Segoe UI',Tahoma,Geneva,Verdana,sans-serif"};--primary-text-color:${mapDesignerSettings?.theme?.color?.primary||'#111827'};--secondary-text-color:${mapDesignerSettings?.theme?.color?.secondary || '#6b7280'};--primary-font:${mapDesignerSettings?.theme?.primary_font || "'Segoe UI',Tahoma,Geneva,Verdana,sans-serif"};--secondary-font:${mapDesignerSettings?.theme?.secondary_font || "'Segoe UI',Tahoma,Geneva,Verdana,sans-serif"};">
      <div class="store-locator-sidebar" style="width:300px;background:white;border-right:1px solid #e5e7eb">
        <div class="search-controls">
          <div class="search-input-wrapper">
            <input type="text" id="embed-location-search-embed-locator" placeholder="Enter Address or Zip Code" class="location-search-input"/>
            <div class="search-spinner" id="embed-search-spinner-embed-locator" style="display:none"><div class="spinner"></div></div>
          </div>
          <div class="filter-controls">
            <select id="embed-tag-filter-embed-locator" class="tag-filter-select"><option value="all">All Tags</option></select>
            <select id="embed-range-filter-embed-locator" class="range-filter-select">
              <option value="5">5 miles</option><option value="10">10 miles</option><option value="25">25 miles</option><option value="50" selected>50 miles</option><option value="100">100 miles</option>
            </select>
          </div>
        </div>
        <div class="locations-list" id="embed-locations-list-embed-locator">
          <div class="loading-placeholder"><div class="spinner"></div><div class="loading-text">Loading locations...</div></div>
        </div>
        <div class="search-tip" id="embed-search-tip-embed-locator">💡 Search by address, city, or zip code to find nearby locations</div>
      </div>
      <div class="map-container" id="embed-map-container-embed-locator" style="flex:1">
        <div id="embed-google-map-embed-locator" class="google-map"></div>
        <div class="map-loading" id="embed-map-loading-embed-locator">
          <div class="loading-spinner"></div><div class="loading-text">Loading map...</div>
        </div>
      </div>
    </div>
  </div>

  <style>
  .store-locator-container{display:flex;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background:#f8f9fa;border-radius:10px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.1);margin:20px 0;position:relative}
  .store-locator-sidebar{width:300px;background:white;border-right:1px solid #e5e7eb;display:flex;flex-direction:column;max-height:600px;z-index:2}
  .search-controls{padding:20px;border-bottom:1px solid #e5e7eb}
  .search-input-wrapper{position:relative;margin-bottom:10px}
  .location-search-input{width:100%;padding:12px 40px 12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;outline:none;transition:border-color 0.2s,box-shadow 0.2s;box-sizing:border-box}
  .location-search-input:focus{border-color:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,0.1)}
  .search-spinner{position:absolute;right:12px;top:50%;transform:translateY(-50%)}
  .spinner,.loading-spinner{width:20px;height:20px;border:2px solid #f3f4f6;border-top:2px solid #3b82f6;border-radius:50%;animation:spin 1s linear infinite}
  @keyframes spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}
  .filter-controls{display:flex;gap:10px;width:100%}
  .tag-filter-select{flex:2;min-width:0;max-width:180px;padding:8px 12px;border:1px solid #d1d5db;border-radius:6px;font-size:14px;background:white;outline:none;transition:border-color 0.2s;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .range-filter-select{flex:1;min-width:100px;padding:8px 12px;border:1px solid #d1d5db;border-radius:6px;font-size:14px;background:white;outline:none;transition:border-color 0.2s;box-sizing:border-box}
  .tag-filter-select:focus,.range-filter-select:focus{border-color:#3b82f6;box-shadow:0 0 0 2px rgba(59,130,246,0.1)}
  .locations-list{flex:1;overflow-y:auto;padding:1rem}
  .locations-list::-webkit-scrollbar{width:8px}
  .locations-list::-webkit-scrollbar-track{background:#f1f1f1}
  .locations-list::-webkit-scrollbar-thumb{background:#c1c1c1;border-radius:4px}
  .locations-list::-webkit-scrollbar-thumb:hover{background:#a8a8a8}
  .location-item{padding:12px;border:1px solid #e5e7eb;border-radius:8px;margin-bottom:8px;cursor:pointer;transition:all 0.2s ease;background:white}
  .location-item:hover{background-color:#f9fafb}
  .location-item.selected{border-color:#5230f9;background-color:#f8faff;box-shadow:0 2px 8px rgba(82,48,249,0.1)}
  .location-name{font-weight:600;font-size:14px;color:var(--primary-text-color,#111827);margin-bottom:4px;font-family:var(--primary-font,'Segoe UI',Tahoma,Geneva,Verdana,sans-serif)}
  .location-address{font-size:12px;color:var(--secondary-text-color,#6b7280);margin-bottom:4px;line-height:1.4;font-family:var(--secondary-font,'Segoe UI',Tahoma,Geneva,Verdana,sans-serif)}
  .location-phone{font-size:12px;color:var(--secondary-text-color,#6b7280);margin-bottom:6px;font-family:var(--secondary-font,'Segoe UI',Tahoma,Geneva,Verdana,sans-serif)}
  .tag-badge{display:inline-block;background-color:#f3f4f6;color:#374151;padding:2px 8px;border-radius:12px;font-size:11px;margin-right:4px;margin-bottom:2px;border:1px solid #e5e7eb;font-weight:500;font-family:var(--secondary-font,'Segoe UI',Tahoma,Geneva,Verdana,sans-serif)}
  .location-phone a{color:inherit;text-decoration:none}
  .location-phone a:hover{text-decoration:underline}
  .location-tags{display:flex;flex-wrap:wrap;gap:6px}
  .search-tip{padding:16px 20px;font-size:12px;color:#6b7280;text-align:center;background-color:#f9fafb;border-top:1px solid #e5e7eb;line-height:1.4}
  .map-container{flex:1;position:relative;min-height:600px}
  .google-map{width:100%;height:100%}
  .map-loading{position:absolute;top:0;left:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(255,255,255,0.9);z-index:10}
  .loading-placeholder{padding:40px 20px;text-align:center;color:#6b7280;display:flex;flex-direction:column;align-items:center;gap:15px}
  .loading-text{margin-top:10px;font-size:14px;color:#6b7280}
  .no-locations{padding:40px 20px;text-align:center;color:#6b7280}
  .search-info{position:absolute;top:10px;left:10px;background:white;padding:10px 15px;border-radius:6px;box-shadow:0 2px 4px rgba(0,0,0,0.1);z-index:5;max-width:300px;font-size:12px;border:1px solid #e5e7eb}
  .search-info strong{color:#111827}
  .error-message{padding:20px;text-align:center;color:#dc2626;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;margin:20px}
  @media (max-width:768px){
  .store-locator-container{flex-direction:column;margin:10px 0;height:auto!important;max-width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw)}
  .google-map{height:inherit}
  .store-locator-sidebar{width:100%!important;border-right:none;border-bottom:none;display:flex;flex-direction:column}
  .search-controls{order:1;padding:15px;border-bottom:1px solid #e5e7eb}
  .map-container{order:2;height:400px;min-height:400px;width:100%}
  .locations-list{order:3;max-height:300px;padding:1rem}
  .search-tip{order:4}
  .filter-controls{flex-direction:row;gap:8px;width:100%}
  .tag-filter-select{flex:2;max-width:60%}
  .range-filter-select{flex:1;max-width:40%;min-width:90px}
  .location-item{padding:14px 15px}
  .location-name{font-size:15px}
  .search-info{position:relative;top:auto;left:auto;margin:10px;max-width:none}
  }
  @media (max-width:480px){
  .store-locator-container{margin:5px 0;border-radius:8px}
  .search-controls{padding:12px}
  .location-item{padding:12px}
  .location-name{font-size:14px}
  .location-address,.location-phone{font-size:13px}
  .tag-badge{font-size:11px;padding:1px 6px}
  }
  @media (prefers-reduced-motion:reduce){
  .spinner,.loading-spinner{animation:none}
  .location-item{transition:none}
  .location-search-input,.tag-filter-select,.range-filter-select{transition:none}
  }
  </style>

  <script>
  (function(){'use strict';class EmbedStoreLocator{constructor(){this.userLocation=null;this.hasMoreLocations=true;this.currentOffset=0;this.totalLocationsCount=0;this.map=null;this.geocoder=null;this.markers=[];this.locations=[];this.filteredLocations=[];this.selectedLocation=null;this.searchedLocation=null;this.currentInfoWindow=null;this.mapSettings={};this.appUrl='';this.shopDomain='${primaryDomain}';this.googleMapsApiKey='AIzaSyBmjzIkjmS4_-NRI1eXb2d9QeakFrd5FnM';this.isMapLoaded=false;this.config={defaultZoom:${mapDesignerSettings?.map?.zoom || 12},mapDesignerSettings:{}}}init(){this.loadGoogleMaps()}loadGoogleMaps(){if(window.google&&window.google.maps){this.initializeMap();return}if(window.embedStoreLocatorLoadingMaps){window.addEventListener('embed-google-maps-loaded',()=>{this.initializeMap()});return}window.embedStoreLocatorLoadingMaps=true;const script=document.createElement('script');script.src=\`https://maps.googleapis.com/maps/api/js?key=\${this.googleMapsApiKey}&libraries=places,geometry&callback=initEmbedGoogleMapsCallback\`;script.async=true;script.defer=true;window.initEmbedGoogleMapsCallback=()=>{window.embedStoreLocatorLoadingMaps=false;window.dispatchEvent(new CustomEvent('embed-google-maps-loaded'));this.initializeMap()};document.head.appendChild(script)}async initializeMap(){const mapElement=document.getElementById('embed-google-map-embed-locator');if(!mapElement)return;try{await this.getUserLocation();const designerZoom=this.config.mapDesignerSettings?.map?.zoom;const finalZoom=designerZoom?parseInt(designerZoom):this.config.defaultZoom;const mapCenter=this.userLocation||{lat:39.7392,lng:-104.9903};this.map=new google.maps.Map(mapElement,{zoom:finalZoom,center:mapCenter,mapTypeControl:false,streetViewControl:false,fullscreenControl:false,zoomControl:true,gestureHandling:'cooperative'});this.initializeAutocomplete();this.geocoder=new google.maps.Geocoder();this.isMapLoaded=true;this.hideMapLoading();this.loadData();this.bindEvents()}catch(error){console.error('Error initializing map:',error)}}async getUserLocation(){return new Promise((resolve)=>{if(navigator.geolocation){navigator.geolocation.getCurrentPosition((position)=>{this.userLocation={lat:position.coords.latitude,lng:position.coords.longitude};resolve(this.userLocation)},()=>{this.getUserLocationFromIP().then(resolve)})}else{this.getUserLocationFromIP().then(resolve)}})}async getUserLocationFromIP(){try{const response=await fetch('https://ipapi.co/json/');const data=await response.json();this.userLocation={lat:data.latitude,lng:data.longitude};return this.userLocation}catch(error){console.warn('Could not get user location:',error);this.userLocation={lat:39.7392,lng:-104.9903};return this.userLocation}}initializeAutocomplete(){const searchInput=this.getElement('location-search');if(!searchInput)return;this.autocomplete=new google.maps.places.Autocomplete(searchInput,{types:['address'],componentRestrictions:{country:'us'},fields:['formatted_address','geometry','name']});this.autocompleteSelected=false;this.autocomplete.addListener('place_changed',()=>{const place=this.autocomplete.getPlace();if(!place.geometry||!place.geometry.location){console.log("No details available for input: '"+place.name+"'");return}this.autocompleteSelected=true;this.hideSearchError();this.showSearchSpinner();this.searchedLocation={lat:place.geometry.location.lat(),lng:place.geometry.location.lng(),address:place.formatted_address};this.map.setCenter(place.geometry.location);const designerZoom=this.config.mapDesignerSettings?.map?.zoom;const searchZoom=designerZoom?parseInt(designerZoom):12;this.map.setZoom(searchZoom);this.filterLocationsByDistance();this.hideSearchSpinner();setTimeout(()=>{this.autocompleteSelected=false},100)})}filterLocationsByDistance(){if(!this.searchedLocation)return;const rangeFilter=this.getElement('range-filter');const maxDistance=rangeFilter?parseInt(rangeFilter.value):25;const searchCenter=new google.maps.LatLng(this.searchedLocation.lat,this.searchedLocation.lng);const filteredByDistance=this.locations.filter(location=>{if(!location.geocoded)return false;const distance=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(location.geocoded.lat,location.geocoded.lng),searchCenter);const distanceInMiles=distance*0.000621371;return distanceInMiles<=maxDistance});this.filteredLocations=filteredByDistance.sort((a,b)=>{const distanceA=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(a.geocoded.lat,a.geocoded.lng),searchCenter);const distanceB=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(b.geocoded.lat,b.geocoded.lng),searchCenter);return distanceA-distanceB});this.showSearchInfo();this.renderLocationsList();this.updateMarkers();if(this.filteredLocations.length>0){this.selectLocation(this.filteredLocations[0]);this.centerMapOnLocation(this.filteredLocations[0])}}async loadData(){try{await this.getUserLocation();const[locations,settings]=await Promise.all([this.fetchLocations(100,0,this.userLocation,50),this.fetchSettings()]);let allLocations=locations.locations||[];this.totalLocationsCount=locations.totalCount||allLocations.length;this.hasMoreLocations=this.totalLocationsCount>allLocations.length;const planLimits=locations.planLimits||{};const currentPlan=locations.currentPlan||'basic';if(currentPlan==='basic'&&planLimits.maxLocations){allLocations=allLocations.slice(0,planLimits.maxLocations)}else if(currentPlan==='advanced'&&planLimits.maxLocations){allLocations=allLocations.slice(0,planLimits.maxLocations)}this.locations=allLocations;this.mapSettings=settings.settings||{};this.config.mapDesignerSettings=this.mapSettings;this.filteredLocations=[...this.locations];this.appUrl=locations.appUrl;this.searchedLocation=this.userLocation;this.populateTagFilter();this.renderLocationsList();await this.geocodeNearbyLocations(50);this.updateMarkers();this.renderLocationsList();if(this.userLocation){this.map.setCenter(this.userLocation);this.map.setZoom(9);if(this.filteredLocations.length>0){const bounds=new google.maps.LatLngBounds();bounds.extend(this.userLocation);this.filteredLocations.forEach(location=>{if(location.geocoded){bounds.extend(location.geocoded)}});this.map.fitBounds(bounds);const listener=google.maps.event.addListener(this.map,'bounds_changed',()=>{if(this.map.getZoom()>15){this.map.setZoom(15)}else if(this.map.getZoom()<10){this.map.setZoom(10)}google.maps.event.removeListener(listener)});this.selectLocation(this.filteredLocations[0])}}else{if(this.locations.length>0){this.selectLocation(this.locations[0]);this.centerMapOnLocation(this.locations[0])}}}catch(error){console.error('Error loading data:',error)}}centerMapOnLocation(location){if(!location||!location.geocoded)return;const designerZoom=this.config.mapDesignerSettings?.map?.zoom;const finalZoom=designerZoom?parseInt(designerZoom):this.config.defaultZoom;this.map.setCenter(location.geocoded);this.map.setZoom(finalZoom)}async geocodeNearbyLocations(radiusInMiles){if(!this.geocoder||this.locations.length===0||!this.userLocation){return}const userLatLng=new google.maps.LatLng(this.userLocation.lat,this.userLocation.lng);const locationsToGeocode=[];this.locations.forEach(location=>{if(location.latitude!==null&&location.longitude!==null){location.geocoded={lat:parseFloat(location.latitude),lng:parseFloat(location.longitude)}}else{locationsToGeocode.push(location)}});const batchSize=3;for(let i=0;i<locationsToGeocode.length;i+=batchSize){const batch=locationsToGeocode.slice(i,i+batchSize);await Promise.all(batch.map(location=>this.geocodeLocation(location)));if(i+batchSize<locationsToGeocode.length){await new Promise(resolve=>setTimeout(resolve,100))}}this.filteredLocations=this.locations.filter(location=>{if(!location.geocoded)return false;const distance=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(location.geocoded.lat,location.geocoded.lng),userLatLng);const distanceInMiles=distance*0.000621371;return distanceInMiles<=radiusInMiles})}async fetchLocations(limit=100,offset=0,userLocation=null,radius=25){let url=\`/apps/store-locator?locations=true&shop=\${this.shopDomain}&limit=\${limit}&offset=\${offset}\`;if(userLocation){url+=\`&userLat=\${userLocation.lat}&userLng=\${userLocation.lng}&radius=\${radius}\`}const response=await fetch(url,{headers:{'Content-Type':'application/json','Accept':'application/json','Cache-Control':'public, max-age=300'}});if(!response)throw new Error('Failed to fetch locations');return await response.json()}async fetchSettings(){const response=await fetch(\`/apps/store-locator?settings=true&shop=\${this.shopDomain}\`);if(!response.ok)throw new Error('Failed to fetch settings');return await response.json()}async geocodeLocation(location){if(location.latitude!==null&&location.longitude!==null&&location.latitude!==undefined&&location.longitude!==undefined){location.geocoded={lat:parseFloat(location.latitude),lng:parseFloat(location.longitude)};return}if(!location.address){this.setFallbackCoordinates(location);return}const addressString=[location.address.address1,location.address.address2,location.address.city,location.address.state,location.address.zipcode].filter(part=>part).join(', ');try{const result=await new Promise((resolve,reject)=>{this.geocoder.geocode({address:addressString},(results,status)=>{if(status==='OK'&&results[0]){resolve(results[0])}else{reject(new Error(\`Geocoding failed: \${status}\`))}})});location.geocoded={lat:result.geometry.location.lat(),lng:result.geometry.location.lng()}}catch(error){this.setFallbackCoordinates(location)}}setFallbackCoordinates(location){const id=location.id.toString().replace(/^r_/,'');const offset=(parseInt(id)||0)*0.001;location.geocoded={lat:39.7392+offset,lng:-104.9903+offset}}updateMarkers(){this.markers.forEach(marker=>marker.setMap(null));this.markers=[];this.filteredLocations.forEach(location=>{if(!location.geocoded)return;const marker=new google.maps.Marker({position:location.geocoded,map:this.map,title:location.location,icon:this.createMarkerIcon(location),animation:google.maps.Animation.DROP});marker.addListener('click',()=>{this.selectLocation(location);this.showInfoWindow(location,marker)});this.markers.push(marker)})}createMarkerIcon(location){const locationMarker=location.marker||{};const globalMarker=this.mapSettings?.marker||{};const markerSettings={preset:locationMarker.preset||globalMarker.preset||'default',color:locationMarker.color||globalMarker.color||'#5230f9',width:locationMarker.width||globalMarker.width||'36',height:locationMarker.height||globalMarker.height||'36',custom:locationMarker.custom||globalMarker.custom||''};const width=parseInt(markerSettings.width.toString().replace('px',''))||36;const height=parseInt(markerSettings.height.toString().replace('px',''))||36;if(markerSettings.custom&&markerSettings.custom.trim()){return{url:markerSettings.custom,scaledSize:new google.maps.Size(width,height),anchor:new google.maps.Point(width/2,height)}}const svgPath=this.getMarkerSvg(markerSettings.preset,markerSettings.color);const svgIconUrl='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svgPath);return{url:svgIconUrl,scaledSize:new google.maps.Size(width,height)}}getMarkerSvg(preset,color){const svgPaths={pin:\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><circle cx="18" cy="8.25" r="8.25" fill="\${color}"/><path d="M16.5 18h3v14.364L18 36l-1.5-3.636V18Z" fill="\${color}"/></svg>\`,starred:\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M0 2.531A2.531 2.531 0 0 1 2.531 0H33.47A2.531 2.531 0 0 1 36 2.531V26.27a2.531 2.531 0 0 1-2.531 2.531H2.53A2.531 2.531 0 0 1 0 26.269V2.53ZM17.381 5.73a.747.747 0 0 1 1.238 0l2.757 4.054a.751.751 0 0 0 .407.298l4.679 1.39c.505.15.703.765.382 1.186l-2.975 3.895a.76.76 0 0 0-.155.482l.134 4.914a.751.751 0 0 1-1 .733l-4.597-1.647a.745.745 0 0 0-.502 0l-4.596 1.647a.751.751 0 0 1-1.001-.733l.134-4.914a.76.76 0 0 0-.155-.482l-2.975-3.895a.758.758 0 0 1 .382-1.186l4.68-1.39a.751.751 0 0 0 .406-.298L17.38 5.73Z" fill="\${color}"/><path d="m19.364 35.444 6.35-6.644H10.286l6.35 6.644a1.95 1.95 0 0 0 2.728 0Z" fill="\${color}"/></svg>\`,flag:\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path d="M29.143 10.286 12 18.857V1.714l17.143 8.572Z" fill="\${color}"/><rect x="8.571" width="3.429" height="36" rx="1.714" fill="\${color}"/></svg>\`,banner:\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path d="M6 2.25A2.25 2.25 0 0 1 8.25 0h19.5A2.25 2.25 0 0 1 30 2.25v19.886a4.5 4.5 0 0 1-1.318 3.182l-9.091 9.091a2.25 2.25 0 0 1-3.182 0l-9.091-9.091A4.5 4.5 0 0 1 6 22.136V2.25Z" fill="\${color}"/></svg>\`,default:\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M28.449 25.455c5.815-5.817 5.821-15.268 0-21.09-5.815-5.817-15.264-5.823-21.085 0-5.816 5.816-5.822 15.267 0 21.09L17.906 36 28.45 25.455Zm-5.682-5.715c2.485-2.76 2.665-6.994 0-9.66a6.83 6.83 0 0 0-9.659 0 6.835 6.835 0 0 0 0 9.66c2.666 2.666 7.173 2.76 9.659 0Z" fill="\${color}"/></svg>\`};return svgPaths[preset]||svgPaths.default}showInfoWindow(location,marker){this.closeInfoWindow();const content=this.createInfoWindowContent(location);this.currentInfoWindow=new google.maps.InfoWindow({content:content,position:marker.getPosition(),maxWidth:350,disableAutoPan:false,pixelOffset:new google.maps.Size(0,-10)});this.currentInfoWindow.open(this.map);google.maps.event.addListener(this.currentInfoWindow,'domready',()=>{const infoWindowContainer=document.querySelector('.gm-style-iw');if(infoWindowContainer){infoWindowContainer.style.padding='0';infoWindowContainer.style.borderRadius='8px';infoWindowContainer.style.overflow='hidden';infoWindowContainer.style.boxShadow='0 8px 25px rgba(0,0,0,0.15)';infoWindowContainer.style.border='none';infoWindowContainer.style.background='#ffffff !important'}const infoWindowDiv=document.querySelector('.gm-style-iw-d');if(infoWindowDiv){infoWindowDiv.style.overflow='hidden';infoWindowDiv.style.maxHeight='none';infoWindowDiv.style.padding='0';infoWindowDiv.style.margin='0';infoWindowDiv.style.background='#ffffff !important'}const infoWindowBorder=document.querySelector('.gm-style-iw-c');if(infoWindowBorder){infoWindowBorder.style.padding='0';infoWindowBorder.style.border='none';infoWindowBorder.style.borderRadius='8px';infoWindowBorder.style.overflow='hidden';infoWindowBorder.style.background='#ffffff !important'}})}closeInfoWindow(){if(this.currentInfoWindow){this.currentInfoWindow.close();this.currentInfoWindow=null}}formatWebsite(url){if(!url)return'';return url.replace(/^https?:\\/\\//, '').replace(/\\/$/, '');}createInfoWindowContent(location){const popupSettings=this.mapSettings?.popup||{};const formattedAddress=location.geocoded?.formatted_address||this.buildFormattedAddress(location.address);const logoSrc=location.logo;const phone=location.phone;const website=location.website?this.formatWebsite(location.website):null;const backgroundColor=popupSettings.background_color||'#ffffff';const primaryColor=popupSettings.font_color?.primary||'#111827';const secondaryColor=popupSettings.font_color?.secondary||'#6b7280';return\`<div class="polaris-popup-container" style="background:\${backgroundColor}!important;border-radius:8px;color:\${primaryColor};width:250px;padding:0;margin:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;line-height:1.5;position:relative;overflow:hidden;border:2px solid \${backgroundColor}!important">\${location.logo?\`<div style="display:flex;justify-content:center;align-items:center;padding:16px 16px 0 16px"><img src="\${logoSrc.includes('https')?logoSrc:this.appUrl.concat(logoSrc)}" alt="\${location.location}" style="height:38px;object-fit:contain"/></div>\`:''}
  <div style="text-align:center;padding:8px 16px;color:\${primaryColor};font-weight:bold;font-size:14px;line-height:1.3">\${location.location||'Store Location'}</div>
  <div style="text-align:center;padding:0 16px 10px 16px;color:\${primaryColor};font-size:12px;line-height:1.4">\${formattedAddress}</div>
  <div style="padding:0 16px 16px 16px;display:flex;flex-direction:column;gap:8px">
  \${location.phone?\`<div style="display:flex;align-items:center;gap:8px"><div style="width:8px;height:18px;flex-shrink:0"><svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M7.35808 5.25108C6.86829 5.25108 6.38737 5.17448 5.93165 5.02388C5.70833 4.94771 5.43381 5.01758 5.29752 5.15756L4.398 5.8366C3.35481 5.27975 2.71223 4.63738 2.16298 3.60202L2.82204 2.72594C2.99327 2.55494 3.05469 2.30515 2.9811 2.07077C2.82985 1.61265 2.75302 1.13196 2.75302 0.641958C2.75304 0.287979 2.46506 0 2.1111 0H0.641937C0.287979 0 0 0.287979 0 0.641937C0 4.69923 3.30079 8 7.35808 8C7.71204 8 8.00002 7.71202 8.00002 7.35806V5.893C8 5.53906 7.71202 5.25108 7.35808 5.25108Z" fill="#5330F9"/></svg></div><a href="tel:\${phone.replace(/\D/g,'')}" style="color:\${primaryColor};text-decoration:none;font-size:12px">\${phone}</a></div>\`:''}
  \${location.website?\`<div style="display:flex;align-items:center;gap:8px"><div style="width:8px;height:18px;flex-shrink:0"><svg width="8" height="8" fill="none"><path d="M7.5 3.39a.52.52 0 0 1-.39.485l-2.523.692a.028.028 0 0 0-.02.02L3.875 7.11a.52.52 0 0 1-.485.39h-.028a.558.558 0 0 1-.52-.358L.537 1.232a.535.535 0 0 1 .695-.695l5.91 2.305a.558.558 0 0 1 .358.548Z" fill="\${secondaryColor}"/></svg></div><a href="https://\${website}" target="_blank" style="color:\${primaryColor};text-decoration:none;font-size:12px">\${website}</a></div>\`:''}
  </div></div>\`}buildFormattedAddress(address){if(!address)return'';return[address.address1,address.address2,\`\${address.city}, \${address.state} \${address.zipcode}\`].filter(part=>part).join(', ')}populateTagFilter(){const tagFilter=document.getElementById('embed-tag-filter-embed-locator');if(!tagFilter)return;const tagCounts={};this.locations.forEach(location=>{if(location.tags){location.tags.forEach(tag=>{tagCounts[tag]=(tagCounts[tag]||0)+1})}});const sortedTags=Object.keys(tagCounts).sort();tagFilter.innerHTML='<option value="all">All Tags</option>';sortedTags.forEach(tag=>{const option=document.createElement('option');option.value=tag;option.textContent=\`\${tag} (\${tagCounts[tag]})\`;tagFilter.appendChild(option)})}renderLocationsList(){const listContainer=document.getElementById('embed-locations-list-embed-locator');if(!listContainer)return;if(this.filteredLocations.length===0){listContainer.innerHTML='<div class="no-locations">No locations found</div>';return}const themeSettings=this.mapSettings?.theme||{};const primaryColor=themeSettings.color?.primary||'#111827';const secondaryColor=themeSettings.color?.secondary||'#6b7280';const primaryFont=themeSettings.primary_font||'inherit';const secondaryFont=themeSettings.secondary_font||'inherit';listContainer.innerHTML=this.filteredLocations.map(location=>{const fullAddress=[location.address?.address1,location.address?.address2,location.address?.city,location.address?.state,location.address?.zipcode].filter(Boolean).join(', ');const tagsHtml=location.tags&&location.tags.length>0?\`<div class="location-tags">\${location.tags.map(tag=>\`<span class="tag-badge" style="font-family:\${secondaryFont}">\${tag}</span>\`).join('')}</div>\`:'';return\`<div class="location-item" data-location-id="\${location.id}"><div class="location-name" style="color:\${primaryColor};font-family:\${primaryFont}">\${location.location}</div><div class="location-address" style="color:\${primaryColor};font-family:\${secondaryFont}">\${fullAddress}</div>\${location.phone?\`<div class="location-phone" style="color:\${primaryColor};font-family:\${secondaryFont}"><a href="tel:\${location.phone.replace(/\D/g,'')}" style="color:\${secondaryColor}">\${location.phone}</a></div>\`:''}\${tagsHtml}</div>\`}).join('')}selectLocation(location){this.selectedLocation=location;document.querySelectorAll('.location-item').forEach(item=>{item.classList.remove('selected')});const selectedItem=document.querySelector(\`[data-location-id="\${location.id}"]\`);if(selectedItem){selectedItem.classList.add('selected')}if(location.geocoded){this.map.setCenter(location.geocoded)}}bindEvents(){const searchInput=this.getElement('location-search');const tagFilter=this.getElement('tag-filter');const rangeFilter=this.getElement('range-filter');if(searchInput){let searchTimeout;searchInput.addEventListener('input',(e)=>{clearTimeout(searchTimeout);const query=e.target.value.trim();if(!this.autocompleteSelected){if(query.length===0){this.handleSearch('')}else if(query.length>=1){const delay=query.length<3?300:1000;searchTimeout=setTimeout(()=>{this.handleSearch(query)},delay)}}});searchInput.addEventListener('keydown',(e)=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(searchTimeout);this.handleSearch(e.target.value.trim())}})}if(tagFilter){tagFilter.addEventListener('change',(e)=>{this.handleTagFilter(e.target.value)})}if(rangeFilter){rangeFilter.addEventListener('change',(e)=>{this.handleRangeFilter(e.target.value)})}document.addEventListener('click',(e)=>{const locationItem=e.target.closest('.location-item');if(locationItem){const locationId=locationItem.dataset.locationId;const location=this.locations.find(loc=>loc.id.toString()===locationId);if(location){this.selectLocation(location);const markerIndex=this.filteredLocations.findIndex(loc=>loc.id===location.id);if(markerIndex!==-1&&this.markers[markerIndex]){google.maps.event.trigger(this.markers[markerIndex],'click')}}}})}async handleSearch(searchTerm){if(this.autocompleteSelected)return;if(!searchTerm.trim()){this.filteredLocations=[...this.locations];this.searchedLocation=null;this.hideSearchInfo();this.hideSearchError();this.renderLocationsList();this.updateMarkers();return}if(searchTerm.length<3){this.performTextSearch(searchTerm);return}this.showSearchSpinner();this.hideSearchError();const textResults=this.performTextSearch(searchTerm);if(textResults.length>0){this.hideSearchSpinner();return}try{const result=await new Promise((resolve,reject)=>{this.geocoder.geocode({address:searchTerm},(results,status)=>{if(status==='OK'&&results[0]){resolve(results[0])}else{reject(new Error('Location not found'))}})});const searchCenter=result.geometry.location;this.searchedLocation={lat:searchCenter.lat(),lng:searchCenter.lng(),address:result.formatted_address};this.map.setCenter(searchCenter);const designerZoom=this.config.mapDesignerSettings?.map?.zoom;const searchZoom=designerZoom?parseInt(designerZoom):12;this.map.setZoom(searchZoom);const filteredByDistance=this.locations.filter(location=>{if(!location.geocoded)return false;const distance=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(location.geocoded.lat,location.geocoded.lng),searchCenter);const distanceInMiles=distance*0.000621371;return distanceInMiles<=50});this.filteredLocations=filteredByDistance.sort((a,b)=>{const distanceA=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(a.geocoded.lat,a.geocoded.lng),searchCenter);const distanceB=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(b.geocoded.lat,b.geocoded.lng),searchCenter);return distanceA-distanceB});this.showSearchInfo();this.renderLocationsList();this.updateMarkers();if(this.filteredLocations.length>0){this.selectLocation(this.filteredLocations[0]);this.centerMapOnLocation(this.filteredLocations[0])}}catch(error){console.error('Search error:',error);this.showSearchError('Location not found. Please try a different address.')}finally{this.hideSearchSpinner()}}performTextSearch(searchTerm){const query=searchTerm.toLowerCase();const textFilteredLocations=this.locations.filter(location=>{const searchText=[location.location,location.address?.address1,location.address?.address2,location.address?.city,location.address?.state,location.address?.zipcode,...(location.tags||[])].filter(Boolean).join(' ').toLowerCase();return searchText.includes(query)});this.filteredLocations=textFilteredLocations;this.renderLocationsList();this.updateMarkers();if(textFilteredLocations.length>0){this.selectLocation(textFilteredLocations[0]);this.centerMapOnLocation(textFilteredLocations[0]);this.hideSearchError()}return textFilteredLocations}handleTagFilter(tagValue){const baseLocations=this.searchedLocation?this.getLocationsInSearchRadius():this.locations;if(tagValue==='all'){this.filteredLocations=[...baseLocations]}else{this.filteredLocations=baseLocations.filter(location=>location.tags&&location.tags.includes(tagValue))}this.renderLocationsList();this.updateMarkers();if(this.filteredLocations.length>0){this.selectLocation(this.filteredLocations[0]);this.centerMapOnLocation(this.filteredLocations[0])}}async handleRangeFilter(rangeValue){if(!this.userLocation)return;const maxDistance=parseInt(rangeValue);const searchCenter=this.searchedLocation||this.userLocation;const searchLatLng=new google.maps.LatLng(searchCenter.lat,searchCenter.lng);if(maxDistance>5){try{const moreLocations=await this.fetchLocations(200,0,searchCenter,maxDistance);const newLocations=moreLocations.locations||[];const existingIds=new Set(this.locations.map(loc=>loc.id));const uniqueNewLocations=newLocations.filter(loc=>!existingIds.has(loc.id));if(uniqueNewLocations.length>0){this.locations=[...this.locations,...uniqueNewLocations];await this.geocodeNewLocations(uniqueNewLocations)}}catch(error){console.error('Error loading more locations for radius filter:',error)}}this.filteredLocations=this.locations.filter(location=>{if(!location.geocoded)return false;const distance=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(location.geocoded.lat,location.geocoded.lng),searchLatLng);const distanceInMiles=distance*0.000621371;return distanceInMiles<=maxDistance});this.filteredLocations.sort((a,b)=>{const distanceA=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(a.geocoded.lat,a.geocoded.lng),searchLatLng);const distanceB=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(b.geocoded.lat,b.geocoded.lng),searchLatLng);return distanceA-distanceB});this.renderLocationsList();this.updateMarkers();const zoomLevels={5:13,10:12,25:10,50:9,100:8};this.map.setCenter(searchCenter);this.map.setZoom(zoomLevels[maxDistance]||10);if(this.filteredLocations.length>0){this.selectLocation(this.filteredLocations[0])}}async geocodeNewLocations(newLocations){for(const location of newLocations){if(!location.latitude||!location.longitude){await this.geocodeLocation(location)}else{location.geocoded={lat:parseFloat(location.latitude),lng:parseFloat(location.longitude)}}}}getLocationsInSearchRadius(){if(!this.searchedLocation)return this.locations;const searchCenter=new google.maps.LatLng(this.searchedLocation.lat,this.searchedLocation.lng);return this.locations.filter(location=>{if(!location.geocoded)return false;const distance=google.maps.geometry.spherical.computeDistanceBetween(new google.maps.LatLng(location.geocoded.lat,location.geocoded.lng),searchCenter);const distanceInMiles=distance*0.000621371;return distanceInMiles<=50})}hideMapLoading(){const loading=document.getElementById('embed-map-loading-embed-locator');if(loading){loading.style.display='none'}}getElement(id){return document.getElementById(\`embed-\${id}-embed-locator\`)}showSearchSpinner(){const spinner=this.getElement('search-spinner');if(spinner)spinner.style.display='block'}hideSearchSpinner(){const spinner=this.getElement('search-spinner');if(spinner)spinner.style.display='none'}showSearchInfo(){const searchInfo=document.createElement('div');searchInfo.className='search-info';searchInfo.innerHTML=\`<div><strong>Search location:</strong> \${this.searchedLocation.address}</div><div>Showing \${this.filteredLocations.length} location(s) nearby</div>\`;const mapContainer=this.getElement('google-map');if(mapContainer){const existingInfo=mapContainer.querySelector('.search-info');if(existingInfo){existingInfo.remove()}mapContainer.appendChild(searchInfo)}}hideSearchInfo(){const searchInfo=document.querySelector('.search-info');if(searchInfo){searchInfo.remove()}}hideSearchError(){const existingError=document.querySelector('.search-error');if(existingError){existingError.remove()}}showSearchError(message){this.hideSearchError();const searchError=document.createElement('div');searchError.className='search-error';searchError.innerHTML=\`<div style="background:#fef2f2;border:1px solid #fecaca;color:#dc2626;padding:6px 10px;border-radius:4px;margin-top:6px;font-size:11px;display:flex;align-items:center;gap:4px"><span>⚠️</span><span>\${message}</span><button onclick="this.parentElement.parentElement.remove()" style="background:none;border:none;color:#dc2626;cursor:pointer;margin-left:auto;padding:0;font-size:14px">×</button></div>\`;const searchControls=document.querySelector('.search-controls');if(searchControls){searchControls.appendChild(searchError);setTimeout(()=>{if(searchError.parentElement){searchError.remove()}},5000)}}}document.addEventListener('DOMContentLoaded',function(){const embedLocator=new EmbedStoreLocator();embedLocator.init()})})();
  </script>`;

const copyToClipboard = () => {
    navigator.clipboard.writeText(codeObj).then(() => {
      shopify.toast.show("Copied into clipboard.", {duration: 2000});
    });
  }

  const getFormattedTruncatedCode = (code) => {
    const openingTagMatch = code.match(/<div[^>]*>/);
    if (!openingTagMatch) return code;

    return openingTagMatch[0] + '...';
  };

  return (
    <Box paddingBlock="400">
      <BlockStack gap="400">
        <Layout>
          <Layout.Section variant="oneThird">
            <Box padding="200">
              <BlockStack gap="200">
                <Text as="span" variant="bodySm">Option 1:</Text>
                <Text as="h4" variant="headingMd">How to Add the App Block</Text>
                <Text as="span" variant="bodyMd">Recommended installation method. Your store must be using Shopify 2.0 to utilize this method.</Text>
              </BlockStack>  
            </Box>
          </Layout.Section>
          <Layout.Section>
            <Card>
              <BlockStack gap="500">
                
                <InlineGrid columns={{xs:1, sm:['oneThird', 'twoThirds']}} gap="400">
                  <BlockStack>
                    <Text as="span" variant="bodySm">Step 1</Text>
                    <Text as="h5" variant="headingMd">Open the Shopify CMS</Text>
                  </BlockStack>
                  <BlockStack>
                    <Text as="span" variant="bodyMd">In your Shopify account, click ‘Online Store’ on the left side, and then click ‘Customize’ next to the theme where you want to install the map.</Text>
                  </BlockStack>
                </InlineGrid>
                
                <Divider />

                <InlineGrid columns={{xs:1, sm:['oneThird', 'twoThirds']}} gap="400">
                  <BlockStack>
                    <Text as="span" variant="bodySm">Step 2</Text>
                    <Text as="h5" variant="headingMd">Find the Page Where You Want to Install the Store Locator</Text>
                  </BlockStack>
                  <BlockStack>
                    <Text as="span" variant="bodyMd">In the top bar, click the drop down and go to ‘Pages’ and find the page where you want to install the locator. If you want to install it on a new page, you’ll need to first create the page in your Shopify Admin under ‘Pages’.</Text>
                  </BlockStack>
                </InlineGrid>

                <Divider />

                <InlineGrid columns={{xs:1, sm:['oneThird', 'twoThirds']}} gap="400">
                  <BlockStack>
                    <Text as="span" variant="bodySm">Step 3</Text>
                    <Text as="h5" variant="headingMd">Add a New Section</Text>
                  </BlockStack>
                  <BlockStack>
                    <Text as="span" variant="bodyMd">Click ‘Add Section’ on the left side of the CMS tool bar and toggle to the ‘Apps’. Find the ‘H1 Dynamic Store Locator’ app and click it to add it to the page.</Text>
                  </BlockStack>
                </InlineGrid>

                <Divider />

                <InlineGrid columns={{xs:1, sm:['oneThird', 'twoThirds']}} gap="400">
                  <BlockStack>
                    <Text as="span" variant="bodySm">Step 4</Text>
                    <Text as="h5" variant="headingMd">Place Your Map</Text>
                  </BlockStack>
                  <BlockStack>
                    <Text as="span" variant="bodyMd">After that, you can drag and drop your map anywhere on the page, or add in headings and content above or below it.</Text>
                  </BlockStack>
                </InlineGrid>

              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        <Layout>
          <Layout.Section variant="oneThird">
            <Box padding="200">
              <BlockStack gap="200">
                <Text as="span" variant="bodySm">Option 2:</Text>
                <Text as="h4" variant="headingMd">HTML Embed</Text>
                <Text as="span" variant="bodyMd">Copy and paste the code snippet into an HTML block of the page where you wish the store locator to be visible.</Text>
              </BlockStack>  
            </Box>
          </Layout.Section>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineGrid columns={{xs:1, sm:['oneThird', 'twoThirds']}} gap="400">
                  <BlockStack>
                    <Text as="span" variant="bodySm">Step 1</Text>
                    <Text as="h5" variant="headingMd">Copy the Embed Code</Text>
                  </BlockStack>
                  <BlockStack>
                    <Text as="span" variant="bodyMd">
                      Copy and paste the code snippet below into an HTML block of the page where you wish the store locator to be visible.
                    </Text>
                  </BlockStack>
                </InlineGrid>
                
                <Box 
                  padding="400" 
                  background="bg-surface-secondary"
                  borderRadius="200"
                >
                  <InlineStack wrap={false} align="space-between" gap="400">
                    <Box style={{ flex: 1 }}>
                      <Text as="p" variant="bodyMd">
                        {getFormattedTruncatedCode(codeObj)}&lt;/div&gt;
                      </Text>
                    </Box>
                    <Box>
                      <Button 
                        variant="plain" 
                        onClick={copyToClipboard}
                        accessibilityLabel="Copy to Clipboard"
                      >
                        <Icon source={ClipboardIcon} />
                      </Button>
                    </Box>
                  </InlineStack>
                </Box>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Box>
    );
}
