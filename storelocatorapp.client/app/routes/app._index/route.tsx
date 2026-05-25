import {useState, useEffect, useCallback} from 'react';
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigation, useNavigate } from "@remix-run/react";

import {
  Page,
  Layout,
  BlockStack,
  Box,
  Card,
  Text,
  Button,
  Banner,
  Link
} from "@shopify/polaris";

import { useAppBridge } from "@shopify/app-bridge-react";
import { Redirect } from "@shopify/app-bridge/actions";
import { getRedirect } from 'app/components/Functions';

import { authenticate } from "../../shopify.server";

import { Skeleton } from './skeleton';
import { About } from './about';
import { Updater } from './updater';
import { Insights } from './insights';
import { Onboard } from './onboad';

import { LoadingScreen } from 'app/components/LoadingScreen';
import { sleep } from 'app/components/Functions';
import { getActiveThemeId } from 'app/models/App.server';
import { getSessionToken } from 'app/get-session-token';
import createApp from '@shopify/app-bridge';

const API_DOMAIN = "https://slapi.h1storelocator.com";

const taskStatusDefault = {
  google: 0,
  faire: 0,
  b2b: 0,
  retailers: 0,
  manual: 0,
  filters: 0,
  designs: 0,
  review: 0,
  locations: 0,
  install: 0,
  embed:0,
};

const defaultInsights = {
  newLocations: 0,
  updatedLocations: 0,
  clicks: 0,
  pageViews: 0
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const { admin, session } = await authenticate.admin(request);
    const { shop } = session;

    let authHeader = request.headers.get("authorization");

    if (!authHeader) {
      console.warn("Authorization header missing during server render");
      const theme = await getActiveThemeId(admin.graphql);

      return Response.json({
        status: taskStatusDefault,
        theme,
        insights: {
          day: defaultInsights,
          week: defaultInsights,
          month: defaultInsights,
          year: defaultInsights
        },
        currentPlan: 'basic',
        planLimits: { maxLocations: 10 },
        currentLocationsCount: 0,
        needsClientFetch: true
      });
    }

    const headers = {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };

    const theme = await getActiveThemeId(admin.graphql);

    const insightsPromises = [
      fetchInsights('d', headers),
      fetchInsights('w', headers),
      fetchInsights('m', headers),
      fetchInsights('y', headers)
    ];

    // Fetch subscription and locations data
    const [subscriptionData, locationsData] = await Promise.all([
      fetch(`${API_DOMAIN}/api/Subscription`, {
        headers
      }).then(res => res.json()).catch(() => null),
      fetch(`${API_DOMAIN}/api/Locations`, {
        headers
      }).then(res => res.json()).catch(() => [])
    ]);

    const [dayInsights, weekInsights, monthInsights, yearInsights] = await Promise.all(
      insightsPromises.map(promise => 
        promise.catch(error => {
          console.error('Error fetching insights:', error);
          return defaultInsights;
        })
      )
    );

    // Determine current plan and limits
    let currentPlan = 'basic';
    let planLimits = { maxLocations: 10 };
    if (subscriptionData && subscriptionData.plan) {
      currentPlan = subscriptionData.plan.planName.toLowerCase();
      planLimits = { maxLocations: subscriptionData.plan.maxLocations };
    }

    const currentLocationsCount = Array.isArray(locationsData) ? locationsData.length : 0;

    const insights = {
      day: dayInsights,
      week: weekInsights,
      month: monthInsights,
      year: yearInsights
    };

    return Response.json({
      status: taskStatusDefault,
      theme,
      insights,
      currentPlan,
      planLimits,
      currentLocationsCount
    });
  } catch (error) {
    console.error('Error in loader function:', error);

    const { admin } = await authenticate.admin(request);
    const theme = await getActiveThemeId(admin.graphql);
    const insights = {
      day: defaultInsights,
      week: defaultInsights,
      month: defaultInsights,
      year: defaultInsights
    };

    return Response.json({
      status: taskStatusDefault,
      theme,
      insights,
      currentPlan: 'basic',
      planLimits: { maxLocations: 10 },
      currentLocationsCount: 0,
      needsClientFetch: true
    });
  }
};

