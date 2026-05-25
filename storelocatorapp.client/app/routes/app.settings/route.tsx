import {useState, useEffect, useCallback} from 'react';
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useSearchParams, useFetcher, useLoaderData, useActionData, useNavigation, useSubmit } from "@remix-run/react";
import {
  Page,
  Box,
  Tabs,
} from "@shopify/polaris";

import { useAppBridge } from "@shopify/app-bridge-react";
import { Redirect } from "@shopify/app-bridge/actions";
import { authenticate } from "../../shopify.server";
import { getSessionToken } from '@shopify/app-bridge-utils';

import { validateSettings } from "../../models/Settings.server";
import { Skeleton } from './skeleton';
import { LanguageForm } from './language';
import { FiltersForm } from './filters';
import { Plans } from './plans';
import { Installation } from './install';
import {ActionDataType, initFilters, SettingsType, defaultSettings, tabs, languageList} from "./defines";
import { FilterType } from './filters';

import { LoadingScreen } from 'app/components/LoadingScreen';
interface Plan {
  id: number;
  planName: string;
  trialDays: number;
  maxLocations: number;
  isFree: boolean;
  searchFilters: boolean;
  gMap: boolean;
  bulkImport: boolean;
  faireIntegration: boolean;
  retailerLocations: boolean;
  shopifyB2BIntegrations: boolean;
  prioritySupport: boolean;
  price: number;
  currencyCode: string;
}

interface CurrentSubscription {
  planId: number;
  status: string;
  planStartDate: string;
  trialEndDate: string;
  createdOn: string;
  updatedOn: string;
  plan: Plan;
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
  
  if (!response.ok) {
    throw new Error(`API request failed: ${response.statusText}`);
  }
  
  if (response.status === 204) {
    return null;
  }
  
  return await response.json();
}

