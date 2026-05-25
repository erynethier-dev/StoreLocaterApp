import {useState, useEffect, useCallback} from 'react';
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData, useActionData, useNavigation, useSubmit } from "@remix-run/react";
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
  PageActions,
  Button,
} from "@shopify/polaris";

import {
  SearchIcon,
  LocationIcon,
  ReturnIcon,
  SettingsIcon,
  ViewIcon,
  SaveIcon,
} from "@shopify/polaris-icons";

import { useAppBridge } from '@shopify/app-bridge-react';
import { authenticate } from "../../shopify.server";

import {ActionDataType, tabs, ThemeType, MapType, MarkerType, PopupType, SettingsType, defaultSettings} from "./defines";

import { Skeleton, SkeletonContent } from './skeleton';
import { MapPreviewer } from './preview';
import { ThemeBlock } from './theme';
import { MapBlock } from './map';
import { PopupBlock } from './popup';
import { MarkerBlock } from './marker';
import { getSessionToken } from 'app/get-session-token';
import createApp from '@shopify/app-bridge';

import { LoadingScreen } from 'app/components/LoadingScreen';

export async function action({ request, params }) {
  const { session } = await authenticate.admin(request);
  const { shop } = session;
  
  const authHeader = request.headers.get("authorization");
  const headers = {
    'Authorization': `${authHeader}`,
    'Content-Type': 'application/json'
  };

  /** @type {any} */
  const data = {
    ...Object.fromEntries(await request.formData()),
    shop,
  };
  
  const defaultResponse: ActionDataType = {
    errors: {},
    settings: false,
  };

  const errors = undefined; // get action errors

  if (errors) {
    return Response.json({...defaultResponse, errors}, { status: 422 });
  }

  // Prepare API payload from form data
  const apiPayload = {
    themePrimaryColor: data.themePrimaryColor,
    themeSecondaryColor: data.themeSecondaryColor,
    themePrimaryFont: data.themePrimaryFont,
    themeSecondaryFont: data.themeSecondaryFont,
    mapHeight: data.mapHeight,
    mapWidth: data.mapWidth,
    mapCenter: data.mapCenter,
    mapZoomLevel: parseInt(data.mapZoomLevel),
    markerCustom: data.markerCustom,
    markerPreset: data.markerPreset,
    markerColor: data.markerColor,
    markerHeight: data.markerHeight,
    markerWidth: data.markerWidth,
    popupBackgroundColor: data.popupBackgroundColor,
    popupBorderColor: data.popupBorderColor,
    popupShowBorder: data.popupShowBorder === 'true',
    popupBorderRadius: parseInt(data.popupBorderRadius),
    popupPrimaryColor: data.popupPrimaryColor,
    popupSecondaryColor: data.popupSecondaryColor,
    popupShadowColor: data.popupShadowColor,
    popupShadowEnabled: data.popupShadowEnabled === 'true',
    popupShadowtransparency: parseInt(data.popupShadowtransparency),
    popupShadowBlurRadius: parseInt(data.popupShadowBlurRadius),
    popupShadowX: parseInt(data.popupShadowX),
    popupShadowY: parseInt(data.popupShadowY)
  };

  try {
    const updateResponse = await fetch(`${process.env.API_DOMAIN}/api/MapDesigner`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(apiPayload)
    });

    if (!updateResponse) {
      const errorData = await updateResponse.json();
      return Response.json({
        ...defaultResponse,
        errors: errorData,
      }, { status: updateResponse.status });
    }
    
    const getResponse = await fetch(`${process.env.API_DOMAIN}/api/MapDesigner`, {
      method: 'GET',
      headers
    });

    const result = await getResponse.json();
    
    if (!result) {
      return Response.json({
        ...defaultResponse,
        errors: { _app: 'Update successful but failed to retrieve updated settings' }
      }, { status: getResponse.status });
    }
    
    const settings = mapApiToAppFormat(result);
    
    return Response.json({ ...defaultResponse, settings });
  } catch (error) {
    console.error('Error updating map designer settings:', error);
    return Response.json({
      ...defaultResponse,
      errors: { _app: 'Failed to update map designer settings' }
    }, { status: 500 });
  }
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    // Get the authenticated session
    const { admin, session } = await authenticate.admin(request);
    const { accessToken } = session;
    
    // Get the authorization header
    let authHeader = request.headers.get("authorization");

    if (!authHeader) {
      console.warn("Authorization header missing during server render");
      return Response.json({ 
        settings: defaultSettings,
        locations: [],
        needsClientFetch: true  
      });
    }
    
    const headers = {
      'Authorization': authHeader,
    };
    
    const [settingsResponse, locationsResponse, subscriptionResponse] = await Promise.all([
      fetch(`${process.env.API_DOMAIN}/api/MapDesigner`, {
        method: 'GET',
        headers
      }),
      fetch(`${process.env.API_DOMAIN}/api/Locations`, {
        method: 'GET',
        headers
      }),
      fetch(`${process.env.API_DOMAIN}/api/Subscription`, {
        method: 'GET',
        headers
      })
    ]);
    
    // Check if response is OK
    if (!settingsResponse) {
      console.error('Error fetching map designer settings:', settingsResponse.status, settingsResponse.statusText);
      return Response.json({ 
        settings: defaultSettings,
        locations: [],
        needsClientFetch: true
      });
    }

    const settingsResult = await settingsResponse.json();
    const settings = mapApiToAppFormat(settingsResult);

    let locations = [];

    const subscriptionData = await subscriptionResponse.json();

    if (subscriptionData.plan.retailerLocations) {
      const retailerLocationsResponse = await fetch(`${process.env.API_DOMAIN}/api/Retailers/locations-by-state`, {
        method: 'GET',
        headers
      })
      if (locationsResponse || retailerLocationsResponse) {
        let locationsData = [];
        let retailerLocationsData = [];

        if (locationsResponse) {
          locationsData = await locationsResponse.json() || [];
        }

        if (retailerLocationsResponse) {
          retailerLocationsData = await retailerLocationsResponse.json() || [];
        }

        // Merge both arrays
        const combinedLocations = [...locationsData, ...retailerLocationsData];

        locations = combinedLocations.map(location => {
          const formattedHours = location.hrs
            ? location.hrs.map(hour => {
                const dayAbbr = hour.dayOfWeek.substring(0, 3);
                const timeDisplay = hour.visible
                  ? `${hour.from} – ${hour.to}`
                  : 'Closed';
                return [dayAbbr, timeDisplay, hour.visible];
              })
            : [];

          return {
            ...location,
            hrs: formattedHours
          };
        });
      }
    } else {
        if (locationsResponse) {
        let locationsData = [];

        if (locationsResponse) {
          locationsData = await locationsResponse.json() || [];
        }

        // Merge both arrays

        locations = locationsData.map(location => {
          const formattedHours = location.hrs
            ? location.hrs.map(hour => {
                const dayAbbr = hour.dayOfWeek.substring(0, 3);
                const timeDisplay = hour.visible
                  ? `${hour.from} – ${hour.to}`
                  : 'Closed';
                return [dayAbbr, timeDisplay, hour.visible];
              })
            : [];

          return {
            ...location,
            hrs: formattedHours
          };
        });
      }
    }
    
    return Response.json({ 
      settings,
      locations,
      locationsResponse,
    });
  } catch (error) {
    console.error('Error in loader function:', error);
    return Response.json({ 
      settings: defaultSettings,
      locations: [],
      needsClientFetch: true
    });
  }
};

