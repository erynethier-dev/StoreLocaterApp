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
} from "@shopify/polaris";

import {
  SearchIcon,
  FilterIcon,
} from "@shopify/polaris-icons";

import { MapPreviewerProps } from './defines';
import { 
  IconPhone, IconSend, IconClock, 
  IconLinkedInCircled, IconFacebookCircled, IconInstagramCircled, IconXCircled, IconPinterestCircled, IconTikTokCircled, IconYoutubeCircled
} from 'app/res/icons';
import { hexToRgb } from "@shopify/polaris";
import { renderMarker } from 'app/components/Functions';

export const MapPreviewerRight = ({settings, data} : MapPreviewerProps) => {
  const markerStyle = data?.marker ? 
    {width: data.marker.width, height: data.marker.height} : 
    {width: settings.marker.width+'px', height: settings.marker.height+'px'};

  const primaryFont = settings.theme?.primary_font || 'inherit';
  const secondaryFont = settings.theme?.secondary_font || primaryFont;

  // Format address
  const formattedAddress = data ? 
    [
      data.address.address1,
      data.address.address2,
      `${data.address.city}, ${data.address.state} ${data.address.zipcode}`
    ].filter(part => part).join('\n') : 
    '201 Columbine Street, Unit 300\nDenver, CO 80206';

  // Default opening hours if no location is selected
  const defaultHours = [
    ['Sun', 'Closed'],
    ['Mon', '9:00  –  17:00'],
    ['Tue', '9:00  –  17:00'],
    ['Wed', '9:00  –  17:00'],
    ['Thu', '9:00  –  17:00'],
    ['Fri', '9:00  –  17:00'],
    ['Sat', 'Closed']
  ];

  // Use data.hrs if available, otherwise use default hours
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
    if (hours.includes('null')) return [day, 'Closed'];
    const [open, close] = hours.split('–').map(t => t.trim());
    return [day, `${to12Hour(open)} – ${to12Hour(close)}`];
  });

  const boxShadowColor = () => {
    const rgbColor = hexToRgb(settings.popup.shadow.color);
    return 'rgba(' + rgbColor.red + ',' + rgbColor.green + ',' + rgbColor.blue + ', ' + (settings.popup.shadow.transparency / 100) + ')';
  }

  const renderLogo = () => {
    if (data?.logo !== 'null' && data?.logo !== '' && data?.logo !== null) {
      let logoSrc = data?.logo;
      if (data?.logo && !data?.logo.includes(`https://slapi-b1.h1storelocator.com/`)) {
        logoSrc = data.logo;
      }
      return (<img src={logoSrc} style={{height:'38px'}} alt={data?.location || "Store logo"} />);
    }
  }

  const renderSocialIcon = (type: string, url: string, key: string) => {
  const iconComponent = (() => {
    switch (type.toLowerCase()) {
      case "linkedin":
      case "in":
        return <IconLinkedInCircled color1={settings.popup.font_color.secondary} />;
      case "facebook":
        return <IconFacebookCircled color1={settings.popup.font_color.secondary} />;
      case "instagram":
        return <IconInstagramCircled color1={settings.popup.font_color.secondary} />;
      case "tiktok":
        return <IconTikTokCircled color1={settings.popup.font_color.secondary} />;
      case "pinterest":
        return <IconPinterestCircled color1={settings.popup.font_color.secondary} />;
      case "twitter":
      case "x":
        return <IconXCircled color1={settings.popup.font_color.secondary} />;
      case "youtube":
        return <IconYoutubeCircled color1={settings.popup.font_color.secondary} />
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

  // Format website URL
  const formatWebsite = (url) => {
    if (!url) return '';
    
    // Remove protocol if present
    let formattedUrl = url.replace(/^https?:\/\//, '');
    
    // Remove trailing slash if present
    formattedUrl = formattedUrl.replace(/\/$/, '');
    
    return formattedUrl;
  };

  return (
    <div className='panel panel--map' style={{width:settings.map.width, height:settings.map.height,position:'relative'}}>
      <div className='marker-wrap'>
        {/* <div className="markerWrapper" style={{
          transform:'translateY(-50%)',
          width: settings.marker.width,
          height: settings.marker.height,
        }}>
          {renderMarker(data?.marker || settings.marker, markerStyle)}
        </div> */}
        <div className='info-board' style={{
          background:settings.popup.background_color,
          borderRadius:settings.popup.border_radius + 'px',
          boxShadow:settings.popup.shadow.enabled ? 
            settings.popup.shadow.x + 'px ' +  settings.popup.shadow.y + 'px ' + settings.popup.shadow.blur + 'px ' + boxShadowColor()
            : 
            'none',
          marginLeft: (parseInt(settings.marker.width) + 5) + 'px',
          padding:'12px',
          position: 'absolute',
          left: settings.marker.width+'px',
          top: 0,
          transform: 'translateY(-50%)',
          width:'180px',
        }}>
          <BlockStack gap="200">
            <BlockStack>
              <InlineStack align="center">{renderLogo()}</InlineStack>
              <span style={{
                color: settings.popup.font_color.primary,
                fontFamily: primaryFont
              }}>
                <Text alignment='center' as='h5' variant='bodySm' fontWeight='bold'>
                  {data ? data.location : 'H1 Web Development\nDenver (Main Office)'}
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
                <span><IconPhone color1={settings.popup.font_color.secondary} /></span>
                <a href={`tel:${data?.phone?.replace(/\D/g, '') || '3032259372'}`} style={{textDecorationColor:settings.popup.font_color.secondary}}>
                  <span style={{
                    color: settings.popup.font_color.primary,
                    fontFamily: secondaryFont
                  }}>
                    <Text alignment='center' as='h5' variant='bodyXs'>
                      {data?.phone || '(303) 225-9372'}
                    </Text>
                  </span>
                </a>
              </InlineStack> : <></>}
              {data?.url ? <InlineStack gap="200" blockAlign='center'>
                <span><IconSend color1={settings.popup.font_color.secondary} /></span>
                <a href={`https://${formatWebsite(data?.url || '')}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{textDecorationColor:settings.popup.font_color.secondary}}>
                  <span style={{
                    color: settings.popup.font_color.primary,
                    fontFamily: secondaryFont
                  }}>
                    <Text alignment='center' as='h5' variant='bodyXs'>
                      {formatWebsite(data?.url || '')}
                    </Text>
                  </span>
                </a>
              </InlineStack> : <></>}
              {formattedHours.filter(Boolean).length > 0 ? <InlineStack gap="200" wrap={false}>
                <span><IconClock color1={settings.popup.font_color.secondary} /></span>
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
                {data && data.socials && data.socials.length > 0 ? (
                  data.socials.map(({type, url}, i) => renderSocialIcon(type, url, 'socialblock-' + type + '-' + i))
                ) : (
                  <Box></Box>
                )}
              </InlineStack>
            </BlockStack>

          </BlockStack>
        </div>
      </div>
    </div>
  );
}