export async function action({ request, params }) {
  const { session } = await authenticate.admin(request);
  const { shop } = session;

  /** @type {any} */
  const formData = await request.formData();
  const data = {
    ...Object.fromEntries(formData),
    shop,
  };
  
  const defaultResponse: ActionDataType = {
    errors: {},
    settings: false,
  };

  const errors = validateSettings(data);

  if (errors) {
    return Response.json({...defaultResponse, errors}, { status: 422 });
  }

  const authHeader = request.headers.get('authorization');
  const headers = {
    'Authorization': `${authHeader}`,
    'Content-Type': 'application/json' 
  };

  if (formData.has('subscriptionAction') && formData.get('subscriptionAction') === 'create') {
    try {
      const planId = parseInt(formData.get('planId'));
      
      const { session } = await authenticate.admin(request);
      const subscriptionResponse = await makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription`, 'POST', {
        planId,
        accessToken: session.accessToken
      }, headers);
      
      return Response.json({ 
        ...defaultResponse, 
        confirmationUrl: subscriptionResponse.confirmationUrl 
      });
    } catch (error) {
      console.error("Subscription API error:", error);
      return Response.json({
        ...defaultResponse, 
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  // Handle filter actions
  if (formData.has('filterAction')) {
    const filterAction = formData.get('filterAction');
    
    try {
      if (filterAction === 'create') {
        const label = formData.get('label');
        const tag = formData.get('tag') || label;

        const createdFilter = await makeApiRequest(`${process.env.API_DOMAIN}/api/AppSettings/SearchFilters`, 'POST', {
          tag: tag
        }, headers);
        
        return Response.json({ 
          ...defaultResponse, 
          filter: { 
            id: createdFilter.id, 
            label: label, 
            tag: createdFilter.tag 
          } 
        });
      } 
      
      else if (filterAction === 'update') {
        const id = formData.get('id');
        const label = formData.get('label');
        const tag = formData.get('tag') || label;
        
        await makeApiRequest(`${process.env.API_DOMAIN}/api/AppSettings/SearchFilters`, 'PUT', {
          id: parseInt(id),
          tag: tag
        }, headers);
        
        return Response.json({ 
          ...defaultResponse, 
          filter: { 
            id: parseInt(id), 
            label: label, 
            tag: tag 
          } 
        });
      } 
      
      else if (filterAction === 'delete') {
        const id = formData.get('id');
        
        await makeApiRequest(`${process.env.API_DOMAIN}/api/AppSettings/SearchFilters?id=${id}`, 'DELETE', null, headers);
        
        return Response.json({ 
          ...defaultResponse, 
          deletedFilterId: parseInt(id) 
        });
      }
    } catch (error) {
      console.error("Filter API error:", error);
      return Response.json({
        ...defaultResponse, 
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  if (formData.has('settingsAction') && formData.get('settingsAction') === 'update') {
    try {
      const language = formData.get('language');
      const plan = formData.get('plan');
      
      const updatedSettings = await makeApiRequest(`${process.env.API_DOMAIN}/api/AppSettings`, 'PUT', {
        language,
        plan
      }, headers);
      
      const settings = {
        lang: mapLanguageCodeFromName(updatedSettings.language),
        filters: formData.has('filters') ? JSON.parse(formData.get('filters')) : [],
        plan: updatedSettings.plan.toLowerCase()
      };
      
      return Response.json({ ...defaultResponse, settings });
    } catch (error) {
      return Response.json({
        ...defaultResponse, 
        errors: { api: error.message }
      }, { status: 500 });
    }
  }

  return Response.json({ ...defaultResponse, errors: { form: "No action specified" } });
}

function mapLanguageNameFromCode(code) {
  const mapping = {
    'en': 'English',
    'de': 'German',
    'fr': 'French',
    'es': 'Spanish',
    'it': 'Italian'
  };
  return mapping[code] || 'English';
}

function mapLanguageCodeFromName(name) {
  const mapping = {
    'English': 'en',
    'German': 'de',
    'French': 'fr',
    'Spanish': 'es',
    'Italian': 'it'
  };
  return mapping[name] || 'en';
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  
  const authHeader = request.headers.get('authorization');

  if (!authHeader) {
    return Response.json({
      settings: {
        lang: "en",
        filters: [],
        plan: "basic",
      },
      plans: [],
      currentSubscription: null,
      needsClientFetch: true
    });
  }
  
  const headers = {
    'Authorization': `${authHeader}`,
    'Content-Type': 'application/json' 
  };

  const getPrimaryDomain = async () => {
    try {
      const response = await admin.graphql(`
        query {
          shop {
            primaryDomain {
              host
              url
            }
            myshopifyDomain
          }
        }
      `);
      
      const data = await response.json();
      return {
        primaryDomain: data.data.shop.primaryDomain.host,
        primaryDomainUrl: data.data.shop.primaryDomain.url,
        myshopifyDomain: data.data.shop.myshopifyDomain
      };
    } catch (error) {
      console.error("Failed to fetch primary domain:", error);
      return {
        primaryDomain: null,
        primaryDomainUrl: null,
        myshopifyDomain: null
      };
    }
  };

  try {
    const [plansResponse, subscriptionResponse, domainInfo] = await Promise.all([
      makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription/Plans`, 'GET', null, headers),
      makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription', 'GET`, null, headers).catch(() => null),
      getPrimaryDomain()
    ]);

    let appSettingsResponse = null;
    let filtersResponse = null;
    let mapDesignerSettings = null;
    
    if (plansResponse) {
      try {
        [appSettingsResponse, filtersResponse, mapDesignerSettings] = await Promise.all([
          makeApiRequest(`${process.env.API_DOMAIN}/api/AppSettings`, 'GET', null, headers).catch(() => null),
          makeApiRequest(`${process.env.API_DOMAIN}/api/AppSettings/SearchFilters`, 'GET', null, headers).catch(() => null),
          makeApiRequest(`${process.env.API_DOMAIN}/api/MapDesigner`, 'GET', null, headers).catch(() => null)
        ]);
      } catch (settingsError) {
        console.warn("App settings, filters, or map designer API failed, using defaults:", settingsError);
      }
    }

    function mapApiToAppFormat(apiData) {
      if (!apiData) return {};
      
      try {
        return {
          theme: {
            color: {
              primary: apiData.themePrimaryColor || '#111827',
              secondary: apiData.themeSecondaryColor || '#6b7280'
            },
            primary_font: apiData.themePrimaryFont || "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
            secondary_font: apiData.themeSecondaryFont || "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
          },
          map: {
            width: apiData.mapWidth || '1200px',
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
      } catch (error) {
        console.error('Error mapping API data to app format:', error);
        return {};
      }
    }
    
    const filters = filtersResponse ? filtersResponse.map(filter => ({
      id: filter.id,
      label: filter.tag,
      tag: filter.tag
    })) : [];

    const settings = appSettingsResponse ? {
      lang: mapLanguageCodeFromName(appSettingsResponse.language),
      filters: filters,
    } : {
      lang: "en",
      filters: filters,
    };

    return Response.json({ 
      settings, 
      plans: plansResponse || [],
      currentSubscription: subscriptionResponse || null,
      shop: {
        primaryDomain: domainInfo.primaryDomain,
        primaryDomainUrl: domainInfo.primaryDomainUrl,
        myshopifyDomain: domainInfo.myshopifyDomain
      },
      mapDesignerSettings: mapApiToAppFormat(mapDesignerSettings)
    });
  } catch (error) {
    console.error("API error:", error);
    let fallbackPlans = [];
    let fallbackSubscription = null;
    let fallbackDomainInfo = { primaryDomain: null, primaryDomainUrl: null, myshopifyDomain: null };
    
    try {
      [fallbackPlans, fallbackSubscription, fallbackDomainInfo] = await Promise.all([
        makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription/Plans`, 'GET', null, headers),
        makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription`, 'GET', null, headers).catch(() => null),
        getPrimaryDomain()
      ]);
    } catch (criticalError) {
      console.error("Critical APIs also failed:", criticalError);
    }
    
    let currentPlan = "basic";
    if (fallbackSubscription && fallbackSubscription.plan) {
      currentPlan = fallbackSubscription.plan.planName.toLowerCase();
    }
    
    return Response.json({ 
      settings: {
        lang: "en",
        filters: [],
        plan: currentPlan,
      },
      plans: fallbackPlans || [],
      currentSubscription: fallbackSubscription || null,
      shop: {
        primaryDomain: fallbackDomainInfo.primaryDomain,
        primaryDomainUrl: fallbackDomainInfo.primaryDomainUrl,
        myshopifyDomain: fallbackDomainInfo.myshopifyDomain
      },
      mapDesignerSettings: {},
      errors: { api: error.message }
    });
  }
};

export default function Index() {

  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const errors = actionData ? actionData.errors : {};
  const settings = actionData ? actionData.settings : false;
  const newFilter = actionData ? actionData.filter : null;
  const deletedFilterId = actionData ? actionData.deletedFilterId : null;
  const confirmationUrl = actionData ? actionData.confirmationUrl : null;
  const submit = useSubmit();

  const [searchParams, setSearchParams] = useSearchParams();
  const [isLoaded, setIsLoaded] = useState(false);
  const [formState, setFormState] = useState(defaultSettings);
  const [cleanFormState, setCleanFormState] = useState(defaultSettings);
  const isDirty = JSON.stringify(formState) !== JSON.stringify(cleanFormState);

  const availableTabs = 'display,filters,plan,install'.split(',');
  const [selectedTab, setSelectedTab] = useState('display');
  useEffect(() => {
    if (availableTabs.includes(searchParams.get('tab')) && (searchParams.get('tab') != selectedTab)) {
      setSelectedTab(searchParams.get('tab'));
    }
  }, [selectedTab, searchParams.get('tab')]);

  useEffect(() => {
    if (loaderData.settings) {
      setFormState(loaderData.settings);
      setCleanFormState(loaderData.settings);
    }
    setTimeout(() => setIsLoaded(true), 1000);
  }, [loaderData]);

  useEffect(() => {
    if (newFilter) {
      const existingFilterIndex = formState.filters.findIndex(f => f.id === newFilter.id);
      
      if (existingFilterIndex >= 0) {
        const updatedFilters = [...formState.filters];
        updatedFilters[existingFilterIndex] = newFilter;
        setFormState(prevState => ({...prevState, filters: updatedFilters}));
      } else {
        setFormState(prevState => ({...prevState, filters: [...prevState.filters, newFilter]}));
      }
    }
  }, [newFilter]);

  useEffect(() => {
    if (deletedFilterId) {
      const updatedFilters = formState.filters.filter(filter => filter.id !== deletedFilterId);
      setFormState({...formState, filters: updatedFilters});
    }
  }, [deletedFilterId]);

  const shopify = useAppBridge();

  useEffect(() => {
    async function fetchDataClientSide() {
      try {
        const token = await getSessionToken(shopify);
        // First fetch plans
        const plansResponse = await fetch(`${process.env.API_DOMAIN}/api/Subscription/Plans`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const plansData = await plansResponse.json();

        let appData = null;
        let filtersData = null;
        let subscriptionData = null;

        // Only fetch other data if plans exist
        if (plansData && plansData.length > 0) {
          const [appSettingsResponse, filtersResponse, subscriptionResponse] = await Promise.all([
            fetch(`${process.env.API_DOMAIN}/api/AppSettings`, {
              headers: { 'Authorization': `Bearer ${token}` }
            }),
            fetch(`${process.env.API_DOMAIN}/api/AppSettings/SearchFilters`, {
              headers: { 'Authorization': `Bearer ${token}` }
            }),
            fetch(`${process.env.API_DOMAIN}/api/Subscription`, {
              headers: { 'Authorization': `Bearer ${token}` }
            }).catch(() => ({ json: () => null }))
          ]);
          
          [appData, filtersData, subscriptionData] = await Promise.all([
            appSettingsResponse.json(),
            filtersResponse.json(),
            subscriptionResponse.json()
          ]);
        }
        
        const filters = filtersData ? filtersData.map(filter => ({
          id: filter.id,
          label: filter.tag,
          tag: filter.tag
        })) : [];

        if (appData) {
          setFormState({ 
            ...formState, 
            lang: mapLanguageCodeFromName(appData.language),
            filters: filters
          });
          setCleanFormState({ 
            ...formState, 
            lang: mapLanguageCodeFromName(appData.language),
            filters: filters
          });
        }

        // Update the loaderData to include fetched plans and subscription
        if (plansData || subscriptionData) {
          // You might want to update a state that holds this data
          // since loaderData is read-only
        }
      } catch (error) {
        console.error("Client-side fetch failed:", error);
        
        // Try to get at least plans and subscription data even if other calls fail
        try {
          const token = await getSessionToken(shopify);
          const [plansResponse, subscriptionResponse] = await Promise.all([
            fetch(`${process.env.API_DOMAIN}/api/Subscription/Plans`, {
              headers: { 'Authorization': `Bearer ${token}` }
            }),
            fetch(`${process.env.API_DOMAIN}/api/Subscription`, {
              headers: { 'Authorization': `Bearer ${token}` }
            }).catch(() => ({ json: () => null }))
          ]);
          
          const [plansData, subscriptionData] = await Promise.all([
            plansResponse.json(),
            subscriptionResponse.json()
          ]);

          let currentPlan = "basic";
          if (subscriptionData && subscriptionData.plan) {
            currentPlan = subscriptionData.plan.planName.toLowerCase();
          }
          
          const newFormState = {
            ...formState,
            lang: "en",
            filters: []
          };
          
          setFormState(newFormState);
          setCleanFormState(newFormState);
        } catch (criticalError) {
          console.error("Even critical client-side fetch failed:", criticalError);
          // Keep existing form state as fallback
        }
      } finally {
        setIsLoaded(true);
      }
    }

    if (loaderData.needsClientFetch) {
      fetchDataClientSide();
    } else {
      setIsLoaded(true);
    }
  }, [shopify, loaderData]);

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
    
  function saveSettings() {
    const formData = new FormData();
    formData.append('settingsAction', 'update');
    formData.append('language', mapLanguageNameFromCode(formState.lang));
    formData.append('plan', formState.plan);
    formData.append('filters', JSON.stringify(formState.filters));
    
    submit(formData, { method: "post" });
  }

  const handleTabChange = useCallback(
    (selectedTabIndex: number) => {
      if (!loaderData || !isLoaded) return;
      
      const selectedTabName = availableTabs[selectedTabIndex];
      
      if (selectedTabName === 'plan') {
        const myshopifyDomain = loaderData.shop?.myshopifyDomain;
        if (myshopifyDomain) {
          const storeHandle = myshopifyDomain.replace('.myshopify.com', '');
          const pricingUrl = `https://admin.shopify.com/store/${storeHandle}/charges/dynamic-store-locator/pricing_plans`;
          
          if (window.top) {
            window.top.location.href = pricingUrl;
          } else {
            window.location.href = pricingUrl;
          }
          return;
        }
      }
      
      setSelectedTab(selectedTabName);

      searchParams.set('tab', selectedTabName);
      setSearchParams(searchParams, {
        preventScrollReset: true,
      });
    },
    [selectedTab, loaderData, isLoaded],
  );

  const updateLanguageAction = (lang: string) => {
    setFormState({...formState, lang});
    const formData = new FormData();
    formData.append('settingsAction', 'update');
    formData.append('language', mapLanguageNameFromCode(lang));
    formData.append('filters', JSON.stringify(formState.filters));
    
    submit(formData, { method: "post" });
  };

  const updateFilterAction = (filter: FilterType) => {
    const formData = new FormData();
    
    if (filter.id === "") {
      // Add Action
      formData.append('filterAction', 'create');
      formData.append('label', filter.label);
      formData.append('tag', filter.label);
    } else {
      // Update Action
      formData.append('filterAction', 'update');
      formData.append('id', filter.id.toString());
      formData.append('label', filter.label);
      formData.append('tag', filter.tag || filter.label);
    }
    
    submit(formData, { method: "post" });
  };

  const deleteFilterAction = (filter: FilterType) => {
    if (filter.id !== "") {
      const formData = new FormData();
      formData.append('filterAction', 'delete');
      formData.append('id', filter.id.toString());
      
      submit(formData, { method: "post" });
    }
  };

  const updatePlanAction = (planIdOrName: string | number, actionType?: string) => {
    if (actionType === 'subscription') {
      // Handle subscription creation
      const formData = new FormData();
      formData.append('subscriptionAction', 'create');
      formData.append('planId', planIdOrName.toString());
      
      submit(formData, { method: "post" });
    } else {
      // Handle plan update in settings
      const planName = typeof planIdOrName === 'string' ? planIdOrName : 
        loaderData.plans.find(p => p.id === planIdOrName)?.planName.toLowerCase() || 'basic';
      
      setFormState({...formState, plan: planName});
      
      const formData = new FormData();
      formData.append('settingsAction', 'update');
      formData.append('language', mapLanguageNameFromCode(formState.lang));
      formData.append('plan', planName);
      formData.append('filters', JSON.stringify(formState.filters));
      
      submit(formData, { method: "post" });
    }
  };

  return (
    <Page title="Settings">
      {isLoading && (<LoadingScreen />)}
      <Box paddingBlockEnd='400'>
        {(!loaderData || !isLoaded) ? (
          <Tabs tabs={tabs} selected={0}>
            <Skeleton />
          </Tabs>
        ) : (
          <Tabs tabs={tabs} selected={availableTabs.indexOf(selectedTab)} onSelect={handleTabChange}>
            {
              {
                'display': <LanguageForm options={languageList} value={formState.lang} updateAction={updateLanguageAction} />,
                'filters': <FiltersForm filters={formState.filters} updateAction={updateFilterAction} deleteAction={deleteFilterAction} />,
                'install': <Installation 
                  primaryDomain={loaderData?.shop?.primaryDomain} 
                  mapDesignerSettings={loaderData.mapDesignerSettings || {}} 
                />,
              }[selectedTab]
            }
          </Tabs>
        )}
      
      </Box>
    </Page>
  );
}