function formatTime(time) {
  if (!time) return '';

  const [hours, minutes] = time.split(':');

  const hour = parseInt(hours, 10);

  const ampm = hour >= 12 ? 'pm' : 'am';

  const hour12 = hour % 12 || 12;

  return `${hour12}:${minutes}${ampm}`;
}

function mapApiToAppFormat(apiData) {
  // Make sure we have valid data to process
  if (!apiData) return defaultSettings;
  
  try {
    return {
      id: apiData.id,
      theme: {
        color: {
          primary: apiData.themePrimaryColor || defaultSettings.theme.color.primary,
          secondary: apiData.themeSecondaryColor || defaultSettings.theme.color.secondary,
        },
        primary_font: apiData.themePrimaryFont || defaultSettings.theme.primary_font,
        secondary_font: apiData.themeSecondaryFont || defaultSettings.theme.secondary_font,
      },
      map: {
        width: apiData.mapWidth || defaultSettings.map.width,
        height: apiData.mapHeight || defaultSettings.map.height,
        zoom: typeof apiData.mapZoomLevel === 'number' ? apiData.mapZoomLevel : defaultSettings.map.zoom,
        center: apiData.mapCenter || defaultSettings.map.center,
      },
      marker: {
        custom: apiData.markerCustom || defaultSettings.marker.custom,
        preset: apiData.markerPreset || defaultSettings.marker.preset,
        width: apiData.markerWidth || defaultSettings.marker.width,
        height: apiData.markerHeight || defaultSettings.marker.height,
        color: apiData.markerColor || defaultSettings.marker.color,
      },
      popup: {
        background_color: apiData.popupBackgroundColor || defaultSettings.popup.background_color,
        show_border: typeof apiData.popupShowBorder === 'boolean' ? apiData.popupShowBorder : defaultSettings.popup.show_border,
        border_color: apiData.popupBorderColor || defaultSettings.popup.border_color,
        border_radius: typeof apiData.popupBorderRadius === 'number' ? apiData.popupBorderRadius : defaultSettings.popup.border_radius,
        font_color: {
          primary: apiData.popupPrimaryColor || defaultSettings.popup.font_color.primary,
          secondary: apiData.popupSecondaryColor || defaultSettings.popup.font_color.secondary,
        },
        shadow: {
          enabled: typeof apiData.popupShadowEnabled === 'boolean' ? apiData.popupShadowEnabled : defaultSettings.popup.shadow.enabled,
          color: apiData.popupShadowColor || defaultSettings.popup.shadow.color,
          transparency: typeof apiData.popupShadowtransparency === 'number' ? apiData.popupShadowtransparency : defaultSettings.popup.shadow.transparency,
          blur: typeof apiData.popupShadowBlurRadius === 'number' ? apiData.popupShadowBlurRadius : defaultSettings.popup.shadow.blur,
          x: typeof apiData.popupShadowX === 'number' ? apiData.popupShadowX : defaultSettings.popup.shadow.x,
          y: typeof apiData.popupShadowY === 'number' ? apiData.popupShadowY : defaultSettings.popup.shadow.y,
        }
      }
    };
  } catch (error) {
    console.error('Error mapping API data to app format:', error);
    return defaultSettings;
  }
}

