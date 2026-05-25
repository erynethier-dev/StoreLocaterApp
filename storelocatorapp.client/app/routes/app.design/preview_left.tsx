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
  TextField,
  Select,
  Badge,
  Scrollable,
  Spinner,
  Banner,
} from "@shopify/polaris";

import {
  SearchIcon,
  FilterIcon,
} from "@shopify/polaris-icons";

import { MapPreviewerProps } from './defines';
import { 
  IconZoom
} from 'app/res/icons';
import { hexToRgb } from "@shopify/polaris";
import { useState } from "react";

export const MapPreviewerLeft = ({ 
  settings, 
  locations = [], 
  selectedLocation = null,
  onSelectLocation = () => {},
  onSearchChange = () => {},
  searchTerm = "",
  isSearching = false,
  calculateDistance = () => "25 miles away"
}) => {
  const [filterByTags, setFilterByTags] = useState("");
  const [rangeValue, setRangeValue] = useState("25 miles");

  const allTags = Array.from(new Set(
    locations.flatMap(location => location.tags || [])
  ));

  const handleLocationClick = (location) => {
    onSelectLocation(location);
  };

  const tagFilteredLocations = filterByTags && filterByTags !== 'all' 
    ? locations.filter(location => 
        location.tags && location.tags.includes(filterByTags)
      ).slice(0, 5)
    : locations.slice(0, 5);

  const renderAddress = (location, index) => {
    const isSelected = selectedLocation && selectedLocation.id === location.id;
    const fullAddress = [
      location.address.address1,
      location.address.address2,
      location.address.city,
      location.address.state,
      location.address.zipcode
    ].filter(part => part).join(', ');

    const distance = calculateDistance(location);

    const primaryFont = settings.theme?.primary_font || 'inherit';
    const secondaryFont = settings.theme?.secondary_font || primaryFont;

    return (
      <div key={`location-${location.id}-${index}`}>
        <div
          className={`zoom--075 location-item ${isSelected ? 'location-item--selected' : ''}`} 
          style={{
            paddingInline: '15px',
            paddingBlock: '10px',
            cursor: 'pointer',
            backgroundColor: isSelected ? 'rgba(0, 0, 0, 0.05)' : 'transparent',
            borderRadius: '5px',
            transition: 'background-color 0.2s ease',
            border: isSelected ? `2px solid ${settings.theme.color.secondary}` : '2px solid transparent'
          }}
          onClick={() => handleLocationClick(location)}
          onMouseEnter={(e) => {
            if (!isSelected) {
              e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.02)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isSelected) {
              e.currentTarget.style.backgroundColor = 'transparent';
            }
          }}
        >
          <BlockStack gap='100'>
            <span style={{
              color: settings.theme.color.primary, 
              fontFamily: primaryFont
            }}>
              <Text as='h6' variant='headingMd'>{location.retailerName ? location.retailerName + ' - ': ''}{location.location}</Text>
            </span>
            <span style={{
              color: settings.theme.color.primary, 
              fontFamily: secondaryFont
            }}>
              <Text as='p' variant='bodyMd'>{fullAddress}</Text>
            </span>
            <span style={{
              color: settings.theme.color.secondary, 
              fontFamily: secondaryFont
            }}>
              <Text as='p' variant='bodyMd'>{location.phone}</Text>
            </span>
            <InlineStack gap="200">
              {location.tags && location.tags.map((tag, tagIndex) => (
                <Badge key={`tag-${tagIndex}`} tone="info">{tag}</Badge>
              ))}
            </InlineStack>
          </BlockStack>
        </div>
        {index < tagFilteredLocations.length - 1 && (
          <div className='opacity05'><Divider/></div>
        )}
      </div>
    );
  };

  return (
    <div className='panel panel--list' style={{width: '240px', height: settings.map.height, padding: '20px 10px 10px 10px'}}>
      <BlockStack gap="200">
        <BlockStack gap="100">
          <div className='zoom--075'>
            <TextField
              label="Address"
              labelHidden
              value={searchTerm}
              onChange={onSearchChange}
              prefix={isSearching ? <Spinner size="small" /> : <Icon source={SearchIcon} tone="base" />}
              autoComplete="off"
              placeholder="Enter Address or Zip Code"
              helpText={searchTerm && !isSearching ? `${tagFilteredLocations.length} location(s) found` : undefined}
            />
          </div>
          
          <InlineStack align='space-between' gap="100">
            <div className='zoom--075' style={{ flex: 1 }}>
              <Select
                label="Filter By Tag"
                labelHidden
                options={[
                  {label: 'All Tags', value: 'all', prefix: <Icon source={FilterIcon} />},
                  ...allTags.map(tag => ({
                    label: tag,
                    value: tag
                  }))
                ]}
                value={filterByTags || 'all'}
                onChange={setFilterByTags}
                disabled={allTags.length === 0}
              />
            </div>
            <div className='zoom--075' style={{ flex: 1 }}>
              <Select
                label="Range"
                labelHidden
                options={[
                  {label: '5 miles', value: '5 miles', prefix: <Icon source={IconZoom} />},
                  {label: '10 miles', value: '10 miles', prefix: <Icon source={IconZoom} />},
                  {label: '25 miles', value: '25 miles', prefix: <Icon source={IconZoom} />},
                  {label: '50 miles', value: '50 miles', prefix: <Icon source={IconZoom} />},
                  {label: '100 miles', value: '100 miles', prefix: <Icon source={IconZoom} />},
                ]}
                value={rangeValue}
                onChange={setRangeValue}
              />
            </div>
          </InlineStack>
        </BlockStack>

        <div style={{border: 'solid 1px #efefef', borderRadius: '10px', height: '100%', paddingBlock: '10px', overflow: 'hidden'}}>
          <Scrollable style={{height: '100%'}} focusable>
            <BlockStack gap='200'>
              {isSearching ? (
                <Box padding="400">
                  <InlineStack gap="200" align="center">
                    <Spinner size="small" />
                    <Text alignment="center">Searching locations...</Text>
                  </InlineStack>
                </Box>
              ) : tagFilteredLocations.length === 0 ? (
                <Box padding="400">
                  <BlockStack gap="200">
                    <Text alignment="center" tone="subdued">
                      {searchTerm ? 'No locations found near this address' : 'No locations available'}
                    </Text>
                    {searchTerm && (
                      <Text alignment="center" variant="bodyXs" tone="subdued">
                        Try searching for a different address or expanding your search radius
                      </Text>
                    )}
                  </BlockStack>
                </Box>
              ) : (
                tagFilteredLocations.map((location, index) => renderAddress(location, index))
              )}
            </BlockStack>
          </Scrollable>
        </div>

        {!searchTerm && (
          <Box padding="200" background="bg-surface-secondary" borderRadius="200">
            <InlineStack gap="200" align="center" blockAlign="center">
              <Text as="h3">
                Powered by 
              </Text>
              <a href="https://apps.shopify.com/dynamic-store-locator" target="_blank">
                <img
                  src="/images/custom-logo.svg"
                  alt="My Logo"
                  style={{ width: 66, height: 18, objectFit: 'contain' }}
                />
              </a>
            </InlineStack>
          </Box>
        )}
      </BlockStack>
    </div>
  );
};