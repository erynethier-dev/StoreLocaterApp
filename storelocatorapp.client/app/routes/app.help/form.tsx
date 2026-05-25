import {
  Text,
  Card,
  Button,
  BlockStack,
  Box,
  InlineStack,
  Icon,
  ButtonGroup,
} from "@shopify/polaris";
import { useAppBridge } from '@shopify/app-bridge-react';

import {
  EmailIcon
} from '@shopify/polaris-icons';

export const EmailUS = () => {
  const emailAddress = 'h1-store-locator@h1-web-development.helpscoutapp.com';
  const subject = 'Support Request from Shopify App';
  const app = useAppBridge();
  const shopDomain = app?.config?.shop || 'Unknown Store';
  const body = `Hello,

  I need assistance with:

  [Please describe your issue or question here]

  App Information:
  - Store: ${shopDomain}
  - Date: ${new Date().toLocaleDateString()}
  - Time: ${new Date().toLocaleTimeString()}

  Thank you!`;

  const handleGmailClick = () => {
    const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailAddress)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    const popup = window.open(gmailComposeUrl, '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes,menubar=no,toolbar=no,location=no,status=no');

    if (!popup) {
      alert('Please allow popups for this site to open Gmail, or try the "Default Email" option below.');
    }
  };

  return (
    <Card>
      <BlockStack gap="400">

        <InlineStack wrap={false} align="start" gap="200">
          <Box width='20px'>
            <Icon source={EmailIcon}/>
          </Box>
          <BlockStack gap="200">
            <Text as="h2" variant="headingLg">Email Us</Text>
            <Text as="p" variant="bodySm">Click the button below to send us an email with your issue or question.</Text>
            <Box>
              <Button icon={EmailIcon} onClick={handleGmailClick} accessibilityLabel="Open Live Chat">
                Email Us
              </Button>
            </Box>
          </BlockStack>
        </InlineStack>

      </BlockStack>
    </Card>
  );
}