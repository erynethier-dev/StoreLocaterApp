import {useCallback, useState} from 'react';

import {
  Text,
  Card,
  Button,
  ButtonGroup,
  BlockStack,
  Box,
  InlineStack,
  Icon,
  RadioButton,
  Collapsible,
} from "@shopify/polaris";

import {
  IncentiveIcon,
  CaretUpIcon,
  CaretDownIcon,
} from '@shopify/polaris-icons';

import { TodoChecker } from 'app/components/TodoChecker';

interface OnboardProps {
  step: number,
  status: {},
  updateState: Function,
  updateStep: Function,
  goToThemeEditor: Function,
  goToEmbedCode: Function,
  currentPlan?: string,
  planLimits?: {
    maxLocations: number,
  },
  currentLocationsCount?: number,
}

function generateCsvTemplate() {
  const headers = [
    'LocationName', 'Address1', 'Address2', 'City', 'State', 'Zipcode',
    'PhoneNumber', 'Website', 'Sunday_Hours', 'Monday_Hours', 'Tuesday_Hours',
    'Wednesday_Hours', 'Thursday_Hours', 'Friday_Hours', 'Saturday_Hours'
  ];

  const csvContent = headers.join(',') + '\n' +
    'Example Store,123 Main St,Suite 100,Denver,CO,80202,(303) 123-4567,www.example.com,Closed,9:00-17:00,9:00-17:00,9:00-17:00,9:00-17:00,9:00-17:00,Closed';

  return csvContent;
}

