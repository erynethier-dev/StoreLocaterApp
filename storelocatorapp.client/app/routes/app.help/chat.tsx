// app/components/Chat.tsx (Updated)
import {
  Text,
  Card,
  Button,
  BlockStack,
  Box,
  InlineStack,
  Icon,
} from "@shopify/polaris";

import {
  ChatIcon
} from '@shopify/polaris-icons';

import { useEffect } from 'react';

declare global {
  interface Window {
    Beacon: (method: string, ...args: any[]) => void;
  }
}

export const Chat = () => {
  useEffect(() => {
    const loadBeaconScript = () => {
      if (window.Beacon) {
        return;
      }

      const script = document.createElement('script');
      script.type = 'text/javascript';
      script.async = true;
      script.innerHTML = `
        !function(e,t,n){function a(){var e=t.getElementsByTagName("script")[0],n=t.createElement("script");n.type="text/javascript",n.async=!0,n.src="https://beacon-v2.helpscout.net",e.parentNode.insertBefore(n,e)}if(e.Beacon=n=function(t,n,a){e.Beacon.readyQueue.push({method:t,options:n,data:a})},n.readyQueue=[],"complete"===t.readyState)return a();e.attachEvent?e.attachEvent("onload",a):e.addEventListener("load",a,!1)}(window,document,window.Beacon||function(){});
      `;

      document.head.appendChild(script);

      setTimeout(() => {
        if (window.Beacon) {
          window.Beacon('init', 'c83a7528-fb5b-4e8a-a7b7-db3ee3449c94');
        }
      }, 1000);
    };

    loadBeaconScript();
  }, []);

  const handleOpenChat = () => {
    if (window.Beacon) {
      window.Beacon('open');
    } else {
      console.error('Beacon not loaded yet');
      setTimeout(() => {
        if (window.Beacon) {
          window.Beacon('open');
        }
      }, 2000);
    }
  };

  return (
    <Card>
      <BlockStack gap="400">

        <InlineStack wrap={false} align="start" gap="200">
          <Box width='20px'>
            <Icon source={ChatIcon}/>
          </Box>
          <BlockStack gap="200">
            <Text as="h2" variant="headingLg">Chat With Us</Text>
            <Text as="p" variant="bodySm">Submit your request using our support widget and someone will be in touch shortly!</Text>
            <Box>
              <Button icon={ChatIcon} onClick={handleOpenChat} accessibilityLabel="Open Live Chat">
                Open Chat
              </Button>
            </Box>
          </BlockStack>
        </InlineStack>

      </BlockStack>
    </Card>
  );
}
