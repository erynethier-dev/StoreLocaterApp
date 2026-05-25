import {useState, useEffect} from 'react';
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData, useActionData, useNavigation,useSubmit } from "@remix-run/react";
import {
  Page,
  Layout,
  BlockStack,
  Box,
} from "@shopify/polaris";

import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../../shopify.server";

import { validateTicket } from "../../models/Ticket.server";
import { Skeleton } from './skeleton';
import { Faq } from './faq';
import { EmailUS } from './form';
import { Chat } from './chat';
import { OtherApps } from './other_apps';

import { LoadingScreen } from 'app/components/LoadingScreen';

interface ActionDataType {
  errors: Object,
  ticket: Object,
}

export async function action({ request, params }) {
  const { session } = await authenticate.admin(request);
  const { shop } = session;

  /** @type {any} */
  const data = {
    ...Object.fromEntries(await request.formData()),
    shop,
  };
  
  const defaultResponse:ActionDataType = {
    errors: {},
    ticket: false,
  };
  const errors = validateTicket(data);

  if (errors) {
    return Response.json({...defaultResponse, errors}, { status: 422 });
  }

  // TODO Ticket creation
  // const ticket = await db.tickets.create({ data });
  const ticket = {
    id: 1,
  };

  return Response.json({ ...defaultResponse, ticket });
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  return true;
};

