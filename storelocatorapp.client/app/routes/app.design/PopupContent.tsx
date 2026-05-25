import React from 'react';
import {
  BlockStack,
  InlineStack,
  Text,
  Box,
  Divider,
} from "@shopify/polaris";
import { 
  IconPhone, IconSend, IconClock, 
  IconLinkedInCircled, IconFacebookCircled, IconInstagramCircled, 
  IconXCircled, IconPinterestCircled, IconTikTokCircled
} from 'app/res/icons';

export const PopupContent = ({ settings, data }: any) => {
  const formattedAddress = data ? 
    [
      data.address.address1,
      data.address.address2,
      `${data.address.city}, ${data.address.state} ${data.address.zipcode}`
    ].filter(part => part).join('\n') : 
    '201 Columbine Street, Unit 300\nDenver, CO 80206';

    const defaultHours = [
      ['Sun', 'Closed'],
      ['Mon', '9:00  –  17:00'],
      ['Tue', '9:00  –  17:00'],
      ['Wed', '9:00  –  17:00'],
      ['Thu', '9:00  –  17:00'],
      ['Fri', '9:00  –  17:00'],
      ['Sat', 'Closed']
    ];

  const openHours = data?.hrs || defaultHours;

  function to12Hour(time24) {
    const [hourStr, minute] = time24.split(':');
    const hour = parseInt(hourStr, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${hour12}:${minute} ${ampm}`;
  }

  const formattedHours = openHours.map(([day, hours, visible]) => {
    if (hours.includes('null') && visible) return;
    if (hours.includes('null') || hours.toLowerCase() == 'closed') return [day, 'Closed'];
    const [open, close] = hours.split('–').map(t => t.trim());
    return [day, `${to12Hour(open)} – ${to12Hour(close)}`];
  });

  const renderLogo = () => {
    if (data?.logo !== 'null' && data?.logo !== '' && data?.logo !== null) {
      let logoSrc = data?.logo;
      if (data?.logo && !data?.logo.includes(`https://slapi-b1.h1storelocator.com/`)) {
        logoSrc = data.logo;
      }
      return (<img src={logoSrc} style={{height:'38px'}} alt={data?.location || "Store logo"} />);
    }
  };

  const renderSocialIcon = (type: string, url: string, key: string) => {
  const iconComponent = (() => {
    switch (type.toLowerCase()) {
      case "linkedin":
      case "in":
        return <IconLinkedInCircled color1={secondaryColor} />;
      case "facebook":
        return <IconFacebookCircled color1={secondaryColor} />;
      case "instagram":
        return <IconInstagramCircled color1={secondaryColor} />;
      case "tiktok":
        return <IconTikTokCircled color1={secondaryColor} />;
      case "pinterest":
        return <IconPinterestCircled color1={secondaryColor} />;
      case "twitter":
      case "x":
        return <IconXCircled color1={secondaryColor} />;
      default:
        return null;
    }
  })();

  if (!iconComponent) return null;

  return (
    <a 
      key={key} 
      href={url} 
      target="_blank" 
      rel="noopener noreferrer"
      style={{ 
        display: 'inline-flex',
        textDecoration: 'none',
        cursor: 'pointer'
      }}
    >
      <span>{iconComponent}</span>
    </a>
  );
};

  const formatWebsite = (url: string) => {
    if (!url) return '';
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  };

  const primaryFont = settings.theme?.primary_font || 'inherit';
  const secondaryFont = settings.theme?.secondary_font || primaryFont;

  const primaryColor = settings.popup?.font_color?.primary || settings.theme?.color?.primary || '#000000';
  const secondaryColor = settings.popup?.font_color?.secondary || settings.theme?.color?.secondary || '#5330F9';


  return (
    <BlockStack gap="200">
      <BlockStack>
        <InlineStack align="center">{renderLogo()}</InlineStack>
        <span style={{
          color: primaryColor,
          fontFamily: primaryFont
        }}>
          <Text alignment='center' as='h5' variant='bodySm' fontWeight='bold'>
            {data.retailerName ? data.retailerName + ' - ': ''}{data ? data.location : 'H1 Web Development\nDenver (Main Office)'}
          </Text>
        </span>
      </BlockStack>
      
      {data?.directions ? <a href={`https://${formatWebsite(data?.directions || '')}`} 
        target="_blank" 
        rel="noopener noreferrer"
        style={{textDecorationColor:settings.popup.font_color.secondary}}>
        <span style={{
          color: settings.popup.font_color.primary,
          fontFamily: secondaryFont
        }}>
          <Text alignment='center' as='h5' variant='bodyXs'>
            {formattedAddress}
          </Text>
        </span>
      </a>
      : <span style={{
        color: settings.popup.font_color.primary,
        fontFamily: secondaryFont
      }}>
        <Text alignment='center' as='h5' variant='bodyXs'>
          {formattedAddress}
        </Text>
      </span>}
      
      <BlockStack gap="100">
        {data?.phone ? <InlineStack gap="200" blockAlign='center'>
          <IconPhone color1={secondaryColor} />
          <a href={`tel:${data?.phone?.replace(/\D/g, '') || '3032259372'}`} 
            style={{textDecorationColor: secondaryColor}}>
            <span style={{
              color: primaryColor,
              fontFamily: secondaryFont
            }}>
              <Text alignment='center' as='h5' variant='bodyXs'>
                {data?.phone || '(303) 225-9372'}
              </Text>
            </span>
          </a>
        </InlineStack> : <></>}
        {data?.website ? <InlineStack gap="200" blockAlign='center'>
          <IconSend color1={secondaryColor} />
          <a href={`https://${formatWebsite(data?.website || '')}`} 
            target="_blank" 
            rel="noopener noreferrer"
            style={{textDecorationColor: secondaryColor}}>
            <span style={{
              color: primaryColor,
              fontFamily: secondaryFont
            }}>
              <Text alignment='center' as='h5' variant='bodyXs'>
                {formatWebsite(data?.website || '')}
              </Text>
            </span>
          </a>
        </InlineStack> : <></>}
        {formattedHours.filter(Boolean).length > 0 ? <InlineStack gap="200" wrap={false}>
          <IconClock color1={secondaryColor} />
          <BlockStack>
            <table style={{ fontFamily: secondaryFont }}>
              <tbody>
                {formattedHours.map((x, i) => (
                  x ? (
                    <tr key={`hr-${i}`}>
                      <td>
                        <span
                          style={{
                            color: settings.popup.font_color.primary,
                            fontFamily: secondaryFont,
                          }}
                        >
                          <Text alignment="center" as="h5" variant="bodyXs">
                            {x[0]}
                          </Text>
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            color: settings.popup.font_color.primary,
                            fontFamily: secondaryFont,
                          }}
                        >
                          <Text alignment="center" as="h5" variant="bodyXs">
                            {x[1]}
                          </Text>
                        </span>
                      </td>
                    </tr>
                  ) : null
                ))}
              </tbody>
            </table>
          </BlockStack>
        </InlineStack> : <></>}
        
        <InlineStack gap="200" align="center">
          {data?.socials?.length > 0 ? (
            data.socials.map(({type, url}, i) => renderSocialIcon(type, url, 'socialblock-' + type + '-' + i))
          ) : (
            <>
            </>
          )}
        </InlineStack>
      </BlockStack>

      {data?.customPopupMessage ? 
      <BlockStack gap='200'>
        <Divider/>
        <InlineStack align='center'>
          <span style={{ color: secondaryColor}}><Text as="h3">{data?.customPopupMessage}</Text></span>
        </InlineStack>
      </BlockStack>
      : <></>}
    </BlockStack>
  );
};