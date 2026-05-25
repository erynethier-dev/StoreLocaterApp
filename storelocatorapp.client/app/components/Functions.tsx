import { MarkerType } from "app/routes/app.design/defines";
import { IconMarkerDefault, IconMarkerPin, IconMarkerStarred, IconMarkerFlag, IconMarkerBanner, IconMarkerCustom } from 'app/res/icons';
import {
  Badge,
} from "@shopify/polaris";
import HBadge from 'app/components/HBadge'

import createApp from '@shopify/app-bridge';
import { Redirect } from "@shopify/app-bridge/actions";

export const getRedirect = (shopify) => {
  const app = createApp({
    apiKey: shopify.config.apiKey,
    host: shopify.config.host,
    forceRedirect: true,
  });
  const redirect = Redirect.create(app);
  return redirect;
}

export const getDateBy = (offset?: string|number|undefined) : Date|any => {
  const type = typeof offset;
  if (['string', 'number', 'undefined'].indexOf(type) === -1) return offset;
  if (typeof offset == 'string') return new Date(offset);
  if (typeof offset == 'string') return new Date(offset);
  let date = new Date();
  if (!offset) return date;
  date.setDate(date.getDate() + offset);
  return date;
}

export const formateDate = (date: string|Date, style: number) : string => {
  if (typeof date == 'string') date = new Date(date);
  switch (style) {
    default:
      return date.toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' })
      break;
  }
}

export function formatTime(timeString: string) {
  if (timeString) {
    const [hourString, minute] = timeString.split(":");
    const hour = +hourString % 24;
    return (hour % 12 || 12) + ":" + minute + (hour < 12 ? "AM" : "PM");
  }
}

export const renderMarker = (marker:MarkerType, markerStyle?: {}) => {
  switch (marker.preset) {
    case "default":
      return (<IconMarkerDefault color1={marker.color} />);
      break;
    case "pin":
      return (<IconMarkerPin color1={marker.color} />);
      break;
    case "starred":
      return (<IconMarkerStarred color1={marker.color} />);
      break;
    case "flag":
      return (<IconMarkerFlag color1={marker.color} />);
      break;
    case "banner":
      return (<IconMarkerBanner color1={marker.color} />);
      break;
    case "custom":
      if (marker.custom != '') return (<img src={marker.custom} style={markerStyle} />);
    default:
      return (<IconMarkerDefault color1={marker.color} />);
      break;
  }
};

export const renderSource = (source:string) => {
  switch (source) {
    case 'Manual':
      return (<Badge tone="info">Manual</Badge>);
      break;
    case 'Faire':
      return (<HBadge tone="lightpurple">Faire</HBadge>);
      break;
    case 'Retailer':
      return (<Badge tone="warning">Retailer</Badge>);
      break;
    case 'ShopifyB2B':
      return (<Badge tone="attention">Shopify B2B</Badge>);
      break;
    default:
      return (<Badge>{source}</Badge>);
      break;
  }
}

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const isArrayIncluded = (arr:[], target:[]) => target.every(v => arr.includes(v));
export const isArrayHasAny = (arr:[], target:[]) => target.some(v => arr.includes(v));