export default function Index() {

  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const errors = actionData ? actionData.errors : {};
  const ticket = actionData ? actionData.ticket : false;

  const options = [
    {label: 'Billing Question', value: 'billing'},
    {label: 'Technical Question', value: 'technical'},
    {label: 'General Question', value: 'general'},
  ];
  
  const [isLoaded, setIsLoaded] = useState(false);
  const [formState, setFormState] = useState({});
  const [cleanFormState, setCleanFormState] = useState({});
  const isDirty = JSON.stringify(formState) !== JSON.stringify(cleanFormState);

  const shopify = useAppBridge();
  
  useEffect(() => {
    setTimeout(() => setIsLoaded(true), 1000);
  }, [loaderData]);

  useEffect(() => {
    if (ticket) {
      shopify.toast.show("The ticket has been submitted. Ticket Number is " + ticket.id + " for future reference.");
      setFormState({});
    }
  }, [ticket, shopify]);

  const nav = useNavigation();
  const isSaving =
    nav.state === "submitting" && nav.formData?.get("action") !== "delete";
  const isDeleting =
    nav.state === "submitting" && nav.formData?.get("action") === "delete";
  const isLoading = nav.state === "loading";  

  const submit = useSubmit();
  function handleSave() {
    const data = {
      type: formState.type,
      issue: formState.issue || "",
      file: formState.file,
    };
  
    setCleanFormState({ ...formState });
    submit(data, { method: "post" });
  }

  const faqs = [
    {
      q: `How do I get a Google Maps API Key?`,
      a: `You’ll need to set up a Google Cloud Console account in order to set up an API key. Please follow our step-by-step instruction guide <a target='_blank' href="http://www.h1-apps.com/articles/how-to-setup-a-google-maps-api-key">HERE.</a>`,
    },
    {
      q: `My Google Maps API Key isn’t working - how do I fix it?`,
      a: `The most common reason your API key isn’t working is due to billing not being enabled. To enable billing on your project, log into your Google Cloud Console account and go to ‘Billing Account Management’. Follow the prompts from there to activate billing or add a card on file. For more detailed steps or other troubleshooting methods, please refer to our article <a href="https://www.h1-apps.com/articles/troubleshoot-common-problems-with-google-maps-api-keys" target='_blank'>HERE</a> Additionally, please feel free to reach out to our support team by chatting or emailing us using the prompts to the right on this screen.`,
    },
    {
      q: `How does the Faire Integration work?`,
      a: `You can only integrate Faire if you have a <b>brand</b> account. Regular retailer purchasing accounts will not integrate with the app correctly. Once you connect your account in the Integrations section of the app, the sync will automatically start. Depending on how many retailers you have in Faire, it can take some time to fully sync. During the initial sync, the last 6 months worth of customers/orders will be automatically synced. You can update this date range and re-sync if you’d like a different date range. Only Faire retailers that have a publicly available brick-and-mortar address on Google will be pulled into your Dynamic Store Locator account. If our software is not able to identify a brick-and-mortar address on Google for the retailer in question, they will not be added to your locations list. The reason for this is that we pull over the shipping address from Faire and we want to ensure we are not pulling retailer home addresses, fulfillment centers, etc. You can also set the app to automatically sync your Faire locations every 24 hours. Only new retailers will be added during automatic syncs.`,
    },
    {
      q: `How does the Shopify B2B integration work?`,
      a: `We offer two options when it comes to integrating with Shopify B2B. We understand that some companies operate B2B sales on the same store as their B2C sales, and others operate from two separate stores, or an expansion account within their Shopify Plus account. If your B2B customers are in the same store where you want your store locator map to show, select that option on the Shopify B2B section in the integrations tab. 

          If your B2B customers are in another store, you will need to go into that Shopify account and load the Dynamic Store Locator app there. You can keep the app on the FREE plan on that store. Then, navigate to the Shopify B2B section in the integrations tab and underneath the blue header, you’ll need to click to display your unique API key, then copy it. Navigate back to the original store where you want your store locator to display and in the Shopify B2B section in the integrations tab, select the second checkbox that says “My B2B customers are in another Shopify account” and input your ‘myshopify.com’ URL and API key there. That will pull over your customers from the other Shopify account.
          During the initial sync, the last 30 days worth of customers/orders will be automatically synced. You can update this date range and re-sync if you’d like a different date range. Shopify only allows up to 90 days of orders to be accessed through their API so that will be the max amount of time you can sync. 

          Only Shopify B2B retailers that have a publicly available brick-and-mortar address on Google will be pulled into your Dynamic Store Locator account. If our software is not able to identify a brick-and-mortar address on Google for the retailer in question, they will not be added to your locations list. The reason for this is that we pull over the shipping address from Shopify B2B and we want to ensure we are not pulling retailer home addresses, fulfillment centers, etc. `,
    },
    {
      q: `Can I edit the major retailer locations?`,
      a: `Yes, you can control the major retailer locations that show at the state level. Once a  major retailer is toggled "on", you can edit the locations to show only in specific states. You can also tag locations and add a custom message, but that will apply to all locations that display on your map for that retailer. Major retailer location information such as address, phone number or URL cannot be edited.`,
    },
    {
      q: `How can I get an export of all my locations?`,
      a: `If you go to the 'All Locations' tab, you can click the Export button to export all Faire, Shopify B2B and manual locations from your map. Major retailer locations cannot be exported.`,
    },
    {
      q: `When I sync or upload locations, does it overwrite existing information?`,
      a: `No. When you resync your location database with Faire or Shopify B2B, only new retailer listings will be added to your database. Any updates you made to existing listings including updating information, hiding retailers, etc. will remain intact. Again, keep in mind that only retailers that have a publicly available brick-and-mortar address on Google will be pulled into your Dynamic Store Locator account. If our software is not able to identify a brick-and-mortar address on Google for the retailer in question, they will not be added to your locations list.`,
    },
    {
      q: `What if I don’t want to sync all my customers and only want specific locations?`,
      a: `<i>Only Faire and Shopify B2B retailers that have a publicly available brick-and-mortar address on Google will be pulled into your Dynamic Store Locator account.</i>  If our software is not able to identify a brick-and-mortar address on Google for the retailer in question, they will not be added to your locations list. 

          You can also choose to only sync Faire or Shopify B2B customers who have ordered within a specific time range. Additionally, you can manually hide locations from your map in the ‘All Locations’ list. However, if you initiate a re-sync, those settings will be lost. 

          You cannot select specific national retailer locations at this time. If a retailer is toggled on, all locations for that retailer will be synced.`,
    },
    {
      q: `How do I add tags to a location?`,
      a: `You can add tags in one of two ways. You can bulk tag locations on the ‘All Locations’ page by checking off the locations you wish to tag and then checking off the tags you wish to apply after clicking the ‘Add Tags’ button. Or, you can go into individual locations and add tags at the bottom of the location’s listing. You must first add new tags in the settings before they are accessible to tag locations. `,
    },
    {
      q: `How do I hide or display specific locations?`,
      a: `You can control a location’s visibility in one of two ways. You can bulk edit locations on the ‘All Locations’ page by checking off the locations you wish to edit and then clicking ‘Set as Visible’ or ‘Set as Hidden’. Or, you can go into individual locations and click the ‘Visible’ icon next to the Location Editor header to change it to hidden, and vice versa.`,
    },
    {
      q: `How does the initial sync work?`,
      a: `The initial sync for Faire and Shopify B2B occur once the integration is enabled. For Shopify B2B, it will automatically sync customers who have ordered in the last 30-days. For Faire, it will automatically sync customers who have ordered in the last 6 months. You can update that time window in the integration settings and re-sync if you wish. Again, keep in mind that only retailers that have a publicly available brick-and-mortar address on Google will be pulled into your Dynamic Store Locator account. If our software is not able to identify a brick-and-mortar address on Google for the retailer in question, they will not be added to your locations list.`,
    },
    {
      q: `How often does the Auto-Sync run?`,
      a: `If you set the app to 'Sync Automatically' for Faire or Shopify B2B in the sync settings, the app will sync new retailers automatically every 24 hours. Existing listings will not be updated so any data you have updated in the app will stay intact. Listings are not deleted through the sync. Any old or archived listings will need to be manually deleted or hidden from the map.`,
    },
    {
      q: `I don’t see a national retailer I want to show on my map - will there be more?`,
      a: `Yes! We are actively adding new retailers. Please <a href="https://h1-apps.com/request-a-retailer" target="_blank">CLICK HERE</a> to submit a retailer that you’d like to see included and we’ll add it to our list.`,
    },
    {
      q: `Do you show international locations?`,
      a: `Any international locations manually added or added through the Shopify B2B or Faire sync will show on the map. At this time national retailer locations outside the United States will not show on the map.`,
    }
  ];
  
  return !loaderData || !isLoaded ? (
      <Skeleton />
    ) : (
      <Page title="Help Center">
        {isLoading && (<LoadingScreen />)}
        <Box paddingBlockEnd='400'>
          <Layout>
            <Layout.Section>
              <BlockStack gap="400">
                <Faq items={faqs} />
              </BlockStack>
            </Layout.Section>

            <Layout.Section variant="oneThird">
              <BlockStack gap="400">
                <Chat />
                <EmailUS />
              </BlockStack>
            </Layout.Section>
          </Layout>
        </Box>
        {/* <Box paddingBlockEnd='400'>
          <OtherApps />
        </Box> */}
        <script dangerouslySetInnerHTML={{ __html: `<script type="text/javascript">!function(e,t,n){function a(){var e=t.getElementsByTagName("script")[0],n=t.createElement("script");n.type="text/javascript",n.async=!0,n.src="https://beacon-v2.helpscout.net",e.parentNode.insertBefore(n,e)}if(e.Beacon=n=function(t,n,a){e.Beacon.readyQueue.push({method:t,options:n,data:a})},n.readyQueue=[],"complete"===t.readyState)return a();e.attachEvent?e.attachEvent("onload",a):e.addEventListener("load",a,!1)}(window,document,window.Beacon||function(){});</script> <script type="text/javascript">window.Beacon('init', 'c83a7528-fb5b-4e8a-a7b7-db3ee3449c94')</script>`}} />
      </Page>
    );
}
