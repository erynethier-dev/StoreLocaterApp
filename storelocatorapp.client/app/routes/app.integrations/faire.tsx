import {useState, useCallback, useEffect} from 'react';
import {
  Card,
  FormLayout,
  Text,
  Button,
  TextField,
  Icon,
  BlockStack,
  Tooltip,
  InlineStack,
  Checkbox,
  Badge,
  Banner,
  DatePicker,
  List,
  Divider,
  Modal,
  Box,
  RadioButton,
} from "@shopify/polaris";

import {
  QuestionCircleIcon,
  RefreshIcon,
} from "@shopify/polaris-icons"

import { FaireDataType } from "./defines"
import { action } from './route';

interface FaireFormProps {
  settings: FaireDataType,
  updateAction: Function,
  updateSyncAction: Function,
  faireStatus?: FaireStatusResponse | null,
  revokeAction?: Function,
  resyncAction?: Function,
  currentPlan?: string,
  onUpgradePlan?: Function,
  frequencies?:Object
  enableFaire?: boolean;
}

export interface FaireStatusResponse {
  isIntegrated?: boolean;
  authorizationURL: string;
  lastSynced: string | null;
  syncType: string;
  frequencyId: number;
}

export function FaireForm(props:FaireFormProps) {
  const {settings, updateAction, updateSyncAction, faireStatus, revokeAction, resyncAction, currentPlan, onUpgradePlan, enableFaire} = props;
  const [data, setData] = useState(settings);
  const [showResyncModal, setShowResyncModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [syncInProgress, setSyncInProgress] = useState(false);
  const [syncMode, setSyncMode] = useState(faireStatus?.syncType);

  useEffect(() => {
    if (faireStatus?.isIntegrated && faireStatus?.lastSynced) {
      setData(prevData => ({
        ...prevData,
        sync: {
          ...prevData.sync,
          last: new Date(faireStatus?.lastSynced)
        }
      }));
    }
  }, [faireStatus]);

  useEffect(() => {
    if (faireStatus?.isIntegrated && !data?.enabled) {
      setData(prevData => ({
        ...prevData,
        enabled: true
      }));
    }
  }, [faireStatus?.isIntegrated, data?.enabled]);

  const doUpdate = () => {
    updateAction(data);
  }

  const handleKeyChange = (key: string, value: string) => {
    setData({...data, [key]: value});
    doUpdate();
  };

  // Ensure we have valid default dates
  useEffect(() => {
    setData(prevData => {
      if (!prevData?.sync) {
        return {
          ...prevData,
          sync: {
            last: null,
            start: new Date(),
            end: new Date(),
          },
        };
      }

      if (!prevData?.sync.start || !prevData?.sync.end) {
        return {
          ...prevData,
          sync: {
            ...prevData?.sync,
            start: prevData?.sync.start || new Date(),
            end: prevData?.sync.end || new Date(),
          },
        };
      }

      return prevData; // no change
    });
  }, []); // 👈 run only once on mount

  let startDate = data?.sync?.start;
  if (!startDate) startDate = new Date();
  const [{month, year}, setDate] = useState({month: startDate.getMonth(), year: startDate.getFullYear()});

  const handleMonthChange = useCallback(
    (month: number, year: number) => setDate({month, year}),
    [],
  );

  const onEnabledBadgeClick = () => {
    if (!enableFaire) {
      return;
    }
    
    if (data?.enabled && revokeAction) {
      // If disabling and we have a revoke action, use it
      revokeAction();
    } else if(revokeAction) {
      revokeAction();
      // Otherwise just toggle the state
    } else {
      setData({...data, enabled: !data?.enabled});
      doUpdate();
    }
  }

  const handleResyncClick = () => {
    // Just show the modal without starting the API call
    setShowResyncModal(true);
    setSyncInProgress(false);
  };

  const handleConfirmResync = () => {
    // Set loading and sync in progress states
    setIsLoading(true);
    setSyncInProgress(true);
    
    if (resyncAction && data?.sync?.start && data?.sync?.end) {
      // Call the resync action with the date range
      resyncAction({
        start: data.sync.start,
        end: data.sync.end
      });
      
      // We'll automatically close the modal after a delay to simulate the API call completion
      setTimeout(() => {
        setIsLoading(false);
        setSyncInProgress(false);
        setShowResyncModal(false);
      }, 2000);
    } else {
      // If no resync action is provided or dates are invalid, just reset after a delay
      setTimeout(() => {
        setIsLoading(false);
        setSyncInProgress(false);
        setShowResyncModal(false);
      }, 2000);
    }
  };

  const handleCloseModal = () => {
    // Only allow closing if we're not in the middle of syncing
    if (!syncInProgress) {
      setShowResyncModal(false);
      setIsLoading(false);
    }
  };

  // Handler for date picker changes
  const handleDatePickerChange = (selected) => {
    setData({
      ...data, 
      sync: {
        ...data.sync,
        start: selected.start,
        end: selected.end || selected.start
      }
    });
    doUpdate();
  };

  const handleSyncModeChange = (mode: string) => {
    setSyncMode(mode);
    setData(prev => {
      let updated;
      mode == 'Manually' ? updated = { ...prev, SyncType: mode, FrequencyId: 0 } : updated = { ...prev, SyncType: mode, FrequencyId: 1 };
      updateSyncAction(updated); // ✅ always latest
      return updated;
    });
  };

  const handleFrequencyIdChange = (newChecked: boolean, FrequencyId: number) => {
    if (newChecked) {
      setData({
        ...data, 
        FrequencyId: FrequencyId
      });
      doUpdate();
    }
  }

  const handleDateRangeTypeChange = (newChecked: boolean, rangeType: number) => {
    if (newChecked) {
      setData({
        ...data, 
        range_type: rangeType
      });
      doUpdate();
    }
  };

  return (
    <BlockStack gap="400">
      <Card>
        <BlockStack gap="400">
          <BlockStack gap="200">
            <InlineStack align='space-between'>
              <InlineStack gap="200" blockAlign="center" wrap={false}>
                <Text as="h4" variant="headingLg">Faire</Text>
                {faireStatus?.isIntegrated ? (
                  <Badge progress="complete" tone="success">Enabled</Badge>
                ) : (
                  <Badge progress="incomplete">Disabled</Badge>
                )}
              </InlineStack>
              <Box>
                {(enableFaire) && (
                  faireStatus?.isIntegrated ? (
                    <Button onClick={onEnabledBadgeClick}>Disconnect</Button>
                  ) : (
                    <></>
                  )
                )}
              </Box>
            </InlineStack>
            <Text as="p">Automatically display and update the information for your Faire retailers on your map. The last 6 months of orders will be automatically synced after authentication. For ongoing updates, you can choose to initiate manual syncs or automatically sync every 24 hours using the settings below.</Text>
          </BlockStack>

          {(!enableFaire) && (
            <Banner
              title="Upgrade Required"
              status="warning"
              action={{
                content: 'Upgrade My Plan',
                onAction: () => onUpgradePlan && onUpgradePlan()
              }}
            >
              <p>Faire Integration feature is only available on the Advanced plan. Upgrade your plan to access this feature.</p>
            </Banner>
          )}

          <BlockStack gap="400">
            <BlockStack gap="200">
              
              {/* <TextField
                id="faire_publickey"
                label="Faire Public API Key"
                onChange={(newValue:string) => {handleKeyChange('public_key', newValue)}}
                value={data.public_key}
                autoComplete="off"
                placeholder="Enter an Shopify Faire Public API Key."
                align='center'
                disabled={!data.enabled || faireStatus?.isIntegrated}
              /> */}

              <FormLayout>
                <Button
                  fullWidth
                  disabled={faireStatus?.isIntegrated || !enableFaire}
                  tone="critical"
                  url={faireStatus?.authorizationURL || undefined}
                  loading={isLoading}
                  target='_blank'
                >
                  {faireStatus?.isIntegrated ? 'Faire Account Connected' : 'Faire Account Login'}
                </Button>
              </FormLayout>
              
            </BlockStack>
          </BlockStack>

        </BlockStack>
      </Card>

      {faireStatus?.isIntegrated && (
        <Card>
          <BlockStack gap="200">
            <Text as="h4" variant="headingLg">Sync Settings</Text>
            <Divider />

            <BlockStack gap="400">
              <InlineStack gap="400">
                <InlineStack gap="200" blockAlign="center">
                  <RadioButton
                    label="Sync Automatically"
                    checked={syncMode === 'Automatically'}
                    id="faireSync Automatic"
                    name="faireSyncMode"
                    onChange={() => handleSyncModeChange('Automatically')}
                  />
                  <Tooltip content="Data syncs automatically occur every 24 hours. New retailers will be synced with all available information. Existing retailers with data already populated in the app will not be overwritten with new data during the sync.">
                    <Icon source={QuestionCircleIcon} tone="base" />
                  </Tooltip>
                </InlineStack>
                
                <InlineStack gap="200" blockAlign="center">
                  <RadioButton
                    label="Sync Manually"
                    checked={syncMode === 'Manually'}
                    id="faireSyncManual"
                    name="faireSyncMode"
                    onChange={() => handleSyncModeChange('Manually')}
                  />
                  <Tooltip content="You will need to manually click the sync button below to sync any new retailers. Upon click, new retailers will be synced with all available information. Existing retailers with data already populated in the app will not be overwritten with new data during the sync. ">
                    <Icon source={QuestionCircleIcon} tone="base" />
                  </Tooltip>
                </InlineStack>
              </InlineStack>

              {/* {syncMode === 'Automatically' && (
                <BlockStack gap="200">
                  <Text as='h6' variant='bodyMd' fontWeight='semibold'>Set Order Date Range</Text>
                  <BlockStack gap="200">
                    {frequencies ? frequencies.map((frequency, i)=> (
                      <Checkbox
                        label={frequency.text}
                        checked={frequency.id === data.FrequencyId}
                        onChange={(checked) => handleFrequencyIdChange(checked, frequency.id)}
                      />
                    )) : <></>}
                  </BlockStack>
                </BlockStack>
              )} */}

              {syncMode === 'Manually' && (
                <BlockStack gap="200">
                  <Text as='h6' variant='bodyMd' fontWeight='semibold'>Select Date Range</Text>
                  
                  <Card>
                    <DatePicker
                      month={month}
                      year={year}
                      onChange={handleDatePickerChange}
                      onMonthChange={handleMonthChange}
                      selected={data?.sync}
                      multiMonth
                      allowRange
                    />
                  </Card>
                </BlockStack>
              )}

              {syncMode === 'Manually' && (
                <BlockStack gap="200">
                  <InlineStack gap="400" blockAlign='center'>
                    <Box>
                      <Button variant='primary' onClick={handleResyncClick} icon={RefreshIcon}>Re-sync Faire</Button>
                    </Box>
                    <Text as='p' variant='bodyXs' fontWeight='semibold' tone='subdued'>Last synced: {data?.sync?.last ? data?.sync.last.toLocaleDateString("en-US") : 'Never'}</Text>
                  </InlineStack>
                </BlockStack>
              )}
            </BlockStack>
          </BlockStack>
        </Card>
      )} 
      
      <Modal
        open={showResyncModal}
        onClose={handleCloseModal}
        title={syncInProgress ? "Syncing in progress" : "Sync Faire retailers"}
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
                  We are syncing your Faire retailers. This process may take a few minutes. 
                  Your map will be updated with the latest retailer information once the sync is complete.
                </Text>
              </BlockStack>
            ) : (
              <Text as="p">
                Are you sure you want to sync your Faire retailers? This process may take a few minutes. Your map will be updated with the latest retailer information once the sync is complete. Resyncing Faire will not overwrite any updates you've made to locations in the Dynamic Store Locator app. It will only pull over new information. If there are blank fields in the locations database that now have information populated in Faire, it will pull that new information over. It will not overwrite any existing information in the Locations Database.
              </Text>
            )}
            <Text as="p" fontWeight="semibold">
              Date Range: {data?.sync?.start?.toLocaleDateString("en-US")} - {data?.sync?.end?.toLocaleDateString("en-US")}
            </Text>
          </BlockStack>
        </Modal.Section>
      </Modal>

      <Banner tone="info" title="How does the Faire Integration work?">
        <Box paddingBlockStart="200">
          <Text as="p" variant="bodyMd">
            Only Faire retailers that have a publicly available brick-and-mortar address on Google will be pulled into your Dynamic Store 
            Locator account. If our software is not able to identify a brick-and-mortar address on Google for the retailer in question, they 
            will not be added to your locations list.
          </Text>
        </Box>
      </Banner>
    </BlockStack>
  );
}