function downloadCsvTemplate() {
  const csvContent = generateCsvTemplate();
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'store-locations-template.csv';
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

export function Onboard({step, status, updateState, updateStep, goToThemeEditor, goToEmbedCode, currentPlan, planLimits, currentLocationsCount}:OnboardProps) {

  const [activeStep, setActiveStep] = useState(step);
  const [taskStatus, setTaskStatus] = useState(status);

  const updateTaskStatus = async (key:string, status:number) => {
    updateState(key, status);
  }

  const handleStepToggleClick = useCallback(
    (index: number) => {
      const step = (activeStep === index) ? -1 : index;
      setActiveStep(step);
      updateStep(step);
      // if (activeStep === index) return;
      // setActiveStep(index);
    },
    [activeStep],
  );

  const collapsibleTogglerClassName = (index: number) => {
    return activeStep === index ? 'open' : '';
  };
  const collapsibleToggler = (index: number, title: string, buttonClass: string = '') => {
    return (
      <button onClick={() => handleStepToggleClick(index)} className={buttonClass + " toggler " + collapsibleTogglerClassName(index)}>
        <InlineStack as="span" wrap={false} align="space-between">
          <Text as="h4" variant="bodyMd">{title}</Text>
          <Box width='20px'>
            <Icon source={activeStep === index ? CaretUpIcon : CaretDownIcon}></Icon>
          </Box>
        </InlineStack>
      </button>
    )
  };

  const collapsibleContentRendererWithChild = (index: number, child) => {
    return (
      <Collapsible
        open={activeStep == index}
        id={`step${index}-collapsible`}
        transition={{duration: '500ms', timingFunction: 'ease-in-out'}}
        expandOnPrint
      >
        <Box padding="200">
          {child}
        </Box>
      </Collapsible>
    )
  };

  const renderTaskListBlock = (tasks : []) => {
    return tasks.map((x, i) => (
      <Box borderRadius="300" padding="200" key={'task-' + x.key}>
        <BlockStack gap="100">
          <InlineStack gap="100" wrap={false}>
            <Box minWidth='20px' paddingBlockStart="025">
              <TodoChecker 
                state={taskStatus[x.key]} 
                key={'task-status-' + x.key + '-' + taskStatus[x.key]} 
                onComplete={() => {updateTaskStatus(x.key, 1);}} 
                onIncomplete={() => {updateTaskStatus(x.key, 0);}} 
              />
            </Box>
            <BlockStack gap="200">
              <Text as='h6' variant='bodyMd' fontWeight='medium'>{x.title}</Text>
              <Text as='p' variant='bodyMd'>{x.description}</Text>
              {x.buttons}
            </BlockStack>
          </InlineStack>
        </BlockStack>
      </Box>
    ));
  }


  const stepTasks = [
    {
      label: 'Configure Integrations & Import Locations',
      tasks: [
        {
          key: 'google',
          title: 'Google Maps',
          description: 'This app requires a Google Maps API Key in order to work correctly. Once you have your API Key, paste it in the Google Maps section on the Integrations Tab. If you need assistance setting up an API click, click the help article below.',
          buttons: (
            <ButtonGroup>
              <Button  url='integrations?tab=gmap'>Input API Key</Button>
              <Button url='https://www.h1-apps.com/articles/google-maps-api-key-setup-guide' target='_blank' variant="secondary" onClick={() => {}}>API Key Setup Guide</Button>
            </ButtonGroup>
          ),
        },
        {
          key: 'faire',
          title: 'Faire (Advanced & Business Plus Plans Only)',
          description: 'If you have a Faire account you want to connect, click below to navigate to the Faire Integration portion of the app. Only Faire retailers that have a publicly available brick-and-mortar address on Google will be pulled into your Dynamic Store Locator account. If our software is not able to identify a brick-and-mortar address on Google for the retailer in question, they will not be added to your locations list.',
          buttons: (
            <ButtonGroup>
              <Button url='integrations?tab=faire'>Connect Faire Account</Button>
              {/* <Button variant="secondary" onClick={() => {}}>Find Faire API Key</Button> */}
            </ButtonGroup>
          ),
        },
        {
          key: 'b2b',
          title: 'Shopify B2B (Business Plus Plans Only)',
          description: 'If you have Shopify B2B activated on this store, or are using it on an expansion store, the app can be configured to automatically pull Company locations to display on your map. Navigate to the Integrations tab to sync your Shopify B2B customers to your map. If you are using B2B in an expansion store, you must generate an API key within that store first.',
          buttons: (
            <ButtonGroup>
              <Button url='integrations?tab=b2b'>Go to Integrations</Button>
              {/* <Button variant="secondary" onClick={() => {}}>Generate Shopify API Key</Button> */}
            </ButtonGroup>
          ),
        },
        {
          key: 'retailers',
          title: 'National Retailers (Business Plus Plans Only)',
          description: 'If you sell your products in any national retailers, you can activate those locations to also display on your map. Those locations will be automatically updated for you if the integration is toggled on. We are actively adding new retailers upon request. If you do not see a national retailer that you’d like added, please request it below.',
          buttons: (
            <ButtonGroup>
              <Button url='integrations?tab=retailers'>Go to Integrations</Button>
              <Button url='https://www.h1-apps.com/request-a-retailer' target='_blank' variant="secondary" onClick={() => {}}>Request a Retailer</Button>
            </ButtonGroup>
          ),
        },
        {
          key: 'manual',
          title: 'Manual Upload',
          description: 'If you have a list of retailers you’d prefer to manually upload, download our CSV file template by clicking the button below. After you input your data into the required template, navigate to the ‘All Locations’ tab and click ‘Bulk Upload’ and upload your file from there.',
          buttons: (
            <ButtonGroup>
              <Button onClick={() => downloadCsvTemplate()} >Bulk Upload Template</Button>
              <Button variant="secondary" url='locations'>All Locations</Button>
            </ButtonGroup>
          ),
        }
      ],
    },
    {
      label: 'Design Your Map',
      tasks: [
        {
          key: 'filters',
          title: 'Setup Search Filters',
          description: 'After you have all your location data imported into the app, next setup your search filters. Go to settings > search filters and add in helpful filters that will allow your customers to easily find the locations they are looking for.',
          buttons: (
            <ButtonGroup>
              <Button url='settings?tab=filters'>Set up Search Filters</Button>
            </ButtonGroup>
          ),
        },
        {
          key: 'designs',
          title: 'Select Map Design Options',
          description: 'In the Map Designer tab, you can select your primary map colors and fonts and determine your map size and load location. You can also set a universal map marker and style your popup to make it easier to create a cohesive looking map for all locations.',
          buttons: (
            <ButtonGroup>
              <Button url='design'>Go to Map Designer</Button>
            </ButtonGroup>
          ),
        },
      ],
    },
    {
      label: 'Manage Your Locations',
      tasks: [
        {
          key: 'review',
          title: 'Review Synced Locations',
          description: 'In the All Locations table, review the data that has been synced through 3rd party integrations and hide certain locations or bulk update the tags for better search and filtering on your map. ',
          buttons: (
            <ButtonGroup>
              <Button url='locations'>View All Locations</Button>
            </ButtonGroup>
          ),
        },
        {
          key: 'locations',
          title: 'Update Individual Locations',
          description: 'Click into individual locations to add to or update any imported or synced data to ensure your store locator is as accurate as possible, or review how a location will look on your live site.',
          buttons: (
            <ButtonGroup>
              <Button url='locations'>View All Locations</Button>
            </ButtonGroup>
          ),
        },
      ],
    },
    {
      label: 'Add Your Map To Your Store',
      tasks: [
        {
          key: 'install',
          title: 'Install the Map Using App Blocks',
          description: 'You can place your map through the Shopify CMS by going to ‘Online Store’ and then click ‘Customize’ next to the theme where you want to install the map. Click ‘Add Section’ and select the H1 Dynamic Store Locator app from the app options.',
          buttons: (
            <ButtonGroup>
              <Button onClick={() => goToThemeEditor()} >Open Shopify CMS</Button>
            </ButtonGroup>
          ),
        },
        {
          key: 'embed',
          title: 'Install your Map Using an Embed Code',
          description: 'Copy an embed code and paste it in an HTML block on any page where you want your map to display.',
          buttons: (
            <ButtonGroup>
              <Button onClick={() => goToEmbedCode()} >Get Embed Code</Button>
            </ButtonGroup>
          ),
        },
      ],
    }
  ];

  return (
    <Card>
      <BlockStack gap="400">
        
        <InlineStack wrap={false} align="start" gap="200">
          <Box width="20px">
            <Icon source={IncentiveIcon}/>
          </Box>
          <BlockStack gap="100">
            <Text as="h2" variant="headingLg">Getting Started with H1: Dynamic Store Locator</Text>
            <Text as="p">A step-by-step guide to configuring the app to suit your business needs.</Text>
          </BlockStack>
        </InlineStack>

        <BlockStack>
          {[...Array(4)].map((x, i) => (
            <BlockStack key={'block-' + i}>
              {collapsibleToggler(i, stepTasks[i].label)}
              {collapsibleContentRendererWithChild(i, (
                <BlockStack gap="200">
                  {renderTaskListBlock(stepTasks[i].tasks)}
                </BlockStack>
              ))}
            </BlockStack>
          ))}
          
        </BlockStack>

      </BlockStack>
    </Card>
  );
}