export default function Index() {
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const errors = actionData ? actionData.errors : {};
  const settings = actionData ? actionData.settings : false;
  const defauleLocations = loaderData?.locations || [];

  const [locations, setLocations] = useState(defauleLocations);
  const [isLoaded, setIsLoaded] = useState(false);
  const [formState, setFormState] = useState(defaultSettings);
  const [cleanFormState, setCleanFormState] = useState(defaultSettings);
  const isDirty = JSON.stringify(formState) !== JSON.stringify(cleanFormState);
  const shopify = useAppBridge();

  useEffect(() => {
    async function fetchDataClientSide() {
      try {
        const token = await getSessionToken(createApp({ apiKey: shopify.config.apiKey, host: shopify.config?.host, forceRedirect: true }));

        const [settingsResponse, locationsResponse] = await Promise.all([
          fetch(`${process.env.API_DOMAIN}/api/MapDesigner`, {
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              Authorization: `Bearer ${token}`
            }
          }),
          fetch(`${process.env.API_DOMAIN}/api/Locations`, {
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              Authorization: `Bearer ${token}`
            }
          })
        ]);

        const locationsData = await locationsResponse.json();

        const formattedLocations = locationsData.map(location => {
          const formattedHours = location.hrs
            ? location.hrs.map(hour => {
                const dayAbbr = hour.dayOfWeek.substring(0, 3);
                const timeDisplay = `${hour.from}  –  ${hour.to}`;
                return [dayAbbr, timeDisplay, hour.visible];
              })
            : [];

          return {
            ...location,
            hrs: formattedHours
          };
        });

        setLocations(formattedLocations);

        const settingsData = await settingsResponse.json();

        if (settingsData) {
          const mappedSettings = mapApiToAppFormat(settingsData);

          setFormState(mappedSettings);
          setCleanFormState(mappedSettings);
        }
      } catch (error) {
        console.error("Client-side fetch failed:", error);
      } finally {
        setIsLoaded(true);
      }
    }
  
    // If the loader indicated we need client-side fetching, do it
    if (loaderData.needsClientFetch) {
      fetchDataClientSide();
    } else {
      setIsLoaded(true);
    }
  }, [shopify, loaderData]);

  useEffect(() => {
    if (loaderData && loaderData.settings) {
      setFormState(loaderData.settings);
      setCleanFormState(loaderData.settings);
    }
    setTimeout(() => setIsLoaded(true), 1000);
  }, [loaderData]);

  useEffect(() => {
    if (settings) {
      shopify.toast.show("The settings have been updated.");
      setFormState(settings);
      setCleanFormState(settings);
    }
  }, [settings, shopify]);

  const nav = useNavigation();
  const isSaving =
    nav.state === "submitting" && nav.formData?.get("action") !== "delete";
  const isDeleting =
    nav.state === "submitting" && nav.formData?.get("action") === "delete";
  const isLoading = nav.state === "loading";

  const submit = useSubmit();
  function handleSave() {
    const data = new FormData();
    
    // Add ID if available
    data.append('id', (formState.id || 0).toString());
    
    // Theme data
    data.append('themePrimaryColor', formState.theme.color.primary);
    data.append('themeSecondaryColor', formState.theme.color.secondary);
    data.append('themePrimaryFont', formState.theme.primary_font);
    data.append('themeSecondaryFont', formState.theme.secondary_font);
    
    // Map data
    data.append('mapHeight', formState.map.height);
    data.append('mapWidth', formState.map.width);
    data.append('mapCenter', formState.map.center);
    data.append('mapZoomLevel', formState.map.zoom.toString());
    
    // Marker data
    data.append('markerCustom', formState.marker.custom);
    data.append('markerPreset', formState.marker.preset);
    data.append('markerColor', formState.marker.color);
    data.append('markerHeight', formState.marker.height);
    data.append('markerWidth', formState.marker.width);
    
    // Popup data
    data.append('popupBackgroundColor', formState.popup.background_color);
    data.append('popupBorderColor', formState.popup.border_color);
    data.append('popupShowBorder', formState.popup.show_border.toString());
    data.append('popupBorderRadius', formState.popup.border_radius.toString());
    data.append('popupPrimaryColor', formState.popup.font_color.primary);
    data.append('popupSecondaryColor', formState.popup.font_color.secondary);
    data.append('popupShadowColor', formState.popup.shadow.color);
    data.append('popupShadowEnabled', formState.popup.shadow.enabled.toString());
    data.append('popupShadowtransparency', formState.popup.shadow.transparency.toString());
    data.append('popupShadowBlurRadius', formState.popup.shadow.blur.toString());
    data.append('popupShadowX', formState.popup.shadow.x.toString());
    data.append('popupShadowY', formState.popup.shadow.y.toString());
    submit(data, { method: "post" });
  }

  function formatTimeClientSide(time) {
    if (!time) return '';

    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'pm' : 'am';
    const hour12 = hour % 12 || 12;

    return `${hour12}:${minutes}${ampm}`;
  }

  const [selectedTab, setSelectedTab] = useState(0);

  const handleTabChange = useCallback(
    (value: number) => {
      if (!loaderData || !isLoaded) return;
      setSelectedTab(value);
    },
    [selectedTab, loaderData, isLoaded],
  );

  const UpdateAction = (field: string, value: ThemeType|MapType|MarkerType|PopupType) => {
    setFormState({...formState, [field]: value});
  }

  return (
    <Box>
      {isLoading && (<LoadingScreen />)}
      {(!loaderData || !isLoaded) ? (
        <Skeleton />
      ) : (
        <MapPreviewer settings={formState} locations={locations} />
      )}

      <Page>
        <Box paddingBlockStart="400">
          <InlineStack align='space-between' gap="400">
            <Box>
              <Text as='h2' variant='headingLg'>Map Designer</Text>
            </Box>
            
            <InlineStack wrap={false} gap="200">
              {/* <Button icon={ViewIcon} onClick={handlePreviewClick}>Preview</Button> */}
              <div className='button-fixer button-fixer--green'>
                <Button 
                  icon={SaveIcon} 
                  variant='primary' 
                  disabled={!isDirty || isSaving}
                  loading={isSaving}
                  onClick={handleSave}
                >
                  Save
                </Button>
              </div>
            </InlineStack>
          </InlineStack>
        </Box>
        
        <Box paddingBlockEnd='400'>
          <Bleed marginInline='200'>
            <Tabs tabs={tabs} selected={selectedTab} onSelect={handleTabChange}>
              {(!loaderData || !isLoaded) ? (
                <SkeletonContent />
              ) : (
                <Box paddingBlock="400" paddingInline="200">
                  {
                    {
                      0: <ThemeBlock settings={formState.theme} update={UpdateAction}/>,
                      1: <PopupBlock settings={formState.popup} update={UpdateAction} />,
                      // 2: <MapBlock settings={formState.map} update={UpdateAction} />,
                      2: <Card><MarkerBlock settings={formState.marker} update={UpdateAction} /></Card>,
                    }[selectedTab]
                  }
                </Box>
              )}
            </Tabs>
          </Bleed>
        </Box>
      </Page>
    </Box>
  );
}