import { useAppBridge } from "@shopify/app-bridge-react";
import {
  Layout,
  Button,
  Card,
  Text,
  BlockStack,
  Divider,
  Box,
  InlineGrid,
  InlineStack,
  Icon,
  Badge,
  Tooltip,
  Modal,
  Frame,
} from "@shopify/polaris";

import {
  IncentiveIcon,
  CheckIcon,
  InfoIcon,
  StatusActiveIcon,
  ClipboardIcon,
} from '@shopify/polaris-icons';

import HBadge from "../../components/HBadge";
import { useState, useCallback, useEffect } from "react";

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

interface PlansProps {
  value?: string;
  updateAction: Function;
  plans: Plan[];
  currentSubscription: CurrentSubscription | null;
  confirmationUrl?: string;
}

export function Plans({ value, updateAction, plans, currentSubscription, confirmationUrl }: PlansProps) {
  const [activeModal, setActiveModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const app = useAppBridge();

  // Handle confirmation URL redirect
  useEffect(() => {
    if (confirmationUrl) {
      window.open(confirmationUrl, '_top');
    }
  }, [confirmationUrl]);

  const handlePlanSelect = useCallback((plan: Plan) => {
    if (currentSubscription && plan.id === currentSubscription.planId) return;
    
    setSelectedPlan(plan);
    setActiveModal(true);
  }, [currentSubscription]);

  const handleConfirmPlanChange = useCallback(async () => {
    if (!selectedPlan) return;
    
    setIsProcessing(true);
    try {
      // Call the subscription creation endpoint
      updateAction(selectedPlan.id, 'subscription');
      setActiveModal(false);
    } catch (error) {
      console.error('Error creating subscription:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [selectedPlan, updateAction]);

  const handleCancelPlanChange = useCallback(() => {
    setActiveModal(false);
    setSelectedPlan(null);
  }, []);

  const isCurrentPlan = useCallback((planId: number) => {
    return currentSubscription?.planId === planId;
  }, [currentSubscription]);

  const planButton = (plan: Plan) => {
    const isCurrent = isCurrentPlan(plan.id);
    
    if (isCurrent) {
      return (
        <Button 
          icon={StatusActiveIcon} 
          fullWidth={true} 
          variant="primary" 
          tone="success"
          disabled
        >
          Your Current Plan
        </Button>
      );
    }
    
    return (
      <Button 
        icon={IncentiveIcon} 
        fullWidth={true} 
        onClick={() => handlePlanSelect(plan)}
        loading={isProcessing}
      >
        Select Plan
      </Button>
    );
  };

  const formatLocations = (maxLocations: number) => {
    if (maxLocations === 0) {
      return "Unlimited Locations";
    }
    return `Up to ${maxLocations.toLocaleString()} Locations`;
  };

  const getBenefits = (plan: Plan) => {
    const benefits = [
      [formatLocations(plan.maxLocations), ""]
    ];

    if (plan.searchFilters) {
      benefits.push(["Custom Search Filters", "Set customized search criteria for your map"]);
    }

    if (plan.gMap) {
      benefits.push(["Google Maps Integration", "Dynamic Map Experience"]);
    }

    if (plan.bulkImport) {
      benefits.push(["Bulk Import", "Import Locations from a .CSV file"]);
    }

    if (plan.faireIntegration) {
      benefits.push(["Faire Integration", "Automatically Sync Customers from Faire"]);
    }

    if (plan.retailerLocations) {
      benefits.push(["National Retailer Locations", "Display All Locations for Major Retailers"]);
    }

    if (plan.shopifyB2BIntegrations) {
      benefits.push(["Shopify B2B Integration", "Automatically Sync Shopify B2B Companies"]);
    }

    if (plan.prioritySupport) {
      benefits.push(["Priority Support", ""]);
    }

    return benefits;
  };

  const benefitsRenderer = (benefits: Array<Array<string>>) => {
    return (
      <ul className="list">
        {benefits.map((benefit, i) => 
          <li key={'benefit-' + i}>
            <InlineStack gap="200">
              <Box><Icon source={CheckIcon} tone="success" /></Box>
              <Box><Text as="p" variant="bodyMd">{benefit[0]}</Text></Box>
              {(benefit[1] !== "") && (
                <Box>
                  <Tooltip content={benefit[1]}>
                    <Icon source={InfoIcon} tone="base" />
                  </Tooltip>
                </Box>
              )}
            </InlineStack>
          </li>
        )}
      </ul>
    );
  };

  const getBadgeTone = (planName: string) => {
    switch (planName.toLowerCase()) {
      case 'basic':
        return undefined; // default tone
      case 'advanced':
        return 'blue';
      case 'business plus':
        return 'purple';
      default:
        return undefined;
    }
  };

  const getNextBillingDate = () => {
    if (currentSubscription?.trialEndDate) {
      const trialEndDate = new Date(currentSubscription.trialEndDate);
      if (trialEndDate > new Date()) {
        return trialEndDate.toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
      }
    }
    
    const today = new Date();
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
    return nextMonth.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const isInTrial = () => {
    if (currentSubscription?.trialEndDate) {
      const trialEndDate = new Date(currentSubscription.trialEndDate);
      return trialEndDate > new Date();
    }
    return false;
  };

  if (!plans || plans.length === 0) {
    return (
      <Box paddingBlock="400">
        <Text variant="bodyMd">Loading plans...</Text>
      </Box>
    );
  }

  return (
    <Box paddingBlock="400">
      <BlockStack gap="400">
        <Layout>
          <Layout.Section>
            <InlineGrid columns={{xs:1, sm:1, md:3, lg:3, xl:3}} gap="400">
              {plans.map((plan) => (
                <Card key={plan.id}>
                  <BlockStack gap="500">
                    <Box>
                      <HBadge tone={getBadgeTone(plan.planName)}>
                        {plan.planName}
                      </HBadge>
                    </Box>
                    <Box>
                      <Text as="h3" variant="headingLg">H1: Dynamic Store Locator</Text>
                    </Box>
                    <Box>
                      {plan.isFree ? (
                        <Text as="span" variant="headingLg">Free</Text>
                      ) : (
                        <>
                          <Text as="span" variant="bodyMd">{plan.currencyCode}</Text>
                          <Text as="span" variant="headingLg">${plan.price}</Text>
                          <Text as="span" variant="bodyMd">/month</Text>
                        </>
                      )}
                    </Box>
                    <Box>
                      {plan.trialDays > 0 ? (
                        <Badge tone="info">{plan.trialDays}-day free trial</Badge>
                      ) : (
                        <div style={{visibility: "hidden"}}>
                          <Badge tone="info">7-day free trial</Badge>
                        </div>
                      )}
                    </Box>
                    <Box>
                      {planButton(plan)}
                    </Box>
                    <Box>
                      {benefitsRenderer(getBenefits(plan))}
                    </Box>
                  </BlockStack>
                </Card>
              ))}
            </InlineGrid>
          </Layout.Section>
        </Layout>
        
        {currentSubscription && !currentSubscription.plan?.isFree && (
          <>
            <Divider />
            <Layout>
              <Layout.Section variant="oneThird">
                <div style={{marginTop: 'var(--p-space-500)'}}>
                  <BlockStack>
                    <Text variant="headingLg" as="h2">Billing</Text>
                    <Text variant="bodyMd" as="p">
                      You will be charged monthly for usage of this app through Shopify based on your plan level.
                    </Text>
                  </BlockStack>
                </div>
              </Layout.Section>
              <Layout.Section>
                <Card>
                  <BlockStack>
                    <Text variant="headingMd" as="h4">
                      {currentSubscription.status === 'ACTIVE' ? 'Billing is active' : `Status: ${currentSubscription.status}`}
                    </Text>
                    {isInTrial() ? (
                      <Text variant="bodyMd" as="p">
                        Your trial ends on <b>{new Date(currentSubscription.trialEndDate!).toLocaleDateString('en-US', { 
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}</b>. After that, you'll be charged <b>${currentSubscription.plan.price}</b> monthly.
                      </Text>
                    ) : (
                      <Text variant="bodyMd" as="p">
                        Your next charge of <b>${currentSubscription.plan.price}</b> will occur on <b>{getNextBillingDate()}</b>
                      </Text>
                    )}
                  </BlockStack>
                </Card>
              </Layout.Section>
            </Layout>
          </>
        )}
      </BlockStack>

      <Modal
        open={activeModal}
        onClose={handleCancelPlanChange}
        title={`Change to ${selectedPlan?.planName} Plan?`}
        primaryAction={{
          content: 'Confirm',
          onAction: handleConfirmPlanChange,
          loading: isProcessing,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: handleCancelPlanChange,
          },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="400">
            <Text variant="bodyMd">
              Are you sure you want to change your plan from {currentSubscription?.plan.planName || 'Basic'} to {selectedPlan?.planName}?
            </Text>
            {selectedPlan && !selectedPlan.isFree && (
              <>
                <Text variant="bodyMd">
                  This will change your billing to ${selectedPlan.price}/month.
                </Text>
                {selectedPlan.trialDays > 0 && (
                  <Text variant="bodyMd" tone="subdued">
                    You'll get a {selectedPlan.trialDays}-day free trial before billing begins.
                  </Text>
                )}
              </>
            )}
          </BlockStack>
        </Modal.Section>
      </Modal>
    </Box>
  );
}
