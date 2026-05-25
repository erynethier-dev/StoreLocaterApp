import {useCallback, useState} from 'react';

import {
  Text,
  Card,
  Button,
  ButtonGroup,
  BlockStack,
  Box,
  Divider,
  InlineStack,
  Icon,
  Grid,
} from "@shopify/polaris";

import {
  LightbulbIcon,
} from '@shopify/polaris-icons';

interface InsightsProps {
  insights: {
    day: {
      newLocations: number;
      updatedLocations: number;
      clicks: number;
      pageViews: number;
    };
    week: {
      newLocations: number;
      updatedLocations: number;
      clicks: number;
      pageViews: number;
    };
    month: {
      newLocations: number;
      updatedLocations: number;
      clicks: number;
      pageViews: number;
    };
    year: {
      newLocations: number;
      updatedLocations: number;
      clicks: number;
      pageViews: number;
    };
  };
}

export function Insights({ insights }: InsightsProps) {
  
  const [activeInsightButtonIndex, setActiveInsightButtonIndex] = useState(0);
  const handleInsightButtonClick = useCallback(
    (index: number) => {
      if (activeInsightButtonIndex === index) return;
      setActiveInsightButtonIndex(index);
    },
    [activeInsightButtonIndex],
  );

  const getCurrentInsights = () => {
    switch (activeInsightButtonIndex) {
      case 0:
        return insights.day;
      case 1:
        return insights.week;
      case 2:
        return insights.month;
      case 3:
        return insights.year;
      default:
        return insights.day;
    }
  };

  const currentData = getCurrentInsights();

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  const getTimeRangeLabel = () => {
    switch (activeInsightButtonIndex) {
      case 0:
        return 'today';
      case 1:
        return 'this week';
      case 2:
        return 'this month';
      case 3:
        return 'this year';
      default:
        return 'today';
    }
  };
  
  return (
    <Card>
      <BlockStack gap="400">
        <InlineStack wrap={false} align="start" gap="200">
          <Box width='20px'>
            <Icon source={LightbulbIcon}/>
          </Box>
          <BlockStack gap="400">
            <BlockStack gap="100">
              <Text as="h2" variant="headingLg">Simple Insights</Text>
              <Text as="p">Here's a snapshot of how the Dynamic Store Locator is helping your customers {getTimeRangeLabel()}.</Text>
            </BlockStack>

            <ButtonGroup variant="segmented">
              <Button pressed={activeInsightButtonIndex === 0} onClick={() => handleInsightButtonClick(0)}>Day</Button>
              <Button pressed={activeInsightButtonIndex === 1} onClick={() => handleInsightButtonClick(1)}>Week</Button>
              <Button pressed={activeInsightButtonIndex === 2} onClick={() => handleInsightButtonClick(2)}>Month</Button>
              <Button pressed={activeInsightButtonIndex === 3} onClick={() => handleInsightButtonClick(3)}>Year</Button>
            </ButtonGroup>
            
          </BlockStack>
        </InlineStack>
        
        <Grid>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 6, xl: 6}}>
            <div className='rightBorderAboveSm'>
              <BlockStack gap="200">
                <BlockStack gap="100">
                  <Text as="h5" alignment="center" variant="heading2xl">
                    {formatNumber(currentData.newLocations)}
                  </Text>
                  <Text as="p" alignment='center'>New Listings</Text>
                </BlockStack>
                <Divider />
                <BlockStack gap="100">
                  <Text as="h5" alignment="center" variant="heading2xl">
                    {formatNumber(currentData.updatedLocations)}
                  </Text>
                  <Text as="p" alignment='center'>Updated Listings</Text>
                </BlockStack>
              </BlockStack>
            </div>
          </Grid.Cell>
          <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 6, xl: 6}}>
            <Box>
              <BlockStack gap="200">
                <BlockStack gap="100">
                  <Text as="h5" alignment="center" variant="heading2xl">
                    {formatNumber(currentData.clicks)}
                  </Text>
                  <Text as="p" alignment='center'>Clicks</Text>
                </BlockStack>
                <Divider />
                <BlockStack gap="100">
                  <Text as="h5" alignment="center" variant="heading2xl">
                    {formatNumber(currentData.pageViews)}
                  </Text>
                  <Text as="p" alignment='center'>Page Views</Text>
                </BlockStack>
              </BlockStack>
            </Box>
          </Grid.Cell>
        </Grid>

        {!currentData && (
          <Box padding="400">
            <Text as="p" alignment="center" tone="subdued">
              Loading insights data...
            </Text>
          </Box>
        )}

        {currentData && Object.values(currentData).every(val => val === 0) && (
          <Box padding="200">
            <Text as="p" alignment="center" tone="subdued" variant="bodyXs">
              No data available for the selected time period.
            </Text>
          </Box>
        )}

      </BlockStack>
    </Card>
  );
}
