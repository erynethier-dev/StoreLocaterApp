import {useState, useEffect, useCallback} from 'react';
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useSearchParams, useFetcher, useLoaderData, useActionData, useNavigation, useSubmit, replace, useNavigate } from "@remix-run/react";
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
  Modal
} from "@shopify/polaris";

import {
  LocationIcon,
  ReturnIcon,
  SettingsIcon,
} from "@shopify/polaris-icons";

import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../../shopify.server";

import { Skeleton } from './skeleton';
import { GMapForm } from './gmap';
import { RetailersForm } from './retailers';
import { B2BForm } from './b2b';
import { FaireForm, FaireStatusResponse } from './faire';
import { getDateBy } from 'app/components/Functions';
import {ActionDataType, defaultSettings, B2BDataType, FaireDataType, RetailerType} from "./defines";
import { getSessionToken } from 'app/get-session-token';
import createApp from '@shopify/app-bridge';

import { LoadingScreen } from 'app/components/LoadingScreen';
export interface ShopifyB2BStatusResponse {
  isSameB2BStore: boolean;
  b2BStoreUrl: string;
  accessToken: string;
  lastSynced: string | null;
  SyncType: string;
  FrequencyId: number;
}

async function makeApiRequest(url, method = 'GET', data = null, headers = {}) {
  const options = {
    method,
    headers
  };

  if (data && (method === 'POST' || method === 'PUT')) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(url, options);

  if (response.status === 204) {
    return null;
  }
  
  return await response.json();
}

