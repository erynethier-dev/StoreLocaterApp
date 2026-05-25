import type { LoaderFunctionArgs } from "@remix-run/node";
import crypto from "crypto";
import { authenticate } from "app/shopify.server";

function verifyProxyRequest(query: URLSearchParams, secret: string): boolean {
  const hmac = query.get('signature');
  if (!hmac) return false;

  const sortedQuery = new URLSearchParams(query);
  sortedQuery.delete('signature');

  const sortedParams = Array.from(sortedQuery.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(sortedParams)
    .digest('hex');

  return hmac === expectedSignature;
}

async function generateJwtToken(session: any): Promise<string> {
  try {
    const payload = {
      iss: `https://${session.shop}/admin`,
      dest: `https://${session.shop}`,
      aud: session.id || process.env.SHOPIFY_API_KEY,
      sub: session.userId || session.id,
      exp: Math.floor(Date.now() / 1000) + (60 * 60),
      nbf: Math.floor(Date.now() / 1000) - 60,
      iat: Math.floor(Date.now() / 1000),
      jti: crypto.randomUUID(),
      sid: crypto.randomUUID(),
      sig: crypto.randomBytes(32).toString('hex')
    };

    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');

    const secret = process.env.SHOPIFY_API_SECRET || process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT secret not found');
    }

    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${header}.${body}`)
      .digest('base64url');

    return `${header}.${body}.${signature}`;
  } catch (error) {
    console.error('Error generating JWT token:', error);
    throw error;
  }
}

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const query = url.searchParams;
  const appUrl = `${url.protocol}//${url.host}`;

  const isLocationsRequest = query.get('locations') === "true" ? true : false;
  const isSettingsRequest = query.get('settings') === "true" ? true : false;
  const isViewedEvent = query.get('viewd') === 'true' ? true : false;
  const isClickedEvent = query.get('clicked') === 'true' ? true : false;
  const isUpdateCoordinates = query.get('updateCoordinates') === 'true' ? true : false;
  const isEmbedCodeRequest = query.get('embed') === 'true' ? true : false;
  const isAPIRequest = query.get('mapapi') === 'true' ? true : false;

  // Verify the request is from Shopify
  // const webhookSecret = process.env.SHOPIFY_WEBHOOK_SECRET;
  // if (!webhookSecret || !verifyProxyRequest(query, webhookSecret)) {
  //   return {error: 'Unauthorized', status: 401 };
  // }

  // Get shop domain from Shopify proxy parameters
  const shop = query.get('shop');
  if (!shop) {
    return { error: 'Shop parameter missing', status: 400 };
  }

  const path = url.pathname.replace('/api/proxy', '');
  const pathParts = path.split('/').filter(Boolean);

  try {
    const { session } = await authenticate.public.appProxy(request);

    const jwtToken = await generateJwtToken(session);
    const authHeader = `Bearer ${jwtToken}`;

    if (isLocationsRequest) {
      return await handleLocationsRequest(request, shop, authHeader, appUrl);
    }

    if (isSettingsRequest) {
      return await handleSettingsRequest(shop, authHeader);
    }

    if (isViewedEvent) {
      return await handleViewedEventRequest(shop, authHeader);
    }

    if (isClickedEvent) {
      return await handleClickedEventRequest(shop, authHeader);
    }

    if (isUpdateCoordinates) {
      return await handleUpdateCoordinatesRequest(request, shop, authHeader);
    }

    if (isEmbedCodeRequest) {
      return await handleEmbedCodeRequest(shop, authHeader, appUrl);
    }

    if (isAPIRequest) {
      return await handleAPICodeRequest(shop, authHeader, appUrl);
    }

  } catch (error) {
    console.error('Proxy request error:', error);
    return { error: 'Internal server error', status: 500 };
  }
}

async function handleEmbedCodeRequest(shop: string, authHeader: string, appUrl: string) {
  try {
    const headers = {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };

    const method = 'GET';
    const options = {
      method,
      headers
    };
    const response = await fetch(`${process.env.API_DOMAIN}/api/Integrations/GMap`, options);
    const gmapResponse = await response.json();
    const mapAPIKey = gmapResponse.apiKey;

    const embedScript = `
      <link rel="stylesheet" href="${appUrl}/assets/store-locator.css">
      <div class="store-locator-block"
           data-google-api-key="${mapAPIKey}"
           data-enable-search="true"
           data-enable-filters="true"
           data-default-zoom="12"
           data-shop-domain="${shop}">

        <div class="store-locator-container" style="
          max-width: 1200px;
          height: 600px;
          margin: 20px auto;
          border-radius: 12px;
          overflow: hidden;
          background: #f8f9fa;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          display: flex;
        ">

          <div class="store-locator-sidebar" style="
            width: 300px;
            background: white;
            border-right: 1px solid #e5e7eb;
          ">
            <div class="search-controls" style="padding: 16px;">
              <div class="search-input-wrapper" style="position: relative; margin-bottom: 12px;">
                <input
                  type="text"
                  id="embed-location-search"
                  placeholder="Enter Address or Zip Code"
                  class="location-search-input"
                  style="
                    width: 100%;
                    padding: 12px 16px;
                    border: 2px solid #e5e7eb;
                    border-radius: 8px;
                    font-size: 14px;
                    outline: none;
                    transition: border-color 0.2s;
                  "
                />
                <div class="search-spinner" id="embed-search-spinner" style="display: none; position: absolute; right: 12px; top: 50%; transform: translateY(-50%);">
                  <div class="spinner" style="width: 20px; height: 20px; border: 2px solid #f3f3f3; border-top: 2px solid #3b82f6; border-radius: 50%; animation: spin 1s linear infinite;"></div>
                </div>
              </div>

              <div class="filter-controls" style="display: flex; gap: 8px;">
                <select id="embed-tag-filter" class="tag-filter-select" style="
                  flex: 1;
                  padding: 8px 12px;
                  border: 2px solid #e5e7eb;
                  border-radius: 6px;
                  font-size: 13px;
                  outline: none;
                ">
                  <option value="all">All Tags</option>
                </select>
                <select id="embed-range-filter" class="range-filter-select" style="
                  flex: 1;
                  padding: 8px 12px;
                  border: 2px solid #e5e7eb;
                  border-radius: 6px;
                  font-size: 13px;
                  outline: none;
                ">
                  <option value="5">5 miles</option>
                  <option value="10">10 miles</option>
                  <option value="25" selected>25 miles</option>
                  <option value="50">50 miles</option>
                  <option value="100">100 miles</option>
                </select>
              </div>
            </div>

            <div class="locations-list" id="embed-locations-list" style="
              padding: 0 16px 16px 16px;
              height: calc(100% - 140px);
              overflow-y: auto;
            ">
              <div class="loading-placeholder" style="
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                height: 100px;
                color: #6b7280;
              ">
                <div class="spinner" style="width: 24px; height: 24px; border: 2px solid #f3f3f3; border-top: 2px solid #3b82f6; border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 8px;"></div>
                <div class="loading-text">Loading locations...</div>
              </div>
            </div>

            <div class="search-tip" id="embed-search-tip" style="
              padding: 8px 16px;
              font-size: 12px;
              color: #6b7280;
              border-top: 1px solid #e5e7eb;
              background: #f9fafb;
            ">
              💡 Search by address, city, or zip code to find nearby locations
            </div>
          </div>
          
          <div class="map-container" id="embed-map-container" style="flex: 1; position: relative;">
            <div id="embed-google-map" class="google-map" style="width: 100%; height: 100%;"></div>
            <div class="map-loading" id="embed-map-loading" style="
              position: absolute;
              top: 0;
              left: 0;
              right: 0;
              bottom: 0;
              background: rgba(255, 255, 255, 0.9);
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              z-index: 10;
            ">
              <div class="loading-spinner" style="width: 32px; height: 32px; border: 3px solid #f3f3f3; border-top: 3px solid #3b82f6; border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 12px;"></div>
              <div class="loading-text" style="color: #6b7280;">Loading map...</div>
            </div>
          </div>
        </div>
      </div>

      <style>
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        .location-item {
          padding: 12px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          margin-bottom: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
          background: white;
        }
        
        .location-item:hover {
          border-color: #3b82f6;
          box-shadow: 0 2px 8px rgba(59, 130, 246, 0.1);
        }
        
        .location-item.selected {
          border-color: #5230f9;
          background-color: #f8faff;
          box-shadow: 0 2px 8px rgba(82, 48, 249, 0.1);
        }
        
        .location-name {
          font-weight: 600;
          font-size: 14px;
          color: #111827;
          margin-bottom: 4px;
        }
        
        .location-address, .location-phone {
          font-size: 12px;
          color: #6b7280;
          margin-bottom: 4px;
          line-height: 1.4;
        }
        
        @media (max-width: 768px) {
          .store-locator-container {
            flex-direction: column !important;
            height: auto !important;
            margin: 10px auto !important;
          }
          
          .store-locator-sidebar {
            width: 100% !important;
            max-height: 300px;
            border-right: none;
            border-bottom: 1px solid #e5e7eb;
          }
          
          .map-container {
            height: 400px;
          }
        }
      </style>

      <script src="${appUrl}/assets/store-locator.js"></script>
      <script>
        document.addEventListener('DOMContentLoaded', function() {
          if (typeof window.StoreLocator === 'undefined') {
            setTimeout(function() {
              initEmbedStoreLocator();
            }, 500);
          } else {
            initEmbedStoreLocator();
          }
          
          function initEmbedStoreLocator() {
            if (typeof window.StoreLocator === 'undefined') {
              console.error('StoreLocator not loaded');
              return;
            }

            const blockElement = document.querySelector('.store-locator-block');
            if (!blockElement) return;

            const config = {
              googleMapsApiKey: blockElement.dataset.googleApiKey,
              enableSearch: blockElement.dataset.enableSearch === 'true',
              enableFilters: blockElement.dataset.enableFilters === 'true',
              defaultZoom: parseInt(blockElement.dataset.defaultZoom) || 12,
              shopDomain: blockElement.dataset.shopDomain,
              blockId: 'embed',
              containerId: 'embed'
            };

            const embedLocator = new window.StoreLocator(config);

            embedLocator.getElement = function(baseId) {
              return document.getElementById('embed-' + baseId);
            };

            blockElement.storeLocatorInstance = embedLocator;
            embedLocator.init();
          }
        });
      </script>
    `;

    return { embedScript, ok: true };
  } catch (error) {
    console.error('Error generating embed code:', error);
    return { error: 'Failed to generate embed code', status: 500 };
  }
}

async function handleAPICodeRequest(shop: string, authHeader: string, appUrl: string) {
  try {
    const headers = {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };

    const method = 'GET';
    const options = {
      method,
      headers
    };
    const response = await fetch(`${process.env.API_DOMAIN}/api/Integrations/GMap`, options);
    const gmapResponse = await response.json();
    const mapAPIKey = gmapResponse.apiKey;

    return { mapAPIKey: mapAPIKey, ok: true };
  } catch (error) {
    console.error('Error generating api code:', error);
    return { error: 'Failed to generate api code', status: 500 };
  }
}

async function handleUpdateCoordinatesRequest(request: Request, shop: string, authHeader: string) {
  try {
    const url = new URL(request.url);
    const query = url.searchParams;
    
    const locationId = query.get('locationId');
    const latitude = query.get('latitude');
    const longitude = query.get('longitude');
    
    if (!locationId || !latitude || !longitude) {
      return { error: 'Missing required parameters: locationId, latitude, longitude', status: 400 };
    }

    const headers = {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };

    // First, get the current location data
    const getResponse = await fetch(`${process.env.API_DOMAIN}/api/Locations/${locationId}`, {
      method: 'GET',
      headers
    });

    if (!getResponse.ok) {
      console.error('Failed to fetch location for update:', getResponse.status, getResponse.statusText);
      throw new Error(`Failed to fetch location: ${getResponse.status}`);
    }

    const locationData = await getResponse.json();

    // Update only the latitude and longitude
    const updatedLocation = {
      ...locationData,
      latitude: latitude,
      longitude: longitude
    };

    // Send PUT request to update the location
    const response = await fetch(`${process.env.API_DOMAIN}/api/Locations/`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updatedLocation)
    });

    if (!response.ok) {
      console.error('Backend API error:', response.status, response.statusText);
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();

    return { success: true, data };
  } catch (error) {
    console.error('Error updating coordinates:', error);
    return { error: 'Failed to update coordinates', status: 500 };
  }
}

