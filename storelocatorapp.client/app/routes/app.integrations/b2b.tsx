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
  Badge,
  OptionList,
  Bleed,
  Banner,
  InlineGrid,
  RadioButton,
  Modal,
  DatePicker
} from "@shopify/polaris";

import {
  QuestionCircleIcon,
  StoreManagedIcon,
  RefreshIcon,
} from "@shopify/polaris-icons"

import { B2BDataType, getDateBy } from "./defines"
import { ShopifyB2BStatusResponse } from "./route";

interface B2BFormProps {
  settings: B2BDataType,
  updateAction: Function,
  updateSyncAction: Function,
  b2bStatus?: ShopifyB2BStatusResponse | null,
  frequencies?: Object | [],
  revokeAction?: Function,
  resyncAction?: Function,
  currentPlan?: string,
  onUpgradePlan?: Function,
  accessToken?: string | null,
  enableB2B: boolean
}

export function B2BForm(props:B2BFormProps) {
  const {settings, updateAction, updateSyncAction, b2bStatus, revokeAction, resyncAction, currentPlan, onUpgradePlan, accessToken, enableB2B, frequencies} = props;
  // Make sure we initialize with proper sync object if not present in settings
  const initializedSettings = {
    ...settings,
    range_type: settings.range_type || 30, // Default to 30 days
    sync: settings.sync || {
      last: null,
      start: new Date(new Date().setDate(new Date().getDate() - 30)),
      end: new Date()
    }
  };
  
  // Initialize component state
  const [data, setData] = useState(initializedSettings);
  const [showResyncModal, setShowResyncModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);
  const [syncInProgress, setSyncInProgress] = useState(false);
  const [showValidationWarning, setShowValidationWarning] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [SyncType, setSyncType] = useState(settings?.SyncType);
  const [FrequencyId, setFrequencyId] = useState(settings?.FrequencyId);

  // Update component state when settings prop changes
  useEffect(() => {
    // Make sure we have sync data even if it's not in the settings
    const updatedSettings = {
      ...settings,
      sync: settings.sync || {
        last: null,
        start: new Date(new Date().setDate(new Date().getDate() - 30)),
        end: new Date()
      }
    };

    // This ensures our local component state is always in sync with the settings prop
    setData(updatedSettings);
    setIsLoading(false);
    setIsEnabling(false);
    setSyncInProgress(false);
    setShowValidationWarning(false);
  }, [settings]);

  let startDate = data.sync?.start;
  if (!startDate) startDate = new Date();

  // Update sync date if it's available from the API
  useEffect(() => {
    if (b2bStatus?.lastSynced) {
      // If we have b2bStatus, ensure we update our local state
      setData(prevData => ({
        ...prevData,
        enabled: true, // Set enabled to true if we have a valid status response
        sync: {
          ...prevData.sync,
          last: new Date(b2bStatus.lastSynced)
        }
      }));
    }
  }, [b2bStatus]);

  // Ensure we have valid default dates
  useEffect(() => {
    if (!data.sync) {
      setData(prevData => ({
        ...prevData,
        sync: {
          last: null,
          start: new Date(new Date().setDate(new Date().getDate() - 30)), // Default to last 30 days
          end: new Date()
        }
      }));
    } else if (!data.sync.start || !data.sync.end) {
      setData(prevData => ({
        ...prevData,
        sync: {
          ...prevData.sync,
          start: prevData.sync?.start || new Date(new Date().setDate(new Date().getDate() - 30)),
          end: prevData.sync?.end || new Date()
        }
      }));
    }
  }, [data]);

  const doUpdate = () => {
    updateAction(data);
  }
  
  const b2bLocations = ():string[] => {
    let selected = [];
    if (data.is_customers_here) selected.push('inside');
    if (data.is_customers_out) selected.push('outside');
    return selected;
  };

  const validateForm = () => {
    setShowValidationWarning(false);
    
    if (!data.is_customers_here && !data.is_customers_out) {
      setValidationMessage("Please select at least one location for your B2B customers.");
      setShowValidationWarning(true);
      return false;
    }
    
    if (data.is_customers_out) {
      if (!data.public_key) {
        setValidationMessage("Please enter the Shopify B2B store URL. It should be in the format: https://store.myshopify.com");
        setShowValidationWarning(true);
        return false;
      }
      
      if (!data.private_key) {
        setValidationMessage("Please enter the Shopify B2B API key.");
        setShowValidationWarning(true);
        return false;
      }
      
      // Validate URL format
      const urlPattern = /^https:\/\/[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com\/?$/;
      if (!urlPattern.test(data.public_key)) {
        setValidationMessage("Store URL must be in the format: https://store.myshopify.com");
        setShowValidationWarning(true);
        return false;
      }
    }
    
    return true;
  };

  const handleKeyChange = (key: string, value: string) => {
    setData({...data, [key]: value});
  };

  const handleInsideOutsideChange = (selected: Array<string>) => {
    
    const isInside = selected.includes('inside');
    const isOutside = selected.includes('outside');
    
    // Make sure at least one option is selected
    if (!isInside && !isOutside) {
      return;
    }
    
    setData({...data, is_customers_here: isInside, is_customers_out: isOutside});
  };

  const handleShowApiKey = () => {
    setShowApiKey(true);
  };

  const handleDateRangeTypeChange = (newChecked: boolean, rangeType: number) => {
    if (newChecked) {
      setData({
        ...data, 
        range_type: rangeType
      });
    }
  };

  const handleFrequencyIdChange = (newChecked: boolean, Frequency_Id: number) => {
    if (newChecked) {
      setFrequencyId(Frequency_Id);
      setData(prev => {
        let updated;
        Frequency_Id != 0 ? updated = { ...prev, FrequencyId: Frequency_Id, SyncType: 'Automatically' } : updated = { ...prev, FrequencyId: Frequency_Id, SyncType: 'Manually' };
        updateSyncAction(updated); // ✅ always latest
        return updated;
      });
    }
  };

  const handleSyncTypeChange = (mode: string) => {
    setSyncType(mode);
    mode=="Automatically" ? setFrequencyId(1) : setFrequencyId(0);
    setData(prev => {
      let updated;
      mode == 'Manually' ? updated = { ...prev, SyncType: mode, FrequencyId: 0 } : updated = { ...prev, SyncType: mode, FrequencyId: 1 };
      updateSyncAction(updated); // ✅ always latest
      return updated;
    });
  };

  const onEnabledBadgeClick = () => {
    if (data.enabled && revokeAction) {
      // If currently enabled and we have a revoke action, show loading and then disable
      setIsLoading(true);
      revokeAction();
    } else if (!data.enabled) {
      // If currently disabled, validate and then start enabling process
      if (validateForm()) {
        // Show loading state immediately
        setIsLoading(true);
        setIsEnabling(true);
        
        // Call update action - don't modify local state until we get response
        updateAction({...data, enabled: true});
      }
    }
  };

  const handleSaveClick = () => {
    if (validateForm()) {
      // Show loading state immediately
      setIsLoading(true);
      setIsEnabling(true);
      
      // Call update action - the UI will be updated when we get a response
      updateAction({...data, enabled: true});
    }
  };

  const handleResyncClick = () => {
    // Just show the modal without starting the API call
    setShowValidationWarning(false);
    setIsLoading(false);
    setSyncInProgress(false);
    setShowResyncModal(true);
  };

  const handleConfirmResync = () => {
    setShowValidationWarning(false);
    
    setSyncInProgress(true);
    setIsLoading(true);
    
    if (resyncAction) {
      let startDate, endDate;
      const days = data.range_type || 30;
      
      startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      endDate = new Date();
      
      // Call the resync action with the date range
      resyncAction({
        start: startDate,
        end: endDate
      });
      
      setShowResyncModal(false);
    } else {
      setIsLoading(false);
      setSyncInProgress(false);
      setShowResyncModal(false);
    }
  };

  const handleCloseModal = () => {
    // Only allow closing if we're not in the middle of syncing
    if (!syncInProgress) {
      setShowResyncModal(false);
      setIsLoading(false);
      setSyncInProgress(false);
      setShowValidationWarning(false);
    }
  };

  const isConnected = b2bStatus && (b2bStatus !== 'ShopifyB2B integration not found') && b2bStatus.status !== 403;

  return (
    <BlockStack gap="400">
      <Card>
        <BlockStack gap="400">
          <BlockStack gap="200">
            <InlineStack align='space-between'>
              <InlineStack gap="200" blockAlign="center">
                <Text as="h4" variant="headingLg">Shopify B2B</Text>
                {isEnabling ? (
                  <Badge progress="partiallyComplete">Enabling...</Badge>
                ) : data.enabled ? (
                  <Badge progress="complete" tone="success">Enabled</Badge>
                ) : (
                  <Badge progress="incomplete">Disabled</Badge>
                )}
              </InlineStack>
              <Box>
                {data.enabled ? (
                  <Button onClick={onEnabledBadgeClick} loading={isLoading} disabled={!enableB2B}>Disable</Button>
                ) : (
                  <Button onClick={onEnabledBadgeClick} loading={isLoading} disabled={!enableB2B}>Enable</Button>
                )}
              </Box>
            </InlineStack>
            <Text as="p">Automatically display and update information for your Shopify B2B customers on your map. You must have a Shopify Plus account with active Company listings in order for this integration to work correctly.</Text>
          </BlockStack>

          {(!enableB2B) && (
            <Box paddingBlockStart="200">
              <Banner
                title="Upgrade Required"
                status="warning"
                action={{
                  content: 'Upgrade My Plan',
                  onAction: () => onUpgradePlan && onUpgradePlan()
                }}
              >
                <p>Shopify B2B Integration feature is only available on the Business Plus plan. Upgrade your plan to access this feature.</p>
              </Banner>
            </Box>
          )}
          
          <Box paddingBlockStart="200">
            <BlockStack gap="200">
              <Text as="h6" variant="headingMd">Shopify B2B Account</Text>
              
              <Bleed marginInline="200">
                <ChoiceList
                  title="Shopify B2B Account Setup" 
                  titleHidden
                  onChange={handleInsideOutsideChange}
                  choices={[
                    {
                      value: 'inside', 
                      label: 'My retailers are in this Shopify account, and I want them to display on the Retail Locator on this store.',
                    },
                    {
                      value: 'outside', 
                      label: 'My retailers are in another Shopify account, and I want them to display on the Retailer Locator on this store.',
                    },
                  ]}
                  selected={b2bLocations()}
                />
              </Bleed>
              
            </BlockStack>
          </Box>

          {data.is_customers_out && (
            <BlockStack gap="400">
              <BlockStack gap="200">
                <Text as="h6" variant="headingMd">Shopify B2B Store</Text>
                
                <BlockStack gap="100">
                  <InlineStack gap="200" blockAlign="center">
                    <Text as="label" variant="bodyMd" fontWeight="medium">Shopify B2B Store URL</Text>
                    <Tooltip content="To find your Shopify store URL, log into your Shopify admin panel. Then, navigate to Settings > Domains. Your Shopify-managed domain, which ends with '.myshopify.com', will be listed there.">
                      <Icon source={QuestionCircleIcon} tone="base" />
                    </Tooltip>
                  </InlineStack>
                  <TextField
                    id="b2b_publickey"
                    label=""
                    onChange={(newValue:string) => {handleKeyChange('public_key', newValue)}}
                    value={data.public_key}
                    autoComplete="off"
                    placeholder="https://your-store.myshopify.com"
                    align='center'
                    helpText="URL must be in the format: https://store.myshopify.com"
                  />
                </BlockStack>

                <TextField
                  id="b2b_privatekey"
                  label="Shopify B2B API Key"
                  type="password"
                  onChange={(newValue:string) => {handleKeyChange('private_key', newValue)}}
                  value={data.private_key}
                  autoComplete="off"
                  placeholder="Enter Shopify B2B API Key"
                  align='center'
                />
                
                <Banner tone="warning">
                  <p style={{marginBlockEnd:"10px"}}>In order to pull in your B2B customer information from another Shopify store you own into the Retail Locator on this store, you must load the app to your other store. Download the Dynamic Store locator app to your wholesale store, then go to the Shopify B2B section in the Integrations tab. In the blue box, click to display the store's unique API key. Copy that key over into the field above.</p>
                </Banner>
                
                <Box paddingBlockStart="200">
                  <Button onClick={handleSaveClick} primary loading={isLoading}>Save Connection</Button>
                </Box>
              </BlockStack>

            </BlockStack>
          )}

          {showValidationWarning && (
            <Banner title="Validation Error" tone="critical" onDismiss={() => setShowValidationWarning(false)}>
              <Text as="p">{validationMessage}</Text>
            </Banner>
          )}

          </BlockStack>
      </Card>

      {!data.enabled && (
        <Banner tone="info" title="If you just loaded the app in order to connect this store with your Retail Locator, please see instructions below.">
          <Box paddingBlockStart="200">
            <BlockStack gap="400">
              <Text as="p" variant="bodyMd">
                <Link onClick={handleShowApiKey}>Click here</Link> to display your individualized API key below, then copy it over into your other store.
              </Text>
              
              <BlockStack gap="200">
                <Text as="h6" variant="headingMd">Connect Your B2B Store With Another Store</Text>
                
                <BlockStack gap="100">
                  <Text as="label" variant="bodyMd">API Key</Text>
                  <TextField
                    value={showApiKey ? (accessToken || "No access token available") : ""}
                    readOnly
                    placeholder={showApiKey ? "" : "Click the link above to display your API key"}
                    autoComplete="off"
                    align='center'
                  />
                </BlockStack>
              </BlockStack>
            </BlockStack>
          </Box>
        </Banner>
      )}
      
      {data.enabled && (
        <Card>
          <BlockStack gap="400">
            <BlockStack gap="200">
              <Text as="h4" variant="headingLg">Sync Settings</Text>

              <BlockStack gap="400">
                <InlineStack blockAlign='center' gap='400'>
                  <InlineStack gap="200" blockAlign="center">
                    <RadioButton
                      label="Sync Automatically"
                      checked={SyncType === 'Automatically'}
                      id="syncAutomatic"
                      name="SyncType"
                      onChange={() => handleSyncTypeChange('Automatically')}
                    />
                    <Tooltip content="Data syncs automatically occur every 24 hours. New retailers will be synced with all available information. Existing retailers with data already populated in the app will not be overwritten with new data during the sync.">
                      <Icon source={QuestionCircleIcon} tone="base" />
                    </Tooltip>
                  </InlineStack>

                  <InlineStack gap="200" blockAlign="center">
                    <RadioButton
                      label="Sync Manually"
                      checked={SyncType === 'Manually'}
                      id="syncManual"
                      name="SyncType"
                      onChange={() => handleSyncTypeChange('Manually')}
                    />
                    <Tooltip content="You will need to manually click the sync button below to sync any new retailers. Upon click, new retailers will be synced with all available information. Existing retailers with data already populated in the app will not be overwritten with new data during the sync.">
                      <Icon source={QuestionCircleIcon} tone="base" />
                    </Tooltip>
                  </InlineStack>
                </InlineStack>

                {/* {SyncType === 'Automatically' && (
                  <BlockStack gap="200">
                    <Text as='h6' variant='bodyMd' fontWeight='semibold'>Set Order Date Range</Text>
                    <BlockStack gap="200">
                      {frequencies ? frequencies.map((frequency, i)=> (
                        <Checkbox
                          label={frequency.text}
                          checked={frequency.id === FrequencyId}
                          onChange={(checked) => handleFrequencyIdChange(checked, frequency.id)}
                        />
                      )) : <></>}
                    </BlockStack>
                  </BlockStack>
                )} */}
                {SyncType === 'Manually' && (
                  <BlockStack gap="200">
                    <Text as='h6' variant='bodyMd' fontWeight='semibold'>Set Order Date Range</Text>
                    <BlockStack gap="200">
                      <Checkbox
                        label="The last 30 days"
                        checked={data.range_type === 30}
                        onChange={(checked) => handleDateRangeTypeChange(checked, 30)}
                      />
                      <Checkbox
                        label="The last 60 days"
                        checked={data.range_type === 60}
                        onChange={(checked) => handleDateRangeTypeChange(checked, 60)}
                      />
                      <Checkbox
                        label="The last 90 days"
                        checked={data.range_type === 90}
                        onChange={(checked) => handleDateRangeTypeChange(checked, 90)}
                      />
                    </BlockStack>

                    <BlockStack gap="200">
                      <InlineStack blockAlign='center' gap='400'>
                        <Box>
                          <Button variant='primary' icon={RefreshIcon} onClick={handleResyncClick} disabled={!isConnected || isLoading} loading={isLoading && !isEnabling}>Re-sync Shopify B2B</Button>
                        </Box>
                        <Text as='p' variant='bodyXs' fontWeight='semibold' tone='disabled'>
                          Last synced: {data?.sync?.last ? new Date(data.sync.last).toLocaleDateString("en-US") : 'Never'}
                        </Text>
                      </InlineStack>
                    </BlockStack>
                  </BlockStack>
                )}
              </BlockStack>
            </BlockStack>
          </BlockStack>
        </Card>
      )}
      
      <Modal
        open={showResyncModal}
        onClose={handleCloseModal}
        title={syncInProgress ? "Syncing in progress" : "Sync Shopify B2B"}
        primaryAction={syncInProgress ? null : {
          content: 'OK',
          onAction: handleConfirmResync,
          loading: isLoading
        }}
        secondaryActions={syncInProgress ? [] : [
          {
            content: 'Cancel',
            onAction: handleCloseModal,
          },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="400">
            {syncInProgress ? (
              <BlockStack gap="400" align="center">
                <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0' }}>
                  <span className="Polaris-Spinner Polaris-Spinner--sizeLarge">
                    <svg viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg">
                      <path d="M15.542 1.487A21.507 21.507 0 00.5 22c0 11.874 9.626 21.5 21.5 21.5 9.847 0 18.364-6.675 20.809-16.072a1.5 1.5 0 00-2.904-.756C37.803 34.755 30.473 40.5 22 40.5 11.783 40.5 3.5 32.217 3.5 22c0-8.137 5.3-15.247 12.942-17.65a1.5 1.5 0 10-.9-2.863z" fill="#919EAB"></path>
                    </svg>
                  </span>
                </div>
                <Text as="p" alignment="center">
                  We are syncing your Shopify B2B customers. This process may take a few minutes. 
                  Your map will be updated with the latest customer information once the sync is complete.
                </Text>
              </BlockStack>
            ) : (
              <Text as="p">
                Are you sure you want to sync your Shopify B2B customers? This process may take a few minutes. 
                Your map will be updated with the latest customer information once the sync is complete.
              </Text>
            )}
            <Text as="p" fontWeight="semibold">
              {data.range_type === 30 ? (
                "Date Range: Last 30 days"
              ) : data.range_type === 60 ? (
                "Date Range: Last 60 days"
              ) : data.range_type === 90 ? (
                "Date Range: Last 90 days"
              ) : (
                "Date Range: Last 30 days (default)"
              )}
            </Text>
          </BlockStack>
        </Modal.Section>
      </Modal>
          
    </BlockStack>
  );
}
