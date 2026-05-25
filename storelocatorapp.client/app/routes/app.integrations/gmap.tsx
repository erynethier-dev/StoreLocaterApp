import {useState, useCallback} from 'react';
import {
  Layout,
  Card,
  FormLayout,
  Text,
  Select,
  Box,
  Tabs,
  TextField,
  Icon,
  BlockStack,
  Tooltip,
  Link,
  InlineStack,
  Button,
  Banner,
  Avatar
} from "@shopify/polaris";
import {
  QuestionCircleIcon
} from "@shopify/polaris-icons"

interface GMapFormProps {
  apiKey?: string,
  updateAction: Function,
}

export function GMapForm(props: GMapFormProps) {
  const {apiKey, updateAction} = props;
  const [apikey, setApiKey] = useState(apiKey || "");
  const [isDirty, setIsDirty] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleKeyChange = useCallback(
    (newValue: string) => {
      setApiKey(newValue);
      setIsDirty(newValue !== apikey);
      setError("");
    },
    [apikey],
  );

  const handleSave = useCallback(() => {
    if (!apikey.trim()) {
      setError("API Key cannot be empty");
      return;
    }
    
    setIsLoading(true);
    
    try {
      updateAction(apikey.trim());
      setIsDirty(false);
      setTimeout(() => {
        setIsLoading(false);
      }, 500);
    } catch (err) {
      setError(err.message || "Failed to update Google Maps API key");
      setIsLoading(false);
    }
  }, [apikey, updateAction]);

  return (
    <BlockStack gap="400">
      <Card>
        <BlockStack gap="400">
          <InlineStack gap="200" blockAlign="center">
            <Text as="h4" variant="headingLg">Google Maps</Text>
          </InlineStack>
          {error && (
            <Banner
              title="There was an issue saving your API key"
              status="critical"
              onDismiss={() => setError("")}
            >
              <p>{error}</p>
            </Banner>
          )}
          
          <Box>
            <BlockStack gap="200">
              <Box padding="200">
                <BlockStack gap="100">
                  <Text as="h6" variant="headingMd">API Key Connection</Text>
                  <Text as="h6" variant="bodyMd">
                    In order to use Google Maps on your site you must sign up for an API Key with Google.{' '}
                    <Link url="https://cloud.google.com/" target='_blank'>
                      Click here
                    </Link>{' '}
                    to get an API key and paste it below when you have created one.
                  </Text>
                </BlockStack>
              </Box>
              <Box paddingInline="200">
                <FormLayout>
                  <TextField
                    id="gmapkey"
                    label="Google Map API Key"
                    labelHidden
                    onChange={handleKeyChange}
                    value={apikey}
                    autoComplete="off"
                    placeholder="Enter an API Key for your map"
                    align="center"
                    disabled={isLoading}
                    clearButton
                    onClearButtonClick={() => {
                      setApiKey("");
                      setIsDirty(true);
                    }}
                  />
                  <Box paddingBlockStart="200">
                    <InlineStack align="end">
                      <Button 
                        primary 
                        onClick={handleSave} 
                        disabled={!isDirty || isLoading}
                        loading={isLoading}
                      >
                        Save
                      </Button>
                    </InlineStack>
                  </Box>
                </FormLayout>
              </Box>
            </BlockStack>
          </Box>
        </BlockStack>
      </Card>

      <Banner tone="info" title="Need Help Setting up your API Key?">
        <Box paddingBlockStart="200">
          <InlineStack gap="200" blockAlign="center">
            <Text as="p" variant="bodyMd">
              We created a step-by-step guide to walk you through setting up a Google Maps API Key.{' '}
              <Link url="https://www.h1-apps.com/articles/google-maps-api-key-setup-guide" target="_blank">
                Click here
              </Link>{' '}
              to access that guide.
            </Text>
          </InlineStack>
        </Box>
      </Banner>
    </BlockStack>
  );
}