async function handleLocationsRequest(request: Request, shop: string, authHeader: string, appUrl: string) {
  try {
    const headers = {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };

    const apiUrl = new URL(`${process.env.API_DOMAIN}/api/Locations`);
    const apiUrlSubscription = new URL(`${process.env.API_DOMAIN}/api/Subscription`);
    const apiUrlRetailer = new URL(`${process.env.API_DOMAIN}/api/Retailers/locations-by-state`);

    // Fetch both APIs in parallel
    const [respLocations, respSubscription] = await Promise.all([
      fetch(apiUrl.toString(), { method: 'GET', headers }),
      fetch(apiUrlSubscription.toString(), { method: 'GET', headers }),
    ]);

    if (!respLocations.ok) throw new Error(`Locations API failed: ${respLocations.status}`);
    if (!respSubscription.ok) throw new Error(`Subscription API failed: ${respSubscription.status}`);

    const [locationsData, subscriptionData] = await Promise.all([
      respLocations.json(),
      respSubscription.json()
    ]);

    let locations = [];

    if (subscriptionData.plan.retailerLocations) {
      const respRetailerLocations = await fetch(apiUrlRetailer.toString(), { method: 'GET', headers });
      if(respRetailerLocations) {
        const retailerLocationsData = await respRetailerLocations.json();
        const combinedLocations = [...locationsData, ...retailerLocationsData];
        locations = combinedLocations.map((loc: any) => {
          const formattedHours = loc.hrs?.map(hour => {
            const dayAbbr = hour.dayOfWeek.substring(0, 3);
            const timeDisplay = hour.visible ? `${hour.from} – ${hour.to}` : 'Closed';
            return [dayAbbr, timeDisplay, hour.visible];
          }) || [];
          return { ...loc, hrs: formattedHours };
        });
      }
    } else {
      locations = locationsData.map((loc: any) => {
        const formattedHours = loc.hrs?.map(hour => {
          const dayAbbr = hour.dayOfWeek.substring(0, 3);
          const timeDisplay = hour.visible ? `${hour.from} – ${hour.to}` : 'Closed';
          return [dayAbbr, timeDisplay, hour.visible];
        }) || [];
        return { ...loc, hrs: formattedHours };
      });
    }
    return new Response(JSON.stringify({ locations, ok: true, appUrl}), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300, s-maxage=300',
      },
    });

  } catch (error) {
    console.error('Error fetching locations:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch locations' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

async function handleClickedEventRequest(shop: string, authHeader: string) {
  try {
    const headers = {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    }

    const response = await fetch(`${process.env.API_DOMAIN}/api/Locations/SetInsights/clicks`, {
      method: 'PUT',
      headers
    });

    if (!response.ok) {
      console.error('Backend API error:', response.status, response.statusText);
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();

    return { data };
  } catch (error) {
    console.error('Error handling view event', error);
    return { error: 'Failed to handling click event', status: 500 }
  }
}

async function handleViewedEventRequest(shop: string, authHeader: string) {
  try {
    const headers = {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };

    const response = await fetch(`${process.env.API_DOMAIN}/api/Locations/SetInsights/PageViews`, {
      method: 'PUT',
      headers
    });

    if (!response.ok) {
      console.error('Backend API error:', response.status, response.statusText);
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();

    return { data };
  } catch (error) {
    console.error('Error handling view event', error);
    return { error: 'Failed to handling view event', status: 500 }
  }
}

async function handleSettingsRequest(shop: string, authHeader: string) {
  try {
    const headers = {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };

    const response = await fetch(`${process.env.API_DOMAIN}/api/MapDesigner`, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      console.error('Backend API error:', response.status, response.statusText);
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();

    const settings = mapApiToAppFormat(data);

    return Response.json({ settings, ok: true });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return Response.json({ error: 'Failed to fetch settings', status: 500 });
  }
}

function formatTime(time: string): string {
  if (!time) return '';
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'pm' : 'am';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes}${ampm}`;
}

function mapApiToAppFormat(apiData: any) {
  if (!apiData) return {};

  try {
    return {
      id: apiData.id,
      theme: {
        color: {
          primary: apiData.themePrimaryColor || '#000000',
          secondary: apiData.themeSecondaryColor || '#5230f9',
        },
        primary_font: apiData.themePrimaryFont || 'Menlo',
        secondary_font: apiData.themeSecondaryFont || 'Menlo',
      },
      map: {
        width: apiData.mapWidth || '800px',
        height: apiData.mapHeight || '600px',
        zoom: typeof apiData.mapZoomLevel === 'number' ? apiData.mapZoomLevel : 12,
        center: apiData.mapCenter || '39.7392,-104.9903',
      },
      marker: {
        custom: apiData.markerCustom || '',
        preset: apiData.markerPreset || 'pin',
        width: apiData.markerWidth || '36',
        height: apiData.markerHeight || '36',
        color: apiData.markerColor || '#5230f9',
      },
      popup: {
        background_color: apiData.popupBackgroundColor || '#ffffff',
        show_border: typeof apiData.popupShowBorder === 'boolean' ? apiData.popupShowBorder : true,
        border_color: apiData.popupBorderColor || '#e5e7eb',
        border_radius: typeof apiData.popupBorderRadius === 'number' ? apiData.popupBorderRadius : 8,
        font_color: {
          primary: apiData.popupPrimaryColor || '#111827',
          secondary: apiData.popupSecondaryColor || '#6b7280',
        },
        shadow: {
          enabled: typeof apiData.popupShadowEnabled === 'boolean' ? apiData.popupShadowEnabled : true,
          color: apiData.popupShadowColor || '#000000',
          transparency: typeof apiData.popupShadowtransparency === 'number' ? apiData.popupShadowtransparency : 15,
          blur: typeof apiData.popupShadowBlurRadius === 'number' ? apiData.popupShadowBlurRadius : 12,
          x: typeof apiData.popupShadowX === 'number' ? apiData.popupShadowX : 0,
          y: typeof apiData.popupShadowY === 'number' ? apiData.popupShadowY : 4,
        }
      }
    };
  } catch (error) {
    console.error('Error mapping API data to app format:', error);
    return {};
  }
}