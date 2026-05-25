import {useState, useCallback, useEffect} from 'react';
import {
  Layout,
  Card,
  FormLayout,
  Text,
  Select,
  Box,
  Button,
  Tabs,
  TextField,
  Icon,
  BlockStack,
  Tooltip,
  Link,
  InlineStack,
  Grid,
  Checkbox,
  Thumbnail,
  ChoiceList,
  InlineGrid,
  Banner,
  Spinner,
} from "@shopify/polaris";

import {
  QuestionCircleIcon,
  StoreManagedIcon,
} from "@shopify/polaris-icons"

import { retailers as defaultRetailers, RetailerType } from './defines';

interface RetailersFormProps {
  selected: Array<string>,
  updateAction: Function,
  apiRetailers?: Array<any>,
  currentPlan?: string,
  onUpgradePlan?: Function,
}

export function RetailersForm(props: RetailersFormProps) {
  const {selected, updateAction, apiRetailers, currentPlan, onUpgradePlan} = props;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [retailers, setRetailers] = useState<Array<RetailerType>>(defaultRetailers);
  
  useEffect(() => {
    if (apiRetailers && apiRetailers.length > 0) {
      const mappedRetailers = apiRetailers.map(retailer => ({
        id: retailer.id.toString(),
        label: retailer.name,
        icon: retailer.logo || `/images/retailers/logo-${retailer.name.toLowerCase().replace(/\s+/g, '')}.svg`,
      }));
      
      setRetailers(mappedRetailers);
    }
  }, [apiRetailers]);

  const handleChange = (newChecked: boolean, id: string) => {
    // Prevent changes on basic plan
    if (currentPlan === 'basic' || currentPlan === 'advanced') {
      return;
    }
    
    try {
      setIsLoading(true);
      
      updateAction(id, newChecked);
      
      setTimeout(() => {
        setIsLoading(false);
      }, 500);
    } catch (err) {
      setError(err.message || "Failed to update retailers");
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <BlockStack gap="400">
        {isLoading && (
          <Box paddingBlockStart="200" paddingBlockEnd="200">
            <InlineStack gap="200" align="center">
              <Spinner size="small" />
              <Text as="p">Updating retailers...</Text>
            </InlineStack>
          </Box>
        )}

        {error && (
          <Banner
            title="There was an issue updating retailers"
            status="critical"
            onDismiss={() => setError("")}
          >
            <p>{error}</p>
          </Banner>
        )}

        <BlockStack gap="200">
          <InlineStack gap="200" blockAlign="center">
            <Text as="h4" variant="headingLg">National Retailers</Text>
            <Tooltip content="If an integration is toggled on, all locations nationwide for that retailer will display on your map. If there are new or closed locations for a retailer, they will be updated automatically on your map."><Icon source={QuestionCircleIcon} /></Tooltip>
          </InlineStack>
          <Text as="p">Select which popular retail stores to show on your map</Text>
        </BlockStack>

        {(currentPlan === 'basic' || currentPlan === 'advanced') ? (
          <Box paddingBlockStart="400">
            <Banner
              title="Upgrade Required"
              status="warning"
              action={{
                content: 'Upgrade My Plan',
                onAction: () => onUpgradePlan && onUpgradePlan()
              }}
            >
              <p>National Retailers feature is only available on the Business Plus plan. Upgrade your plan to access this feature.</p>
            </Banner>
          </Box>) : <></>
        }

        <Box paddingBlockStart="400" paddingInline="400">
          <Grid columns={{xs: 2, sm: 3, md: 3, lg: 3, xl: 3}}>
            {retailers.map((retailer) => (
              <Grid.Cell key={'retailer-' + retailer.id}>
                <div style={{
                  display: 'flex',
                  height: '100%',
                  justifyContent: 'center',
                  flexDirection: 'column',
                  cursor: (currentPlan === 'basic' || currentPlan === 'advanced') ? 'not-allowed' : 'pointer',
                  backgroundColor: (currentPlan === 'basic' || currentPlan === 'advanced') ? 'var(--p-color-bg-surface-disabled)' : 'transparent',
                  borderRadius: '4px',
                  padding: '8px'
                }}>
                  <Checkbox
                    id={retailer.id}
                    label={
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        marginLeft: '10px',
                        opacity: (currentPlan === 'basic' || currentPlan === 'advanced') ? 0.5 : 1
                      }}>
                        {retailer.icon ? (
                          <img 
                            src={retailer.icon} 
                            alt={retailer.label} 
                            style={{
                              objectPosition: 'center', 
                              maxWidth: '100%', 
                              width:'120px', 
                              maxHeight: '42px', 
                              objectFit:'contain',
                              filter: (currentPlan === 'basic' || currentPlan === 'advanced') ? 'grayscale(100%)' : 'none'
                            }} 
                          />
                        ) : (
                          <Text variant="bodyMd" tone={(currentPlan === 'basic' || currentPlan === 'advanced') ? 'subdued' : undefined}>
                            {retailer.label}
                          </Text>
                        )}
                      </div>
                    }
                    checked={selected?.includes(retailer.id)}
                    onChange={(checked) => handleChange(checked, retailer.id)}
                    disabled={isLoading || (currentPlan === 'basic' || currentPlan === 'advanced')}
                  />
                </div>
              </Grid.Cell>
            ))}
          </Grid>
        </Box>

        <Box>
          <Card>
            <InlineStack wrap={false} gap="200" blockAlign='center'>
              <Box background="bg-fill-info" padding="100" borderRadius='200'>
                <Icon source={StoreManagedIcon} />
              </Box>
              <div className='responsiveStack'>
                <Box>
                  <Text as='p' variant='bodyMd'>We are actively adding new retailers! Not seeing a retailer you need? Submit a request for one here!</Text>
                </Box>
                <Box>
                  <Button url='https://www.h1-apps.com/request-a-retailer' target='_blank'><span style={{whiteSpace:'nowrap'}}>Request a Retailer</span></Button>
                </Box>
              </div>
            </InlineStack>
          </Card>
        </Box>
      </BlockStack>
    </Card>
  );
}