async function fetchInsights(range: string, headers: Record<string, string>) {
  try {
    const response = await fetch(`${API_DOMAIN}/api/Locations/GetInsights?range=${range}`, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      throw new Error(`Insights API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (typeof data === 'object' && data !== null) {
      return {
        newLocations: data.newLocations || 0,
        updatedLocations: data.updatedLocations || 0,
        clicks: data.clicks || 0,
        pageViews: data.pageViews || 0
      };
    }

    return defaultInsights;
  } catch (error) {
    console.error(`Error fetching insights for range ${range}:`, error);
    return defaultInsights;
  }
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  // TODO - install new version

  return {
    version: 2.1
  };
};

export default function Index() {

  const loaderData = useLoaderData<typeof loader>();
  const updater = useFetcher<typeof action>();
  const shopify = useAppBridge();

  // useEffect(() => {
  //   console.log(shopify, shopify.config, shopify.environment);
  // }, [shopify]);
  
  const currentVersion = 2.0;
  const newVersion = 2.1;

  const [isLoaded, setIsLoaded] = useState(false);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState(currentVersion < newVersion ? 1 : 0);
  const installedVersion = updater.data?.version;

  const [taskStatus, setTaskStatus] = useState(taskStatusDefault);
  const [onboadingStep, setOnboadingStep] = useState(0);
  const [insights, setInsights] = useState(loaderData?.insights || {
    day: defaultInsights,
    week: defaultInsights,
    month: defaultInsights,
    year: defaultInsights
  });

  const navigate = useNavigate();

  const nav = useNavigation();
  const isSaving =
    nav.state === "submitting" && nav.formData?.get("action") !== "save";
  const isDeleting =
    nav.state === "submitting" && nav.formData?.get("action") === "delete";
  const isLoading = nav.state === "loading";

  useEffect(() => {
    async function fetchInsightsClientSide() {
      try {
        const token = await getSessionToken(createApp({ 
          apiKey: shopify.config.apiKey, 
          host: shopify.config?.host, 
          forceRedirect: true 
        }));

        const insightsPromises = [
          fetchInsightsWithToken('d', token),
          fetchInsightsWithToken('w', token),
          fetchInsightsWithToken('m', token),
          fetchInsightsWithToken('y', token)
        ];

        const [dayInsights, weekInsights, monthInsights, yearInsights] = await Promise.all(
          insightsPromises.map(promise => 
            promise.catch(error => {
              console.error('Error fetching insights client-side:', error);
              return defaultInsights;
            })
          )
        );

        const fetchedInsights = {
          day: dayInsights,
          week: weekInsights,
          month: monthInsights,
          year: yearInsights
        };

        setInsights(fetchedInsights);
      } catch (error) {
        console.error("Client-side insights fetch failed:", error);
      } finally {
        setIsLoaded(true);
      }
    }

    if (loaderData?.needsClientFetch) {
      fetchInsightsClientSide();
    } else {
      setIsLoaded(true);
    }
  }, [shopify, loaderData]);

  async function fetchInsightsWithToken(range: string, token: string) {
    try {
      const response = await fetch(`${API_DOMAIN}/api/Locations/GetInsights?range=${range}`, {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Insights API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (typeof data === 'object' && data !== null) {
        return {
          newLocations: data.newLocations || 0,
          updatedLocations: data.updatedLocations || 0,
          clicks: data.clicks || 0,
          pageViews: data.pageViews || 0
        };
      }

      return defaultInsights;
    } catch (error) {
      console.error(`Error fetching insights for range ${range}:`, error);
      return defaultInsights;
    }
  }

  useEffect(() => {
    if (loaderData?.status) {
      setTaskStatus(loaderData.status);
    }
    if (loaderData?.insights && !loaderData.needsClientFetch) {
      setInsights(loaderData.insights);
    }
    setTimeout(() => setIsLoaded(true), 1000);
  }, [loaderData]);

  useEffect(() => {
    if (installedVersion) {
      shopify.toast.show("New version of H1 Store Locator app has been installed successfully.");
      setIsUpdateAvailable(installedVersion < newVersion ? 1 : 0);
    }
  }, [installedVersion, shopify]);

  const installUpdates = () => {
    setIsUpdateAvailable(2);
    updater.submit({}, { method: "POST" })
  };
  
  const updateStep = (step:number) => {
    setOnboadingStep(step);
  }

  const updateTaskStatus = async (key:string, status:number) => {
     // TODO
    setTaskStatus({...taskStatus, [key]: 2});
    await sleep(500);
    setTaskStatus({...taskStatus, [key]: status});
  }

  const goToThemeEditor = useCallback(() => {
    const redirect = getRedirect(shopify);
    redirect.dispatch(
      Redirect.Action.ADMIN_PATH,
      `/themes/${loaderData.theme ? loaderData.theme : '-'}/editor`
    );
    // window.location.href = `https://${shopify.config.shop}/admin/themes/${loaderData.theme ? loaderData.theme : '-'}/editor`;
  },[loaderData, shopify])

  const goToEmbedCode = useCallback(() => {
    navigate('/app/settings?tab=install');
  }, [navigate])

  const isPlanLimitExceeded = () => {
    if (!loaderData?.currentPlan || !loaderData?.planLimits || !loaderData?.currentLocationsCount) {
      return false;
    }
    
    const { currentPlan, planLimits, currentLocationsCount } = loaderData;
    
    if (currentPlan === 'business plus' || planLimits.maxLocations === 0) {
      return false;
    }
    
    return currentLocationsCount >= planLimits.maxLocations;
  };

  return !loaderData || !isLoaded ? (
      <Skeleton />
    ) : (
      <Page title="Welcome to H1: Dynamic Store Locator">
        {isLoading && (<LoadingScreen />)}
        <Box paddingBlockEnd='400'>
          <Layout>
            <Layout.Section variant="oneThird">
              <BlockStack gap="400">
                <About />
                <Updater />
                <Insights insights={insights} />
              </BlockStack>
            </Layout.Section>

            <Layout.Section>
              <Box paddingBlockEnd="400">
                <Banner
                  title="Need Help With Installation?"
                  tone="info"
                >
                  <Text as='p'>
                    We offer FREE theme installation and data migration assistance.{" "}
                    <Link url="https://calendly.com/erin-h1webdev/30min?month=2025-09" target='_blank'>
                      Click here
                    </Link>{" "}
                    to schedule an install call with our team!
                  </Text>
                </Banner>
              </Box>
              <BlockStack gap="400">
                {isPlanLimitExceeded() && (
                  <Card>
                    <BlockStack gap="200">
                      <Text as="h4" variant="headingMd" tone="critical">Plan Limit Notice</Text>
                      <Text as="p">
                        You've reached the locations limit on your current plan. You must upgrade in order to show all locations.
                      </Text>
                      <Text as="p" variant="bodyMd" tone="subdued">
                        Current locations: {loaderData.currentLocationsCount || 0} / {loaderData.planLimits?.maxLocations === 0 ? 'Unlimited' : loaderData.planLimits?.maxLocations}
                      </Text>
                      <Box>
                        <Button 
                          onClick={() => {
                            const shopDomain = shopify.config?.shop;
                            if (shopDomain) {
                              const storeHandle = shopDomain.replace('.myshopify.com', '');
                              const pricingUrl = `https://admin.shopify.com/store/${storeHandle}/charges/dynamic-store-locator/pricing_plans`;
                              
                              if (window.top) {
                                window.top.location.href = pricingUrl;
                              } else {
                                window.location.href = pricingUrl;
                              }
                            }
                          }}
                        >
                          Upgrade My Plan
                        </Button>
                      </Box>
                    </BlockStack>
                  </Card>
                )}
                
                <Onboard
                  status={taskStatus}
                  step={onboadingStep}
                  updateStep={updateStep}
                  updateState={updateTaskStatus}
                  goToThemeEditor={goToThemeEditor}
                  goToEmbedCode={goToEmbedCode}
                  currentPlan={loaderData?.currentPlan}
                  planLimits={loaderData?.planLimits}
                  currentLocationsCount={loaderData?.currentLocationsCount}
                  key={JSON.stringify([taskStatus])}
                />
              </BlockStack>
            </Layout.Section>
          </Layout>
        </Box>
      </Page>
    );
}
