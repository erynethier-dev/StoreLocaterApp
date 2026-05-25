import { useState, useEffect } from "react";
import {
  Box,
  Button,
  Card,
  Grid,
  InlineStack,
  Select,
  Text,
  TextField,
  BlockStack,
} from "@shopify/polaris";
import { PlusCircleIcon, DeleteIcon } from "@shopify/polaris-icons";

import { SocialsType, socialOptions } from "./defines";

interface SocialsBlockProps {
  socials: Array<SocialsType>,
  update: Function,
}

const mapApiTypeToSelectValue = (apiType: string): string => {
  const typeMapping = {
    'X (Twitter)': 'x',
    'YouTube': 'youtube',
    'Facebook': 'facebook',
    'Instagram': 'instagram',
    'LinkedIn': 'in',
    'TikTok': 'tiktok',
    'Pinterest': 'pinterest'
  };
  
  return typeMapping[apiType] || 'facebook';
};

const detectSocialTypeFromUrl = (url: string): string => {
  if (!url) return 'facebook';
  
  const urlLower = url.toLowerCase();
  
  if (urlLower.includes('facebook.com') || urlLower.includes('fb.com')) {
    return 'facebook';
  } else if (urlLower.includes('twitter.com') || urlLower.includes('x.com')) {
    return 'x';
  } else if (urlLower.includes('instagram.com')) {
    return 'instagram';
  } else if (urlLower.includes('linkedin.com')) {
    return 'in';
  } else if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) {
    return 'youtube';
  } else if (urlLower.includes('tiktok.com')) {
    return 'tiktok';
  } else if (urlLower.includes('pinterest.com')) {
    return 'pinterest';
  }
  
  // Default to Facebook if no match found
  return 'facebook';
};

export function SocialsBlock({socials, update}:SocialsBlockProps) {
  const [data, setData] = useState(socials);

  useEffect(() => {
    const updatedData = socials.map(social => {
      // Check if this is API data with full names like "X (Twitter)", "YouTube", etc.
      const isApiType = ['X (Twitter)', 'YouTube', 'Facebook', 'Instagram', 'LinkedIn', 'TikTok', 'Pinterest'].includes(social.type);
      
      if (isApiType) {
        // Map API type to select value
        return {
          ...social,
          type: mapApiTypeToSelectValue(social.type)
        };
      } else {
        // For manual entries, try to detect from URL if type is default/Facebook
        return {
          ...social,
          type: (social.type === 'facebook' || social.type === 'fb' || !social.type) && social.url ? 
            detectSocialTypeFromUrl(social.url) : social.type
        };
      }
    });
    
    // Just update the local state for display purposes, don't trigger save
    setData(updatedData);
  }, [socials]);
  
  const handleUrlChange = (index: number, newValue: string) => {
    let newData = structuredClone(data);
    newData[index].url = newValue;
    
    // Auto-detect social media type from URL if it was previously set to default (Facebook)
    if (newValue && (newData[index].type === 'facebook' || !newData[index].type)) {
      newData[index].type = detectSocialTypeFromUrl(newValue);
    }
    
    setData(newData);
  }

  const handleBlur = (index: number) => {
    update('socials', data);
  }

  return (
    <Card>
      <BlockStack gap="200">
        <InlineStack align="space-between">
          <BlockStack gap="100">
            <Text as="h4" variant="headingMd">Social Media</Text>
            <Text as="p" variant="bodySm" tone="subdued">Customize your location information</Text>
          </BlockStack>
          <BlockStack gap="100" inlineAlign="end">
            <Box>
              <Button icon={PlusCircleIcon} onClick={() => {
                let newData = [...data, {
                  type: 'in',
                  url: '',
                }];
                setData(newData);
                update('socials', newData);
              }}>Add Social Media</Button>
            </Box>
          </BlockStack>
        </InlineStack>

        <Box padding="200">
          <BlockStack gap="200">
            {data.map((x, i) => (
              <Grid key={'social-row-' + x.type + '-' + i}>
                <Grid.Cell columnSpan={{xs: 6, sm:2, md:2, lg:4}}>
                    <Select
                      label="Social media"
                      labelHidden
                      options={socialOptions}
                      onChange={(newValue) => {
                        let newData = structuredClone(data);
                        newData[i].type = newValue;
                        setData(newData);
                        update('socials', newData);
                      }}
                      value={x.type}
                    />
                </Grid.Cell>
                <Grid.Cell columnSpan={{xs: 6, sm:4, md:4, lg:8}}>
                  <InlineStack wrap={false} gap="200">
                    <TextField
                      label="Social media URL"
                      labelHidden
                      type="url"
                      value={x.url}
                      onChange={(newValue: string) => handleUrlChange(i, newValue)}
                      onBlur={() => handleBlur(i)}
                      autoComplete="off"
                    />
                    <Button icon={DeleteIcon} accessibilityLabel="Delete" onClick={() => {
                      let newData = structuredClone(data);
                      newData.splice(i, 1);
                      setData(newData);
                      update('socials', newData);
                    }}></Button>
                  </InlineStack>
                </Grid.Cell>
              </Grid>
            ))}
          </BlockStack>
        </Box>
        
      </BlockStack>
    </Card>
  );
}