export async function action({ request, params }) {
  const { session } = await authenticate.admin(request);
  const { shop, accessToken } = session;

  /** @type {any} */
  const formData = await request.formData();
  const data = {
    ...Object.fromEntries(formData),
    shop,
  };
  
  const defaultResponse:ActionDataType = {
    errors: {},
    settings: false,
  };

  const authHeader = request.headers.get('authorization');
  const headers = {
    'Authorization': `${authHeader}`,
    'Content-Type': 'application/json' 
  };

  if (formData.has('integrationAction') && formData.get('integrationAction') === 'updateGMap') {
    try {
      const apiKey = {
        apiKey: formData.get('apiKey')
      };
      
      const updatedGMap = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/GMap`, 'PUT', apiKey, headers);
      
      const settings = {
        ...formData.has('settings') ? JSON.parse(formData.get('settings')) : defaultSettings,
        gmap: {
          apiKey: updatedGMap.apiKey
        }
      };
      
      return Response.json({ ...defaultResponse, settings });
    } catch (error) {
      console.error("Google Maps API error:", error);
      return Response.json({
        ...defaultResponse, 
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  // if (formData.has('integrationAction') && formData.get('integrationAction') === 'updateRetailers') {
  //   try {
  //     const retailers = JSON.parse(formData.get('retailers'));
      
  //     await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Retailers/map-to-shop`, 'POST', retailers, headers);
      
  //     const settings = {
  //       ...formData.has('settings') ? JSON.parse(formData.get('settings')) : defaultSettings,
  //       retailers: retailers
  //     };
      
  //     return Response.json({ ...defaultResponse, settings });
  //   } catch (error) {
  //     console.error("Retailers API error:", error);
  //     return Response.json({
  //       ...defaultResponse, 
  //       errors: { api: error.message }
  //     }, { status: 500 });
  //   }
  // }

  if (formData.has('integrationAction') && formData.get('integrationAction') === 'updateFaire') {
    try {
      const faire = JSON.parse(formData.get('faire'));
      
      const settings = {
        ...formData.has('settings') ? JSON.parse(formData.get('settings')) : defaultSettings,
        faire: faire
      };

      return Response.json({ ...defaultResponse, settings });
    } catch (error) {
      console.error("Faire API error:", error);
      return Response.json({
        ...defaultResponse,
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  if (formData.has('integrationAction') && formData.get('integrationAction') === 'updateFaireSync') {
    try {
      const faire = JSON.parse(formData.get('faire'));
      const updatedSync = {
        SyncType: faire.SyncType,
        FrequencyId: faire.FrequencyId
      }
      const updateSyncResult = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Faire/Update-sync-preference`, 'PUT', updatedSync, headers);

      const settings = {
        ...formData.has('settings') ? JSON.parse(formData.get('settings')) : defaultSettings,
        faire: faire
      };

      return Response.json({ ...defaultResponse, settings });
    } catch (error) {
      console.error("Faire API error:", error);
      return Response.json({
        ...defaultResponse,
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  if (formData.has('integrationAction') && formData.get('integrationAction') === 'revokeFaire') {
    try {
      const revokeResult = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Faire/revoke-access`, 'DELETE', null, headers);

      if (revokeResult && revokeResult.success) {
        const currentSettings = formData.has('settings')
          ? JSON.parse(formData.get('settings'))
          : defaultSettings;

        const settings = {
          ...currentSettings,
          faire: {
            ...currentSettings.faire,
            enabled: false
          }
        };

        const faireStatusResponse = makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Faire/status`, 'GET', null, headers).catch(error => {
          console.error("Faire Status API error:", error);
          return null;
        });

        if (faireStatusResponse) {
          return Response.json({ ...defaultResponse, settings, faireStatus: faireStatusResponse, faireRevoked: true });
        }

        return Response.json({ ...defaultResponse, settings, faireRevoked: true });
      } else {
        throw new Error(revokeResult?.message || "Failed to revoke Faire access");
      }
    } catch (error) {
      console.error("Faire Revoke API error:", error);
      return Response.json({
        ...defaultResponse,
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  if (formData.has('integrationAction') && formData.get('integrationAction') === 'resyncFaire') {
    try {
      const syncData = JSON.parse(formData.get('syncData'));
      const formattedStartDate = syncData.start instanceof Date ? syncData.start.toISOString() : new Date(syncData.start).toISOString();
      const formattedEndDate = syncData.end instanceof Date ? syncData.end.toISOString() : new Date(syncData.end).toISOString();
      const payloadData = {
        startDate: formattedStartDate,
        endDate: formattedEndDate
      };
      const resyncResult = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Faire/resync`, 'POST', payloadData, headers);
      
      if (resyncResult && resyncResult.success) {
        const currentSettings = formData.has('settings')
          ? JSON.parse(formData.get('settings'))
          : defaultSettings;

        const settings = {
          ...currentSettings,
          faire: {
            ...currentSettings.faire,
            sync: {
              ...currentSettings.faire.sync,
              last: new Date()
            }
          }
        };

        return Response.json({ ...defaultResponse, settings, faireResynced: true });
      } else {
        throw new Error(resyncResult?.message || "Failed to resync Faire");
      }
    } catch (error) {
      console.error("Faire Resync API error:", error);
      return Response.json({
        ...defaultResponse, 
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  // Shopify B2B Integration actions
  if (formData.has('integrationAction') && formData.get('integrationAction') === 'updateB2B') {
    try {
      const b2b = JSON.parse(formData.get('b2b'));
      let b2bApiResponse;
      let method = 'POST'; // Default to create new integration
      
      // Check if B2B is already integrated to determine POST or PUT
      try {
        const existingB2B = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/ShopifyB2B`, 'GET', null, headers);
        if (existingB2B && existingB2B !== 'ShopifyB2B integration not found' && existingB2B.status !== 403) {
          method = 'PUT'; // Update existing integration
        }
      } catch (error) {
        // If 404, it means B2B is not integrated yet - use POST
        method = 'POST';
      }
      
      // Prepare the request payload
      const payload = {
        isSameB2BStore: b2b.is_customers_here,
        b2BStoreUrl: b2b.is_customers_here ? `https://${shop}` : b2b.public_key,
        accessToken: b2b.is_customers_here ? accessToken : b2b.private_key
      };
      
      b2bApiResponse = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/ShopifyB2B`, method, payload, headers);
      
      // Ensure we preserve existing sync dates if available
      const syncDates = {
        start: b2b.sync?.start || new Date(new Date().setDate(new Date().getDate() - 30)),
        end: b2b.sync?.end || new Date(),
        last: b2bApiResponse.lastSynced ? new Date(b2bApiResponse.lastSynced) : null
      };
      
      // Update settings with the response data
      const settings = {
        ...formData.has('settings') ? JSON.parse(formData.get('settings')) : defaultSettings,
        b2b: {
          ...b2b,
          enabled: true, // Always set to true when successfully updated
          sync: syncDates
        }
      };
      
      return Response.json({ ...defaultResponse, settings, b2bUpdated: true });
    } catch (error) {
      console.error("Shopify B2B API error:", error);
      return Response.json({
        ...defaultResponse, 
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  

  if (formData.has('integrationAction') && formData.get('integrationAction') === 'updateB2BSync') {
    try {
      const b2b = JSON.parse(formData.get('b2b'));
      let b2bApiResponse;
      let method = 'POST'; // Default to create new integration
      
      // Check if B2B is already integrated to determine POST or PUT
      try {
        const existingB2B = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/ShopifyB2B`, 'GET', null, headers);
        if (existingB2B && existingB2B !== 'ShopifyB2B integration not found' && existingB2B.status !== 403) {
          method = 'PUT'; // Update existing integration
        }
      } catch (error) {
        // If 404, it means B2B is not integrated yet - use POST
        method = 'POST';
      }
      
      // Prepare the request payload
      const payloadData = {
        isSameB2BStore: b2b.is_customers_here,
        b2BStoreUrl: b2b.is_customers_here ? `https://${shop}` : b2b.public_key,
        accessToken: b2b.is_customers_here ? accessToken : b2b.private_key,
        SyncType: b2b.SyncType,
        FrequencyId: b2b.FrequencyId || 0
      };
      
      b2bApiResponse = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/ShopifyB2B`, method, payloadData, headers);
      
      // Ensure we preserve existing sync dates if available
      const syncDates = {
        start: b2b.sync?.start || new Date(new Date().setDate(new Date().getDate() - 30)),
        end: b2b.sync?.end || new Date(),
        last: b2bApiResponse.lastSynced ? new Date(b2bApiResponse.lastSynced) : null
      };
      
      // Update settings with the response data
      const settings = {
        ...formData.has('settings') ? JSON.parse(formData.get('settings')) : defaultSettings,
        b2b: {
          ...b2b,
          enabled: true, // Always set to true when successfully updated
          sync: syncDates
        }
      };
      
      return Response.json({ ...defaultResponse, settings, payloadData });
    } catch (error) {
      console.error("Shopify B2B API error:", error);
      return Response.json({
        ...defaultResponse, 
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  if (formData.has('integrationAction') && formData.get('integrationAction') === 'revokeB2B') {
    try {
      const revokeResult = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/ShopifyB2B/revoke-access`, 'DELETE', null, headers);

      if (revokeResult && revokeResult.success) {
        const currentSettings = formData.has('settings')
          ? JSON.parse(formData.get('settings'))
          : defaultSettings;

        const settings = {
          ...currentSettings,
          b2b: {
            ...currentSettings.b2b,
            enabled: false
          }
        };

        return Response.json({ ...defaultResponse, settings, b2bRevoked: true });
      } else {
        throw new Error(revokeResult?.message || "Failed to revoke Shopify B2B access");
      }
    } catch (error) {
      console.error("Shopify B2B Revoke API error:", error);
      return Response.json({
        ...defaultResponse,
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  if (formData.has('integrationAction') && formData.get('integrationAction') === 'resyncB2B') {
    try {
      const syncData = JSON.parse(formData.get('syncData'));
      const formattedStartDate = syncData.start instanceof Date ? syncData.start.toISOString() : new Date(syncData.start).toISOString();
      const formattedEndDate = syncData.end instanceof Date ? syncData.end.toISOString() : new Date(syncData.end).toISOString();

      const resyncResult = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/ShopifyB2B/resync`, 'POST', {
        startDate: formattedStartDate,
        endDate: formattedEndDate
      }, headers);

      if (resyncResult && resyncResult.success) {
        const currentSettings = formData.has('settings')
          ? JSON.parse(formData.get('settings'))
          : defaultSettings;

        const settings = {
          ...currentSettings,
          b2b: {
            ...currentSettings.b2b,
            sync: {
              ...currentSettings.b2b.sync,
              last: new Date()
            }
          }
        };

        return Response.json({ ...defaultResponse, settings, b2bResynced: true });
      } else {
        throw new Error(resyncResult?.message || "Failed to resync Shopify B2B");
      }
    } catch (error) {
      console.error("Shopify B2B Resync API error:", error);
      return Response.json({
        ...defaultResponse, 
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  return Response.json({ ...defaultResponse, errors: { form: "No action specified" } });
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const { shop, accessToken } = session;
  // TODO - Load settings
  const authHeader = request.headers.get('authorization');

  if (!authHeader) {
    return Response.json({
      settings: defaultSettings,
      needsClientFetch: true
    });
  }
  
  const headers = {
    'Authorization': `${authHeader}`,
    'Content-Type': 'application/json' 
  };

  try {
    const [gmapResponse, faireStatusResponse, b2bStatusResponse, subscriptionResponse, frequencyResponse] = await Promise.all([
      makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/GMap`, 'GET', null, headers),
      // makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Retailers`, 'GET', null, headers),
      // makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Retailers/map-to-shop`, 'GET', null, headers),
      makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Faire/status`, 'GET', null, headers).catch(error => {
        console.error("Faire Status API error:", error);
        return null;
      }),
      makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/ShopifyB2B`, 'GET', null, headers).catch(error => {
        console.error("Shopify B2B Status API error:", error);
        return null;
      }),
      makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription`, 'GET', null, headers).catch(error => {
        console.error("Subscription API error:", error);
        return null;
      }),
      makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Sync-frequencies`, 'GET', null, headers)
    ]);

    // const [faireStatusResponse] = await Promise.all([
    //   makeApiRequest(GMAP_ENDPOINT, 'GET', null, headers),
    //   makeApiRequest(RETAILERS_ENDPOINT, 'GET', null, headers),
    //   makeApiRequest(RETAILERS_MAP_ENDPOINT, 'GET', null, headers),
    //   makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Faire/status`, 'GET', null, headers).catch(error => {
    //     console.error("Faire Status API error:", error);
    //     return null; // Return null if Faire status API fails, so other APIs can still proceed
    //   }),
    //   makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/ShopifyB2B`, 'GET', null, headers).catch(error => {
    //     console.error("Shopify B2B Status API error:", error);
    //     return null; // Return null if B2B status API fails, so other APIs can still proceed
    //   })
    // ]);

    let settings = {};

    // if (retailersMappingResponse && Array.isArray(retailersMappingResponse) ) {
    //   settings = {
    //     ...defaultSettings,
    //     gmap: {
    //       key: gmapResponse.apiKey
    //     },
    //     retailers: retailersMappingResponse.map(id => id.toString())
    //   };
    // } else {
    //   settings = {
    //     ...defaultSettings,
    //     gmap: {
    //       key: gmapResponse.apiKey
    //     },
    //     retailers: []
    //   };
    // }

    if (gmapResponse && gmapResponse.status !== 403) {
      settings.gmap = {
        ...settings.gmap,
        apiKey: gmapResponse.apiKey
      }
    }

    if (faireStatusResponse && faireStatusResponse.status !== 403) {
      settings.faire = {
        ...settings.faire,
        enabled: true,
        SyncType: faireStatusResponse.syncType,
        FrequencyId: faireStatusResponse.frequencyId,
        isIntegrated: faireStatusResponse.isIntegrated,
        authorizationURL: faireStatusResponse.authorizationURL,
        frequencyId: faireStatusResponse.frequencyId
      }
    }
    
    // If B2B is integrated, update the settings
    if (b2bStatusResponse && b2bStatusResponse !== 'ShopifyB2B integration not found' && b2bStatusResponse.status !== 403) {
      settings.b2b = {
        ...settings.b2b,
        enabled: true,
        SyncType: b2bStatusResponse.syncType,
        FrequencyId: b2bStatusResponse.frequencyId,
        is_customers_here: b2bStatusResponse.isSameB2BStore,
        is_customers_out: !b2bStatusResponse.isSameB2BStore,
        public_key: b2bStatusResponse.isSameB2BStore ? '' : b2bStatusResponse.b2BStoreUrl,
        private_key: b2bStatusResponse.isSameB2BStore ? '' : b2bStatusResponse.accessToken,
        sync: {
          last: b2bStatusResponse.lastSynced ? new Date(b2bStatusResponse.lastSynced) : null,
          start: new Date(new Date().setDate(new Date().getDate() - 30)),
          end: new Date()
        }
      };
    } else {
      settings.b2b = {
        ...settings.b2b,
        enabled: false
      };
    }
    
    // Determine current plan
    let enableFaire = false;
    let enableB2B = false;
    let currentPlan = 'basic'
    if (subscriptionResponse && subscriptionResponse.plan) {
      enableFaire = subscriptionResponse.plan.faireIntegration;
      enableB2B = subscriptionResponse.plan.shopifyB2BIntegrations;
      currentPlan = subscriptionResponse.plan.planName.toLowerCase();
    }

    return Response.json({
      settings,
      // availableRetailers: retailersResponse,
      faireStatus: faireStatusResponse,
      b2bStatus: b2bStatusResponse,
      frequencies: frequencyResponse,
      enableB2B: enableB2B,
      enableFaire: enableFaire,
      accessToken: accessToken
    });
  } catch (error) {
    console.error("API error:", error);
    let fallbackPlans = [];
    let fallbackSubscription = null;
    
    try {
      [fallbackPlans, fallbackSubscription] = await Promise.all([
        makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription/Plans`, 'GET', null, headers),
        makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription`, 'GET', null, headers).catch(() => null)
      ]);
    } catch (criticalError) {
      console.error("Critical APIs also failed:", criticalError);
    }
  
    let enableFaire = false;
    let enableB2B = false;
    let currentPlan = 'basic'

    if (fallbackSubscription && fallbackSubscription.plan) {
      enableFaire = fallbackSubscription.plan.faireIntegration;
      enableB2B = fallbackSubscription.plan.shopifyB2BIntegrations;
      currentPlan = fallbackSubscription.plan.planName.toLowerCase();

    }

    return Response.json({ 
      settings: defaultSettings,
      enableB2B: enableB2B,
      enableFaire: enableFaire,
      currentPlan: currentPlan,
      accessToken: null,
      errors: { api: error.message }
    });
  }
};

export default function Index() {
  
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const errors = actionData ? actionData.errors : {};
  const settings = actionData ? actionData.settings : false;
  console.log(loaderData, actionData, "loaderData")
  // const faireStatus = loaderData.faireStatus as FaireStatusResponse;
  const b2bStatus = loaderData.b2bStatus as ShopifyB2BStatusResponse;
  const frequencies = loaderData.frequencies;
  const enableB2B = loaderData.enableB2B;
  const enableFaire = loaderData.enableFaire;
  const faireRevoked = actionData ? actionData.faireRevoked : false;
  const faireResynced = actionData ? actionData.faireResynced : false;
  const b2bUpdated = actionData ? actionData.b2bUpdated : false;
  const b2bRevoked = actionData ? actionData.b2bRevoked : false;
  const b2bResynced = actionData ? actionData.b2bResynced : false;

  const [searchParams, setSearchParams] = useSearchParams();
  const [isLoaded, setIsLoaded] = useState(false);
  const [formState, setFormState] = useState(defaultSettings);
  const [currentPlan, setCurrentPlan] = useState(loaderData.currentPlan || 'basic');
  // const [availableRetailers, setAvailableRetailers] = useState(loaderData.availableRetailers || []);
  const [accessToken, setAccessToken] = useState(loaderData.accessToken || null);
  const [faireStatus, setFaireStatus] = useState(loaderData.faireStatus as FaireStatusResponse);
  const [cleanFormState, setCleanFormState] = useState(defaultSettings);
  const isDirty = JSON.stringify(formState) !== JSON.stringify(cleanFormState);
  const navigate = useNavigate();

  const availableTabs = 'gmap,faire,b2b'.split(',');
  const [selectedTab, setSelectedTab] = useState('gmap');
  const shopify = useAppBridge();

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successModalMessage, setSuccessModalMessage] = useState('');
  const [successModalTitle, setSuccessModalTitle] = useState('');

  useEffect(() => {
    async function fetchDataClientSide() {
      try {
        const token = await getSessionToken(createApp({ apiKey: shopify.config.apiKey, host: shopify.config?.host, forceRedirect: true }));

        const headers = {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`
        };

        const [gmapResponse, faireStatusResponse, b2bStatusResponse, subscriptionResponse] = await Promise.all([
          makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/GMap`, 'GET', null, headers),
          // makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Retailers`, 'GET', null, headers),
          // makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Retailers/map-to-shop`, 'GET', null, headers),
          makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Faire/status`, 'GET', null, headers).catch(error => {
            console.error("Faire Status API error:", error);
            return null;
          }),
          makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/ShopifyB2B`, 'GET', null, headers).catch(error => {
            console.error("Shopify B2B Status API error:", error);
            return null;
          }),
          makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription`, 'GET', null, headers).catch(error => {
            console.error("Subscription API error:", error);
            return null;
          })
        ]);

        if (subscriptionResponse && subscriptionResponse.plan) {
          setCurrentPlan(subscriptionResponse.plan.planName.toLowerCase());
        }

        let settings = {};

        // if (retailersMappingResponse && Array.isArray(retailersMappingResponse)) {
        //   settings = {
        //     ...defaultSettings,
        //     gmap: {
        //       key: gmapResponse.apiKey
        //     },
        //     retailers: retailersMappingResponse.map(id => id.toString())
        //   };
        // } else {
        //   settings = {
        //     ...defaultSettings,
        //     gmap: {
        //       key: gmapResponse.apiKey
        //     },
        //     retailers: []
        //   };
        // }

        if (b2bStatusResponse && b2bStatusResponse.status !== 403) {
          settings.b2b = {
            ...settings.b2b,
            enabled: true,
            is_customers_here: b2bStatusResponse.isSameB2BStore,
            is_customers_out: !b2bStatusResponse.isSameB2BStore,
            public_key: b2bStatusResponse.isSameB2BStore ? '' : b2bStatusResponse.b2BStoreUrl,
            private_key: b2bStatusResponse.isSameB2BStore ? '' : b2bStatusResponse.accessToken,
            sync: {
              last: b2bStatusResponse.lastSynced ? new Date(b2bStatusResponse.lastSynced) : null,
              start: new Date(new Date().setDate(new Date().getDate() - 30)),
              end: new Date()
            }
          };
        } else {
          settings.b2b = {
            ...settings.b2b,
            enabled: false
          };
        }

        if (b2bStatusResponse && b2bStatusResponse !== 'ShopifyB2B integration not found' && b2bStatusResponse.status !== 403) {
          settings.b2b = {
            ...settings.b2b,
            enabled: true,
            is_customers_here: b2bStatusResponse.isSameB2BStore,
            is_customers_out: !b2bStatusResponse.isSameB2BStore,
            public_key: b2bStatusResponse.isSameB2BStore ? '' : b2bStatusResponse.b2BStoreUrl,
            private_key: b2bStatusResponse.isSameB2BStore ? '' : b2bStatusResponse.accessToken,
            sync: {
              last: b2bStatusResponse.lastSynced ? new Date(b2bStatusResponse.lastSynced) : null,
              start: new Date(new Date().setDate(new Date().getDate() - 30)),
              end: new Date()
            }
          };
        } else {
          settings.b2b = {
            ...settings.b2b,
            enabled: false
          };
        }

        if (settings.b2b && settings.b2b.sync) {
          settings.b2b.sync.start = getDateBy(settings.b2b.sync.start);
          settings.b2b.sync.end = getDateBy(settings.b2b.sync.end);
          settings.b2b.sync.last = getDateBy(settings.b2b.sync.last);
        }

        if (settings.faire && settings.faire.sync) {
          settings.faire.sync.start = getDateBy(settings.faire.sync.start);
          settings.faire.sync.end = getDateBy(settings.faire.sync.end);
          settings.faire.sync.last = getDateBy(settings.faire.sync.last);
        }

        setFaireStatus(faireStatusResponse);
        // setAvailableRetailers(retailersResponse);
        setFormState(settings);
        setCleanFormState(settings);
        setAccessToken(token);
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
    if (actionData) {
      setFormState(actionData);
      if (actionData.faireStatus) {
        setFaireStatus(actionData.faireStatus);
      }
    }
  }, [actionData])

  useEffect(() => {
    if (availableTabs.includes(searchParams.get('tab')) && (searchParams.get('tab') != selectedTab)) {
      setSelectedTab(searchParams.get('tab'));
    }
  }, [selectedTab, searchParams.get('tab')]);

  useEffect(() => {
    if (loaderData.settings) {
      if (loaderData.settings.b2b && loaderData.settings.b2b.sync) {
        loaderData.settings.b2b.sync.start = getDateBy(loaderData.settings.b2b.sync.start);
        loaderData.settings.b2b.sync.end = getDateBy(loaderData.settings.b2b.sync.end);
        loaderData.settings.b2b.sync.last = getDateBy(loaderData.settings.b2b.sync.last);
      }

      if (loaderData.settings.faire && loaderData.settings.faire.sync) {
        loaderData.settings.faire.sync.start = getDateBy(loaderData.settings.faire.sync.start);
        loaderData.settings.faire.sync.end = getDateBy(loaderData.settings.faire.sync.end);
        loaderData.settings.faire.sync.last = getDateBy(loaderData.settings.faire.sync.last);
      }

      setFormState(loaderData.settings);
      setCleanFormState(loaderData.settings);
    }

    if (loaderData.faireStatus && !loaderData.needsClientFetch) {
      setFaireStatus(loaderData.faireStatus);
    }

    console.log(formState, "form Data")
    
    setTimeout(() => setIsLoaded(true), 1000);
  }, [loaderData]);

  useEffect(() => {
    const wasFaireJustEnabled = faireStatus?.isIntegrated && 
      !loaderData.faireStatus?.isIntegrated;

    if (wasFaireJustEnabled) {
      setSuccessModalTitle('Faire Integration Enabled');
      setSuccessModalMessage("The Faire integration has been enabled. Companies who have ordered in the last 6 months will be automatically synced to your map as long as they have a public address for their brick-and-mortar store listed with Google. Depending on how many retailers you have, it may take some time to fully sync. Please go to the All Locations tab, and filter by 'Faire' to ensure your locations are being added properly.");
      setShowSuccessModal(true);
    }
  }, [faireStatus?.isIntegrated]);

  useEffect(() => {
    if (settings) {
      shopify.toast.show("The settings have been updated.");
      setFormState(settings);
      setCleanFormState(settings);
    }

    if (faireRevoked) {
      shopify.toast.show("Faire access has been revoked successfully.");
      fetchUpdatedFaireStatus();
    }

    if (faireResynced) {
      shopify.toast.show("Faire resync has been initiated successfully.");
      navigate('.?tab=faire', { replace: true });
    }

    if (faireRevoked) {
      shopify.toast.show("Faire access has been revoked successfully.");
      // Refetch Faire status after successful revoke
      fetchUpdatedFaireStatus();
    }

    if (b2bUpdated) {
      setSuccessModalTitle('Shopify B2B Integration Enabled');
      setSuccessModalMessage("The Shopify B2B integration has been enabled. Companies who have ordered in the last 30 days will be automatically synced to your map as long as they have a public address for their brick-and-mortar store listed with Google. Depending on how many retailers you have, it may take some time to fully sync. Please go to the All Locations tab, and filter by 'Shopify B2B' to ensure your locations are being added properly.");
      setShowSuccessModal(true);
    }
    
    if (b2bRevoked) {
      shopify.toast.show("Shopify B2B access has been revoked successfully.");
      navigate('.', { replace: true });
    }
    
    if (b2bResynced) {
      shopify.toast.show("Shopify B2B resync has been initiated successfully.");
    }
  }, [settings, faireRevoked, faireResynced, b2bUpdated, b2bRevoked, b2bResynced, shopify]);

  const nav = useNavigation();
  const isSaving =
    nav.state === "submitting" && nav.formData?.get("action") !== "delete";
  const isDeleting =
    nav.state === "submitting" && nav.formData?.get("action") === "delete";
  const isLoading = nav.state === "loading";
  
  const submit = useSubmit();
  function handleSave() {
    const data = {
      // TODO - settings values
    };
  
    setCleanFormState({ ...formState });
    submit(data, { method: "post" });
  }

  const fetchUpdatedFaireStatus = async () => {
    try {
      const token = await getSessionToken(createApp({ apiKey: shopify.config.apiKey, host: shopify.config?.host, forceRedirect: true }));

      const headers = {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`
      };

      const updatedFaireStatus = await makeApiRequest(`${process.env.API_DOMAIN}/api/Integrations/Faire/status`, 'GET', null, headers).catch(error => {
        console.error("Faire Status API error:", error);
        return null;
      });

      setFaireStatus(updatedFaireStatus);
    } catch (error) {
      console.error("Failed to fetch updated Faire status:", error);
    }
  };

  const handleTabChange = useCallback(
    (value: string) => {
      if (!loaderData || !isLoaded) return;
      setSelectedTab(value);

      searchParams.set('tab', value);
      setSearchParams(searchParams, {
        preventScrollReset: true,
      });
    },
    [selectedTab, loaderData, isLoaded],
  );

  const gmapUpdateAction = (key: string) => {
    const formData = new FormData();
    formData.append('integrationAction', 'updateGMap');
    formData.append('apiKey', key);
    formData.append('settings', JSON.stringify(formState));
    submit(formData, { method: "post" });
  };

  // const retailersUpdateAction = (id: string, checked: boolean) => {
  //   let retailers = [...formState.retailers];

  //   if (checked) {
  //     if (!retailers.includes(id)) retailers.push(id);
  //   } else {
  //     retailers = retailers.filter(function(item) {
  //       return item !== id
  //     });
  //   }

  //   setFormState({...formState, retailers});
  //   const formData = new FormData();
  //   formData.append('integrationAction', 'updateRetailers');
  //   formData.append('retailers', JSON.stringify(retailers));
  //   formData.append('settings', JSON.stringify({...formState, retailers}));
    
  //   submit(formData, { method: "post" });
  // };

  const b2bUpdateAction = (b2b: B2BDataType) => {
    setFormState({...formState, b2b});
    
    const formData = new FormData();
    formData.append('integrationAction', 'updateB2B');
    formData.append('b2b', JSON.stringify(b2b));
    formData.append('settings', JSON.stringify({...formState, b2b}));
    
    submit(formData, { method: "post" });
  }

  const b2bSyncUpdateAction = (b2b: B2BDataType) => {
    setFormState({...formState, b2b});
    const formData = new FormData();
    formData.append('integrationAction', 'updateB2BSync');
    formData.append('b2b', JSON.stringify(b2b));
    formData.append('settings', JSON.stringify({...formState, b2b}));
    
    submit(formData, { method: "put" });
  }
  
  const b2bRevokeAction = () => {
    const formData = new FormData();
    formData.append('integrationAction', 'revokeB2B');
    formData.append('settings', JSON.stringify(formState));
    
    submit(formData, { method: "post" });
  };
  
  const b2bResyncAction = (syncData: {start: Date, end: Date}) => {
    const formData = new FormData();
    formData.append('integrationAction', 'resyncB2B');
    formData.append('syncData', JSON.stringify(syncData));
    formData.append('settings', JSON.stringify(formState));
    
    submit(formData, { method: "post" });
  };

  const faireUpdateAction = (faire: FaireDataType) => {
    setFormState({...formState, faire});

    const formData = new FormData();
    formData.append('integrationAction', 'updateFaire');
    formData.append('faire', JSON.stringify(faire));
    formData.append('settings', JSON.stringify({...formState, faire}));

    submit(formData, { method: "post" });
  }

  const faireSyncUpdateAction = (faire: FaireDataType) => {
    setFormState({...formState, faire});

    const formData = new FormData();
    formData.append('integrationAction', 'updateFaireSync');
    formData.append('faire', JSON.stringify(faire));
    formData.append('settings', JSON.stringify({...formState, faire}));

    submit(formData, { method: "post" });
  }

  const faireRevokeAction = async () => {
    const formData = new FormData();
    formData.append('integrationAction', 'revokeFaire');
    // formData.append('settings', JSON.stringify(formState));

    submit(formData, { method: "post" });
  };

  const faireResyncAction = (syncData: {start: Date, end: Date}) => {
    const formData = new FormData();
    formData.append('integrationAction', 'resyncFaire');
    formData.append('syncData', JSON.stringify(syncData));
    formData.append('settings', JSON.stringify(formState));

    submit(formData, { method: "post" });
  };

  // const mapApiRetailersToUiFormat = () => {
  //   if (!availableRetailers || availableRetailers.length === 0) {
  //     return null;
  //   }
    
  //   return availableRetailers.map(retailer => ({
  //     id: retailer.id.toString(),
  //     label: retailer.name,
  //     icon: retailer.logo || `/images/retailers/logo-${retailer.name.toLowerCase().replace(/\s+/g, '')}.svg`,
  //   }));
  // };

  const refreshData = () => {
    navigate('.', { replace: true });
  };

  const handleUpgradePlan = () => {
    const shopDomain = shopify.config?.shop;
    if (shopDomain) {
      const storeHandle = shopDomain.includes('.myshopify.com') 
        ? shopDomain.replace('.myshopify.com', '')
        : shopDomain;
      const pricingUrl = `https://admin.shopify.com/store/${storeHandle}/charges/dynamic-store-locator/pricing_plans`;
      
      if (window.top) {
        window.top.location.href = pricingUrl;
      } else {
        window.location.href = pricingUrl;
      }
    }
  };

  return (
    <Page title="Integrations">
      {isLoading && (<LoadingScreen />)}
      <Layout>
        <Layout.Section variant="oneThird">
          <Card>
            <Listbox accessibilityLabel="Integrations" onSelect={handleTabChange} key={'tab-' + selectedTab}>

              <Box paddingBlockEnd="200">
                <Text as='h5' variant='headingSm'>Map Providers</Text>
              </Box>

              <Bleed marginInline="200">
                <Listbox.Action value="gmap" selected={selectedTab == 'gmap'}>
                  <InlineStack gap="200">
                    <Icon source={LocationIcon} tone="base" />
                    <Text as="span" variant="bodyMd">Google Maps</Text>
                  </InlineStack>
                </Listbox.Action>
              </Bleed>

              <Box paddingBlockStart="200">
                <Bleed marginInline="400"><Divider /></Bleed>
              </Box>

              <Box paddingBlockStart="400" paddingBlockEnd="200">
              <Text as='h5' variant='headingSm'>Connected Integrations</Text>
              </Box>

              <Bleed marginInline="200">
                
                <Listbox.Action value="faire" selected={selectedTab == 'faire'}>
                  <InlineStack gap="200">
                    <Icon source={SettingsIcon} tone="base" />
                    <Text as="span" variant="bodyMd">Faire</Text>
                  </InlineStack>
                </Listbox.Action>              

                <Listbox.Action value="b2b" selected={selectedTab == 'b2b'}>
                  <InlineStack gap="200">
                    <Icon source={SettingsIcon} tone="base" />
                    <Text as="span" variant="bodyMd">Shopify B2B</Text>
                  </InlineStack>
                </Listbox.Action>

                {/* <Listbox.Action value="retailers" selected={selectedTab == 'retailers'}>
                  <InlineStack gap="200">
                    <Icon source={SettingsIcon} tone="base" />
                    <Text as="span" variant="bodyMd">National Retailers</Text>
                  </InlineStack>
                </Listbox.Action> */}

              </Bleed>

            </Listbox>

          </Card>
        </Layout.Section>
        <Layout.Section>

          {(!loaderData || !isLoaded) ? (
            <Card><Skeleton /></Card>
          ) : (
            <Box>
            {
              {
                'gmap': <GMapForm apiKey={formState?.gmap?.apiKey} updateAction={gmapUpdateAction} />,
                // 'retailers': <RetailersForm 
                //   selected={formState.retailers} 
                //   updateAction={retailersUpdateAction}
                //   apiRetailers={availableRetailers}
                //   currentPlan={currentPlan}
                //   onUpgradePlan={handleUpgradePlan}
                // />,
                'b2b': <B2BForm 
                  settings={formState.b2b}
                  updateAction={b2bUpdateAction}
                  updateSyncAction={b2bSyncUpdateAction}
                  b2bStatus={b2bStatus}
                  frequencies={frequencies}
                  revokeAction={b2bRevokeAction}
                  resyncAction={b2bResyncAction}
                  currentPlan={currentPlan}
                  enableB2B={enableB2B}
                  onUpgradePlan={handleUpgradePlan}
                  accessToken={accessToken}
                />,
                'faire': <FaireForm 
                  settings={formState.faire}
                  updateAction={faireUpdateAction}
                  updateSyncAction={faireSyncUpdateAction}
                  faireStatus={faireStatus}
                  revokeAction={faireRevokeAction}
                  resyncAction={faireResyncAction}
                  frequencies={frequencies}
                  currentPlan={currentPlan}
                  enableFaire={enableFaire}
                  onUpgradePlan={handleUpgradePlan}
                />,
              }[selectedTab]
            }
            </Box>
          )}

        </Layout.Section>
      </Layout>

      <Modal
        open={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title={successModalTitle}
        primaryAction={{
          content: 'OK',
          onAction: () => setShowSuccessModal(false),
        }}
      >
        <Modal.Section>
          <Text as="p">{successModalMessage}</Text>
        </Modal.Section>
      </Modal>
    </Page>
  );
}